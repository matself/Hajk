import { Mark, Node, mergeAttributes } from "@tiptap/core";
import Blockquote from "@tiptap/extension-blockquote";
import StarterKit from "@tiptap/starter-kit";

const UNSAFE_URL = /^\s*(javascript|vbscript|data:text)/i;

/** Parses stored markup without running it, and drops script hooks. */
function toSafeElement(html: string) {
  const template = document.createElement("template");
  template.innerHTML = html;
  const element = template.content.firstElementChild as HTMLElement;
  for (const el of [element, ...element.querySelectorAll("*")]) {
    for (const { name, value } of [...el.attributes]) {
      if (name.startsWith("on") || UNSAFE_URL.test(value)) {
        el.removeAttribute(name);
      }
    }
  }
  return element;
}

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
    renderHTML: ({ node }) => toSafeElement(node.attrs.html),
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
  renderHTML: ({ HTMLAttributes }) => [
    HTMLAttributes["data-hover"] && !HTMLAttributes.href ? "abbr" : "a",
    mergeAttributes(HTMLAttributes),
    0,
  ],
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
