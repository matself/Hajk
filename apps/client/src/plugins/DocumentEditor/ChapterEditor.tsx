import { useState } from "react";
import { generateHTML, generateJSON } from "@tiptap/core";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { cleanHtml, extensions, losesContent } from "./extensions";

type Command = [label: string, title: string, active: string, run: () => void];

const promptLink = (editor: Editor, kind: "data-link" | "data-maplink") => {
  const current = editor.getAttributes("link")[kind] ?? "";
  const url = window.prompt(
    kind === "data-maplink"
      ? "Klistra in en kartlänk (från Dela-verktyget). Tomt tar bort länken."
      : "Webbadress. Tomt tar bort länken.",
    current
  );
  if (url === null) return;
  const chain = editor.chain().focus().extendMarkRange("link");
  if (!url.trim()) {
    chain.unsetMark("link").run();
    return;
  }
  if (!/^(https?:|mailto:|\/|#)/i.test(url.trim())) {
    window.alert(
      "Adressen ska börja med https://, http://, mailto:, / eller #"
    );
    return;
  }
  let value = url.trim();
  // A map link has to keep the document window open, as in Admin.
  if (kind === "data-maplink" && value.includes("#")) {
    const [start, hash] = value.split("#");
    const params = new URLSearchParams(hash);
    params.set("p", "documentviewer");
    value = `${start}#${params}`;
  }
  chain.setMark("link", { href: value, [kind]: value, target: "_blank" }).run();
};

/** Links the selection, or a new phrase, to what the map shows. */
const linkToView = (editor: Editor, link: string) => {
  const attrs = { href: link, "data-maplink": link, target: "_blank" };
  const chain = editor.chain().focus();
  if (editor.state.selection.empty && !editor.isActive("link")) {
    chain
      .insertContent({
        type: "text",
        text: "Visa i kartan",
        marks: [{ type: "link", attrs }],
      })
      .run();
  } else {
    chain.extendMarkRange("link").setMark("link", attrs).run();
  }
};

function Toolbar({
  editor,
  currentLink,
}: {
  editor: Editor;
  currentLink: () => string;
}) {
  useEditorState({
    editor,
    selector: ({ transactionNumber }) => transactionNumber,
  });
  const chain = () => editor.chain().focus();
  const commands: Command[] = [
    ["F", "Fet", "bold", () => chain().toggleBold().run()],
    ["K", "Kursiv", "italic", () => chain().toggleItalic().run()],
    ["U", "Understruken", "underline", () => chain().toggleUnderline().run()],
    ["Brödtext", "Brödtext", "paragraph", () => chain().setParagraph().run()],
    ...([2, 3, 4] as const).map(
      (level): Command => [
        `R${level - 1}`,
        `Mellanrubrik ${level - 1}`,
        `heading${level}`,
        () => chain().toggleHeading({ level }).run(),
      ]
    ),
    [
      "• Lista",
      "Punktlista",
      "bulletList",
      () => chain().toggleBulletList().run(),
    ],
    [
      "1. Lista",
      "Numrerad lista",
      "orderedList",
      () => chain().toggleOrderedList().run(),
    ],
    [
      "Faktaruta",
      "Faktaruta",
      "blockquote",
      () =>
        editor.isActive("blockquote")
          ? chain().lift("blockquote").run()
          : chain().wrapIn("blockquote", { "data-text-section": "" }).run(),
    ],
    ["Webblänk", "Webblänk", "", () => promptLink(editor, "data-link")],
    ["Kartlänk", "Kartlänk", "", () => promptLink(editor, "data-maplink")],
    [
      "Länka kartvyn",
      "Länka till det som kartan visar nu",
      "",
      () => linkToView(editor, currentLink()),
    ],
    ["Ångra", "Ångra", "", () => chain().undo().run()],
    ["Gör om", "Gör om", "", () => chain().redo().run()],
  ];
  const isActive = (name: string) =>
    name.startsWith("heading")
      ? editor.isActive("heading", { level: Number(name.slice(-1)) })
      : name !== "" && editor.isActive(name);

  return (
    <Box
      role="toolbar"
      aria-label="Textformatering"
      sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mb: 1 }}
    >
      {commands.map(([label, title, active, run]) => (
        <Button
          key={label}
          size="small"
          title={title}
          aria-label={title}
          aria-pressed={active ? isActive(active) : undefined}
          variant={isActive(active) ? "contained" : "outlined"}
          onClick={run}
        >
          {label}
        </Button>
      ))}
    </Box>
  );
}

interface Props {
  html: string;
  onChange: (html: string) => void;
  currentLink: () => string;
  onShowMap: (link: string) => void;
}

/** Mount with a `key` per chapter: `html` is only read on mount. */
export default function ChapterEditor({
  html,
  onChange,
  currentLink,
  onShowMap,
}: Props) {
  const [locked, setLocked] = useState(() => {
    const roundTrip = generateHTML(generateJSON(html, extensions), extensions);
    return losesContent(html, cleanHtml(roundTrip));
  });
  const editor = useEditor({
    extensions,
    content: html,
    editable: !locked,
    editorProps: {
      attributes: { "aria-label": "Kapiteltext", class: "chapter-text" },
    },
    onUpdate: ({ editor }) =>
      onChange(editor.isEmpty ? "" : cleanHtml(editor.getHTML())),
  });

  if (!editor) return null;

  return (
    <>
      {locked ? (
        <Alert
          severity="warning"
          sx={{ mb: 1 }}
          action={
            <Button
              color="inherit"
              onClick={() => {
                editor.setEditable(true);
                setLocked(false);
              }}
            >
              Redigera ändå
            </Button>
          }
        >
          Kapitlet har innehåll som editorn inte kan bevara fullt ut. Om du
          redigerar och sparar kan det försvinna.
        </Alert>
      ) : (
        <Toolbar editor={editor} currentLink={currentLink} />
      )}
      <Box
        onClickCapture={(event) => {
          const link = (event.target as HTMLElement)
            .closest("a[data-maplink]")
            ?.getAttribute("data-maplink");
          if (link) {
            event.preventDefault();
            onShowMap(link);
          }
        }}
        sx={{
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          "& .chapter-text": { minHeight: 300, p: 2, outline: "none" },
          "& .chapter-text:focus-visible": { boxShadow: "0 0 0 2px #1976d2" },
          "& blockquote": { bgcolor: "action.hover", m: 0, p: 2 },
          "& img, & iframe, & video": { maxWidth: "100%" },
        }}
      >
        <EditorContent editor={editor} />
      </Box>
    </>
  );
}
