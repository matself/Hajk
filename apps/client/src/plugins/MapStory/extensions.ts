import { Mark, Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import ImageBlock from "./ImageBlock";

const dataAttribute = (name: string, attribute: string) => ({
  default: "",
  parseHTML: (el: HTMLElement) => el.getAttribute(attribute) ?? "",
  renderHTML: (attrs: Record<string, string>) => ({
    [attribute]: attrs[name],
  }),
});

/** A picture of its own between the paragraphs. */
const StoryImage = Node.create({
  name: "storyImage",
  group: "block",
  atom: true,
  draggable: true,
  addAttributes: () => ({
    file: dataAttribute("file", "data-image"),
    caption: dataAttribute("caption", "data-caption"),
    source: dataAttribute("source", "data-source"),
  }),
  parseHTML: () => [{ tag: "figure[data-image]" }],
  renderHTML: ({ HTMLAttributes }) => ["figure", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(ImageBlock),
});

/** A link in the text that shows a view in the map. */
const ViewLink = Mark.create({
  name: "viewLink",
  inclusive: false,
  addAttributes: () => ({
    view: {
      default: null,
      parseHTML: (el: HTMLElement) => el.getAttribute("data-view"),
      renderHTML: (attrs: { view: string }) => ({ "data-view": attrs.view }),
    },
  }),
  parseHTML: () => [{ tag: "a[data-view]" }],
  renderHTML: ({ HTMLAttributes }) => [
    "a",
    mergeAttributes(HTMLAttributes, { role: "button", tabindex: "0" }),
    0,
  ],
});

// The editor also draws the text for readers. Whatever is not listed here,
// scripts included, is dropped when a story is read.
export const extensions = [
  StarterKit.configure({
    heading: { levels: [3, 4] },
    link: { openOnClick: false },
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    trailingNode: false,
  }),
  ViewLink,
  StoryImage,
];
