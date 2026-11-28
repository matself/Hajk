#!/usr/bin/env node

/**
 * @fileoverview Checks Hajk configuration files against the schemas in
 * docs/schemas/. Handles the client's appConfig.json, Admin's config.json and
 * the layer store App_Data/layers.json; the type is detected from the content.
 *
 * Usage:
 *   node validate-config.mjs <file> [<file> ...]
 *
 * Needs Node 18 or later and nothing else. To use it on a server without the
 * repository, copy this file together with a "schemas" folder next to it.
 *
 * Configuration files hold passwords and tokens, so the output only ever names
 * keys, positions and layer ids. It never prints a value read from the file.
 *
 * Exit code: 0 = no errors, 1 = errors found, 2 = could not run the check.
 */

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SCHEMA_DIRS = [
  join(SCRIPT_DIR, "schemas"),
  join(SCRIPT_DIR, "..", "docs", "schemas"),
];

// ---------------------------------------------------------------------------
// JSON parser that remembers line numbers
// ---------------------------------------------------------------------------

// JSON.parse is not used for the whole file: its error messages quote the file
// content, and it gives no line numbers for the values it returns.
function parseJson(text) {
  let pos = 0;
  const lines = new Map(); // JSON pointer -> line number
  const duplicates = [];

  const lineStarts = [0];
  for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) {
    lineStarts.push(i + 1);
  }
  const lineAt = (index) => {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (lineStarts[middle] <= index) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  };
  const fail = (message, index = pos) => {
    const column = index - text.lastIndexOf("\n", index - 1);
    throw new SyntaxError(`rad ${lineAt(index)}, tecken ${column}: ${message}`);
  };
  const skipSpace = () => {
    while (" \t\r\n".includes(text[pos] ?? "x")) pos++;
    if (text.startsWith("//", pos) || text.startsWith("/*", pos)) {
      fail("kommentarer är inte tillåtna i JSON");
    }
  };
  const take = (pattern) => {
    pattern.lastIndex = pos;
    const match = pattern.exec(text);
    if (!match) return null;
    pos = pattern.lastIndex;
    return match[0];
  };
  const string = () => {
    const start = pos;
    const raw = take(
      /"(?:[^"\\\u0000-\u001f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y,
    );
    if (raw === null) {
      fail(
        "strängen är inte avslutad eller innehåller otillåtna tecken",
        start,
      );
    }
    return JSON.parse(raw);
  };

  const value = (pointer) => {
    skipSpace();
    lines.set(pointer, lineAt(pos));
    const char = text[pos];

    if (char === "{" || char === "[") {
      const isObject = char === "{";
      const close = isObject ? "}" : "]";
      const result = isObject ? {} : [];
      pos++;
      skipSpace();
      if (text[pos] === close) {
        pos++;
        return result;
      }
      for (;;) {
        skipSpace();
        if (isObject) {
          if (text[pos] !== '"') {
            fail(
              text[pos] === "}"
                ? "överflödigt komma före }"
                : "väntade en nyckel inom raka dubbla citattecken",
            );
          }
          const keyStart = pos;
          const key = string();
          if (Object.hasOwn(result, key)) {
            duplicates.push({ key, line: lineAt(keyStart) });
          }
          skipSpace();
          if (text[pos] !== ":") fail("väntade : efter nyckeln");
          pos++;
          // defineProperty so that a key named __proto__ is an ordinary key
          Object.defineProperty(result, key, {
            value: value(`${pointer}/${key}`),
            enumerable: true,
            configurable: true,
            writable: true,
          });
        } else {
          if (text[pos] === "]") fail("överflödigt komma före ]");
          result.push(value(`${pointer}/${result.length}`));
        }
        skipSpace();
        if (text[pos] === ",") {
          pos++;
        } else if (text[pos] === close) {
          pos++;
          return result;
        } else {
          fail(`väntade , eller ${close}`);
        }
      }
    }

    if (char === '"') return string();
    const literal = take(/true|false|null/y);
    if (literal !== null) return JSON.parse(literal);
    const number = take(/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y);
    if (number !== null) return Number(number);
    return fail(
      pos >= text.length ? "filen tar slut för tidigt" : "väntade ett värde",
    );
  };

  const data = value("");
  skipSpace();
  if (pos < text.length) fail("det finns tecken efter filens slut");
  return { data, lines, duplicates };
}

