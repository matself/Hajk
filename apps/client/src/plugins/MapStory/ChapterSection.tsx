import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import MapIcon from "@mui/icons-material/Map";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { extensions } from "./extensions";
import type { Chapter } from "./story";
import type { View } from "./view";

interface Props {
  chapter: Chapter;
  editing: boolean;
  layerName: (id: string) => string;
  currentView: () => View;
  onShow: (view: View) => void;
  onChange: (patch: Partial<Chapter>) => void;
  onMove: (step: number) => void;
  onRemove: () => void;
  onFocus: (editor: Editor) => void;
}

/** One chapter. Mount with a new `key` to read `chapter.html` again. */
export default function ChapterSection({
  chapter,
  editing,
  layerName,
  currentView,
  onShow,
  onChange,
  onMove,
  onRemove,
  onFocus,
}: Props) {
  const { title, view, html } = chapter;
  const editor = useEditor({
    extensions,
    content: html,
    editable: editing,
    editorProps: {
      attributes: { "aria-label": "Kapiteltext", class: "chapter-text" },
    },
    onFocus: ({ editor }) => onFocus(editor),
    onUpdate: ({ editor }) =>
      onChange({ html: editor.isEmpty ? "" : editor.getHTML() }),
  });

  useEffect(() => {
    editor?.setEditable(editing, false);
  }, [editor, editing]);

  const button = (label: string, run: () => void, color?: "error") => (
    <Button size="small" color={color} onClick={run}>
      {label}
    </Button>
  );

  return (
    <Box component="section" data-chapter={chapter.id} sx={{ mb: 3 }}>
      {editing ? (
        <Box sx={{ mb: 1 }}>
          <TextField
            fullWidth
            size="small"
            label="Rubrik"
            value={title}
            onChange={(e) => onChange({ title: e.target.value })}
          />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {view
              ? `Vy: zoom ${view.zoom}, ${view.layers.map(layerName).join(", ")}`
              : "Ingen egen vy. Kartan behåller föregående kapitels."}
          </Typography>
          <Button
            size="small"
            variant="outlined"
            startIcon={<MapIcon />}
            onClick={() => onChange({ view: currentView() })}
          >
            Använd den här vyn
          </Button>
          {view && button("Visa vyn", () => onShow(view))}
          {view && button("Ta bort vyn", () => onChange({ view: null }))}
          {button("Flytta upp", () => onMove(-1))}
          {button("Flytta ned", () => onMove(1))}
          {button("Ta bort kapitlet", onRemove, "error")}
        </Box>
      ) : (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="h5" component="h2" gutterBottom>
            {title}
          </Typography>
          {view && (
            <IconButton
              size="small"
              title="Visa kapitlets vy"
              aria-label="Visa kapitlets vy"
              onClick={() => onShow(view)}
            >
              <MapIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      )}
      <EditorContent editor={editor} />
    </Box>
  );
}
