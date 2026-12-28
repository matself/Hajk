import { useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";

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

/** Formats the chapter that has the cursor. */
export default function Toolbar({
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
      sx={{ display: "flex", flexWrap: "wrap", gap: 0.5 }}
    >
      {commands.map(([label, title, active, run]) => (
        <Button
          key={label}
          size="small"
          title={title}
          aria-label={title}
          aria-pressed={active ? isActive(active) : undefined}
          variant={isActive(active) ? "contained" : "outlined"}
          // Keep the cursor in the text.
          onMouseDown={(e) => e.preventDefault()}
          onClick={run}
        >
          {label}
        </Button>
      ))}
    </Box>
  );
}
