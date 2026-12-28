import { Mark, Node, mergeAttributes } from "@tiptap/core";
import Blockquote from "@tiptap/extension-blockquote";
import StarterKit from "@tiptap/starter-kit";

const UNSAFE_URL = /^\s*(javascript|vbscript|data:text)/i;

/** Parses stored markup without running it, and drops everything scripted. */
export function sanitize(html: string) {
  const template = document.createElement("template");
  template.innerHTML = html;
  for (const el of template.content.querySelectorAll("*")) {
    if (/^(script|style|object|embed|link|meta|base|form)$/i.test(el.tagName)) {
      el.remove();
      continue;
    }
    for (const { name, value } of [...el.attributes]) {
      if (
        name.startsWith("on") ||
        name === "srcdoc" ||
        UNSAFE_URL.test(value)
      ) {
        el.removeAttribute(name);
      }
    }
  }
  return template;
}

const toSafeElement = (html: string) =>
  sanitize(html).content.firstElementChild as HTMLElement;

/** Uploaded media is stored as "../Upload/…", relative to the map service. */
export function resolveMedia(root: Element, base: string) {
  for (const el of [root, ...root.querySelectorAll("[src]")]) {
    const src = el.getAttribute("src");
    if (src?.startsWith("../")) {
      el.setAttribute("src", src.replace("../", `${base.replace(/\/$/, "")}/`));
    }
  }
}

let mediaBase = "";
export const setMediaBase = (base: string) => {
  mediaBase = base;
};

// Images, video, audio and iframes carry settings in data-* attributes that the
// map client reads. They are kept exactly as stored, as indivisible blocks.
const preserved = (name: string, inline: boolean, selectors: string[]) =>
  Node.create({
    name,
    group: inline ? "inline" : "block",
    inline,
    atom: true,
    draggable: true,
    addAttributes: () => ({ html: { default: "", rendered: false } }),
    parseHTML: () =>
      selectors.map((tag) => ({
        tag,
        priority: 100,
        getAttrs: (element) => {
          // Pasted Word images point at local files or are huge data URLs.
          const src = element.getAttribute("src") ?? "";
          if (/^(file|data|blob|cid):/i.test(src)) return false;
          return { html: element.outerHTML };
        },
      })),
    // Saved as stored; only what is shown on screen gets full addresses.
    renderHTML: ({ node }) => toSafeElement(node.attrs.html),
    addNodeView:
      () =>
      ({ node }) => {
        const dom = toSafeElement(node.attrs.html);
        resolveMedia(dom, mediaBase);
        return { dom };
      },
  });

const keep = (names: string[]) =>
  Object.fromEntries(
    names.map((name) => [
      name,
      {
        default: null,
        parseHTML: (el: HTMLElement) => el.getAttribute(name),
        renderHTML: (attrs: Record<string, string | null>) =>
          attrs[name] === null ? {} : { [name]: attrs[name] },
      },
    ])
  );

/** "Faktaruta" in Hajk: a blockquote with colour and accordion settings. */
const FactBox = Blockquote.extend({
  // Colours are stored in data-* attributes; show them on screen only.
  addNodeView:
    () =>
    ({ node }) => {
      const dom = document.createElement("blockquote");
      for (const [name, value] of Object.entries(node.attrs)) {
        if (value !== null) dom.setAttribute(name, String(value));
      }
      dom.style.backgroundColor = node.attrs["data-background-color"] ?? "";
      dom.style.borderColor = node.attrs["data-divider-color"] ?? "";
      return { dom, contentDOM: dom };
    },
  addAttributes: () =>
    keep([
      "data-text-section",
      "data-accordion",
      "data-accordion-title",
      "data-background-color",
      "data-divider-color",
      "data-text-color",
    ]),
});

/** All of Hajk's link types: web, map, document and hover text. */
const HajkLink = Mark.create({
  name: "link",
  inclusive: false,
  addAttributes: () =>
    keep([
      "href",
      "data-link",
      "data-maplink",
      "data-document",
      "data-header-identifier",
      "data-hover",
      "target",
      "rel",
    ]),
  parseHTML: () => [{ tag: "a" }, { tag: "abbr[data-hover]" }],
  renderHTML: ({ HTMLAttributes }) => {
    const attributes = mergeAttributes(HTMLAttributes);
    if (UNSAFE_URL.test(attributes.href ?? "")) delete attributes.href;
    return [
      attributes["data-hover"] && !attributes.href ? "abbr" : "a",
      attributes,
      0,
    ];
  },
});

export const extensions = [
  // Only what the map client's document viewer can show.
  StarterKit.configure({
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: false,
    strike: false,
    trailingNode: false,
  }),
  FactBox,
  HajkLink,
  preserved("blockMedia", false, ["figure", "iframe", "video", "audio"]),
  preserved("inlineMedia", true, ["img", "span[data-type]"]),
];

/**
 * TipTap wraps the content of list items and fact boxes in <p>. The document
 * viewer would render that on a line of its own, so unwrap single paragraphs.
 */
export function cleanHtml(html: string) {
  const body = new DOMParser().parseFromString(html, "text/html").body;
  for (const el of body.querySelectorAll("li, blockquote")) {
    const paragraphs = el.querySelectorAll(":scope > p");
    if (paragraphs.length === 1 && el.firstElementChild === paragraphs[0]) {
      paragraphs[0].replaceWith(...paragraphs[0].childNodes);
    }
  }
  return body.innerHTML;
}

/** True if converting `before` to `after` lost text, elements or settings. */
export function losesContent(before: string, after: string) {
  const parse = (html: string) =>
    new DOMParser().parseFromString(html, "text/html").body;
  const text = (el: HTMLElement) => el.textContent?.replace(/\s+/g, "") ?? "";
  const signatures = (el: HTMLElement) =>
    new Set(
      [...el.querySelectorAll("*")]
        .filter((e) => !["B", "I", "P", "BR"].includes(e.tagName))
        .flatMap((e) => [
          e.tagName,
          ...[...e.attributes].map((a) => `${e.tagName} ${a.name}=${a.value}`),
        ])
    );
  const [a, b] = [parse(before), parse(after)];
  const kept = signatures(b);
  return text(a) !== text(b) || [...signatures(a)].some((s) => !kept.has(s));
}