// ---------------------------------------------------------------------------
// Validator for the parts of JSON Schema draft-07 that our schemas use
// ---------------------------------------------------------------------------

const KNOWN_KEYWORDS = new Set([
  "$ref",
  "$schema",
  "additionalProperties",
  "allOf",
  "anyOf",
  "const",
  "contains",
  "definitions",
  "description",
  "else",
  "enum",
  "if",
  "items",
  "minItems",
  "minLength",
  "pattern",
  "properties",
  "required",
  "then",
  "title",
  "type",
  "uniqueItems",
]);

const typeOf = (v) =>
  v === null ? "null" : Array.isArray(v) ? "array" : typeof v;

const TYPE_NAMES = {
  array: "en lista",
  boolean: "true eller false",
  integer: "ett heltal",
  null: "null",
  number: "ett tal",
  object: "ett objekt",
  string: "en sträng",
};

function validate(data, schema, root, pointer = "") {
  // An unsupported keyword must not silently pass everything
  for (const keyword of Object.keys(schema)) {
    if (!KNOWN_KEYWORDS.has(keyword)) {
      throw new Error(`Schemat använder "${keyword}" som skriptet inte kan.`);
    }
  }
  if (schema.$ref) {
    const name = schema.$ref.replace("#/definitions/", "");
    return validate(data, root.definitions[name], root, pointer);
  }

  const errors = [];
  const error = (message, at = pointer) => errors.push({ at, message });
  const check = (value, sub, at = pointer) => validate(value, sub, root, at);
  const type = typeOf(data);

  if (schema.type) {
    const allowed = [schema.type].flat();
    const matches = allowed.some(
      (t) => t === type || (t === "integer" && Number.isInteger(data)),
    );
    if (!matches) {
      error(`ska vara ${allowed.map((t) => TYPE_NAMES[t]).join(" eller ")}`);
      return errors;
    }
  }
  if (schema.enum && !schema.enum.includes(data)) {
    const values = schema.enum.map((v) => JSON.stringify(v)).join(", ");
    error(`otillåtet värde (skiftlägeskänsligt). Tillåtna: ${values}`);
  }
  if (Object.hasOwn(schema, "const") && data !== schema.const) {
    error(`ska vara ${JSON.stringify(schema.const)}`);
  }
  if (type === "string") {
    if (data.length < (schema.minLength ?? 0)) error("får inte vara tom");
    if (schema.pattern && !new RegExp(schema.pattern, "u").test(data)) {
      error(`har fel form. ${schema.description ?? ""}`.trim());
    }
  }
  if (type === "array") {
    if (data.length < (schema.minItems ?? 0)) error("listan får inte vara tom");
    if (schema.uniqueItems) {
      const seen = new Set();
      data.forEach((item, i) => {
        const key = JSON.stringify(item);
        if (seen.has(key)) error("finns redan i listan", `${pointer}/${i}`);
        seen.add(key);
      });
    }
    if (schema.items) {
      data.forEach((item, i) =>
        errors.push(...check(item, schema.items, `${pointer}/${i}`)),
      );
    }
    if (
      schema.contains &&
      !data.some((item) => check(item, schema.contains).length === 0)
    ) {
      error("saknar en post som krävs");
    }
  }
  if (type === "object") {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(data, key)) error(`nyckeln "${key}" saknas`);
    }
    const properties = schema.properties ?? {};
    for (const [key, value] of Object.entries(data)) {
      if (Object.hasOwn(properties, key)) {
        errors.push(...check(value, properties[key], `${pointer}/${key}`));
      } else if (schema.additionalProperties === false) {
        const similar = Object.keys(properties).find(
          (p) => p.toLowerCase() === key.toLowerCase(),
        );
        error(
          `okänd nyckel "${key}"${similar ? ` (menade du "${similar}"?)` : ""}`,
          `${pointer}/${key}`,
        );
      }
    }
  }
  for (const sub of schema.allOf ?? []) errors.push(...check(data, sub));
  if (schema.anyOf && !schema.anyOf.some((s) => check(data, s).length === 0)) {
    error("passar inte något av de tillåtna alternativen");
  }
  if (schema.if) {
    const branch = check(data, schema.if).length === 0 ? "then" : "else";
    if (schema[branch]) errors.push(...check(data, schema[branch]));
  }
  return errors;
}

// ---------------------------------------------------------------------------
// File types and checks that a schema cannot express
// ---------------------------------------------------------------------------

