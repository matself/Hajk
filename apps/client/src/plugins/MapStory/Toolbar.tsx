import { useRef, useState } from "react";
import { useEditorState } from "@tiptap/react";
import { Selection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { uploadImage } from "./api";
import { resizeImage } from "./resizeImage";
import type { View } from "./view";

type Command = [label: string, title: string, active: string, run: () => void];

const webLink = (editor: Editor) => {
  const url = window.prompt(
    "Webbadress. Tomt tar bort länken.",
    editor.getAttributes("link").href ?? ""
  );
  if (url === null) return;
  const chain = editor.chain().focus().extendMarkRange("link");
  if (!url.trim()) chain.unsetLink().run();
  else if (!/^(https?:|mailto:)/i.test(url.trim())) {
    window.alert("Adressen ska börja med https://, http:// eller mailto:");
  } else chain.setLink({ href: url.trim() }).run();
};

/** Links the selection, or a new phrase, to what the map shows. */
const viewLink = (editor: Editor, view: View) => {
  const attrs = { view: JSON.stringify(view) };
  const chain = editor.chain().focus();
  if (editor.isActive("viewLink")) {
    chain.extendMarkRange("viewLink").unsetMark("viewLink").run();
  } else if (editor.state.selection.empty) {
    chain
      .insertContent({
        type: "text",
        text: "Visa i kartan",
        marks: [{ type: "viewLink", attrs }],
      })
      .run();
  } else {
    chain.setMark("viewLink", attrs).run();
  }
};

/** Formats the chapter that has the cursor. */
export default function Toolbar({
  editor,
  currentView,
  story,
  onError,
}: {
  editor: Editor;
  currentView: () => View;
  story: string;
  onError: (error: unknown) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const addImage = async (file: File) => {
    setUploading(true);
    try {
      const path = await uploadImage(story, await resizeImage(file));
      editor
        .chain()
        .focus()
        .insertContent({ type: "storyImage", attrs: { file: path } })
        .command(({ tr, state }) => {
          // Room to go on writing, also when the image ends the chapter.
          if (tr.doc.lastChild?.type.name === "storyImage") {
            tr.insert(
              tr.doc.content.size,
              state.schema.nodes.paragraph.create()
            );
            tr.setSelection(Selection.atEnd(tr.doc));
          }
          return true;
        })
        .run();
    } catch (error) {
      onError(error);
    } finally {
      setUploading(false);
    }
  };
  useEditorState({
    editor,
    selector: ({ transactionNumber }) => transactionNumber,
  });
  const chain = () => editor.chain().focus();
  const commands: Command[] = [
    ["F", "Fet", "bold", () => chain().toggleBold().run()],
    ["K", "Kursiv", "italic", () => chain().toggleItalic().run()],
    ["U", "Understruken", "underline", () => chain().toggleUnderline().run()],
    [
      "Rubrik",
      "Mellanrubrik",
      "heading",
      () => chain().toggleHeading({ level: 3 }).run(),
    ],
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
      () => chain().toggleBlockquote().run(),
    ],
    ["Webblänk", "Webblänk", "link", () => webLink(editor)],
    [
      "Länka vyn",
      "Länka texten till det kartan visar nu. På en länk: ta bort den.",
      "viewLink",
      () => viewLink(editor, currentView()),
    ],
    ["Ångra", "Ångra", "", () => chain().undo().run()],
    ["Gör om", "Gör om", "", () => chain().redo().run()],
  ];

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
          aria-pressed={active ? editor.isActive(active) : undefined}
          variant={active && editor.isActive(active) ? "contained" : "outlined"}
          // Keep the cursor in the text.
          onMouseDown={(e) => e.preventDefault()}
          onClick={run}
        >
          {label}
        </Button>
      ))}
      <Button
        size="small"
        variant="outlined"
        disabled={uploading}
        onClick={() => picker.current?.click()}
      >
        {uploading ? "Laddar upp…" : "Bild"}
      </Button>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) addImage(file);
        }}
      />
    </Box>
  );
}
