import { useEffect, useMemo, useState } from "react";
import { generateHTML, generateJSON } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import {
  cleanHtml,
  extensions,
  losesContent,
  resolveMedia,
  sanitize,
} from "./extensions";

interface Props {
  html: string;
  editing: boolean;
  mediaBase: string;
  onChange: (html: string) => void;
  onFocus: (editor: Editor) => void;
}

/**
 * The text of one chapter, drawn the same way for readers and writers.
 * Mount with a `key` per chapter: `html` is only read on mount.
 */
export default function ChapterText({
  html,
  editing,
  mediaBase,
  onChange,
  onFocus,
}: Props) {
  // Markup that the editor can't hold is shown as stored instead, so that
  // readers never miss anything.
  const [fallback, setFallback] = useState(() => {
    const roundTrip = generateHTML(generateJSON(html, extensions), extensions);
    return losesContent(html, cleanHtml(roundTrip));
  });
  const stored = useMemo(() => {
    const template = sanitize(html);
    const box = document.createElement("div");
    box.append(template.content);
    resolveMedia(box, mediaBase);
    return box.innerHTML;
  }, [html, mediaBase]);

  const editor = useEditor({
    extensions,
    content: html,
    editable: editing,
    editorProps: {
      attributes: { "aria-label": "Kapiteltext", class: "chapter-text" },
    },
    onFocus: ({ editor }) => onFocus(editor),
    onUpdate: ({ editor }) =>
      onChange(editor.isEmpty ? "" : cleanHtml(editor.getHTML())),
  });

  useEffect(() => {
    editor?.setEditable(editing, false);
  }, [editor, editing]);

  if (fallback) {
    return (
      <>
        {editing && (
          <Alert
            severity="warning"
            sx={{ mb: 1 }}
            action={
              <Button color="inherit" onClick={() => setFallback(false)}>
                Redigera ändå
              </Button>
            }
          >
            Kapitlet har innehåll som editorn inte kan bevara fullt ut. Om du
            redigerar och publicerar kan det försvinna.
          </Alert>
        )}
        <Box
          className="chapter-text"
          dangerouslySetInnerHTML={{ __html: stored }}
        />
      </>
    );
  }

  return <EditorContent editor={editor} />;
}