function detectType(data) {
  if (typeOf(data) !== "object") return null;
  const has = (key) => Object.hasOwn(data, key);
  if (has("tools") && has("map")) return { name: "kartfil" };
  if (has("mapserviceBase") || has("availableTools")) {
    return { name: "appConfig.json", schema: "appconfig.schema.json" };
  }
  if (has("router") || has("layermanager")) {
    return { name: "Admins config.json", schema: "admin-config.schema.json" };
  }
  if (Object.keys(data).some((key) => /layers$/i.test(key))) {
    return { name: "layers.json", schema: "layers.schema.json" };
  }
  return null;
}

function findDuplicateIds(store) {
  const first = new Map(); // id -> pointer
  const errors = [];
  for (const [list, layers] of Object.entries(store)) {
    if (!Array.isArray(layers)) continue;
    layers.forEach((layer, i) => {
      if (typeof layer?.id !== "string") return;
      const at = `/${list}/${i}`;
      if (first.has(layer.id)) {
        errors.push({
          at,
          message: `id finns redan på ${describe(first.get(layer.id), store)}`,
        });
      } else {
        first.set(layer.id, at);
      }
    });
  }
  return errors;
}

// "/wmslayers/3/layersInfo/0/id" -> "wmslayers[3] (id abc123).layersInfo[0].id"
function describe(pointer, data) {
  let current = data;
  let text = "";
  for (const part of pointer.split("/").slice(1)) {
    const inList = Array.isArray(current);
    current = current?.[part];
    text += inList ? `[${part}]` : `${text ? "." : ""}${part}`;
    // Layer ids are not secrets and are what Admin and the map files refer to
    if (/^\w+layers\[\d+\]$/.test(text) && typeof current?.id === "string") {
      text += ` (id ${current.id})`;
    }
  }
  return text || "filen";
}

function loadSchema(file) {
  const dir = SCHEMA_DIRS.find((d) => existsSync(join(d, file)));
  if (!dir) {
    throw new Error(
      `Hittar inte ${file}. Letade i:\n  ${SCHEMA_DIRS.join("\n  ")}`,
    );
  }
  return JSON.parse(readFileSync(join(dir, file), "utf8"));
}

/** @returns {number} 0 = ok, 1 = errors in the file, 2 = not checked */
function checkFile(path) {
  console.log(`\n${path}`);
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch (e) {
    console.log(`  Kan inte läsa filen (${e.code}).`);
    return 2;
  }

  // Browsers strip a byte order mark, the backend's JSON.parse does not
  const hasBom = text.startsWith("\uFEFF");
  if (hasBom) text = text.slice(1);

  let parsed;
  try {
    parsed = parseJson(text);
  } catch (e) {
    console.log(`  FEL  syntax, ${e.message}`);
    return 1;
  }
  const { data, lines, duplicates } = parsed;

  const type = detectType(data);
  if (!type) {
    console.log("  Känner inte igen filen. Inget kontrollerat utöver syntax.");
    return 2;
  }
  if (!type.schema) {
    console.log(`  Syntaxen är riktig. Schema för ${type.name} saknas ännu.`);
    return 2;
  }

  const schema = loadSchema(type.schema);
  const errors = validate(data, schema, schema);
  if (type.name === "layers.json") {
    errors.push(...findDuplicateIds(data));
    if (hasBom) {
      errors.push({
        at: "",
        message: "filen börjar med en BOM. Spara som UTF-8 utan BOM",
      });
    }
  }

  const lineOf = (at) => lines.get(at) ?? 1;
  errors.sort((a, b) => lineOf(a.at) - lineOf(b.at));
  for (const { at, message } of errors) {
    console.log(`  FEL  rad ${lineOf(at)}: ${describe(at, data)}: ${message}`);
  }
  for (const { key, line } of duplicates) {
    console.log(
      `  VARNING  rad ${line}: nyckeln "${key}" står två gånger, den sista gäller`,
    );
  }
  console.log(
    errors.length
      ? `  ${type.name}: ${errors.length} fel`
      : `  ${type.name}: OK`,
  );
  return errors.length ? 1 : 0;
}

const files = process.argv.slice(2);
if (files.length === 0 || files.includes("--help")) {
  console.log("Användning: node validate-config.mjs <fil> [<fil> ...]");
  process.exit(files.length ? 0 : 2);
}

try {
  process.exitCode = Math.max(...files.map(checkFile));
} catch (e) {
  console.error(e.message);
  process.exitCode = 2;
}
