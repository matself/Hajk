import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import { imageUrl } from "./api";

/** An image with its caption and source, as fields while editing. */
export default function ImageBlock({
  node,
  editor,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const { file, caption, source } = node.attrs as Record<string, string>;
  const editing = editor.isEditable;
  const picture = (
    <Box
      component="img"
      src={imageUrl(file)}
      alt={caption}
      sx={{
        display: "block",
        width: "100%",
        maxHeight: "60vh",
        objectFit: "contain",
      }}
    />
  );
  const field = (name: "caption" | "source", label: string) => (
    <TextField
      fullWidth
      size="small"
      label={label}
      value={node.attrs[name]}
      onChange={(e) => updateAttributes({ [name]: e.target.value })}
      sx={{ mt: 1 }}
    />
  );

  return (
    <NodeViewWrapper as="figure">
      {editing ? (
        <>
          {picture}
          {field("caption", "Bildtext")}
          {field("source", "Källa")}
          <Button size="small" color="error" onClick={deleteNode}>
            Ta bort bilden
          </Button>
        </>
      ) : (
        <>
          <Box
            component="button"
            type="button"
            aria-label={`Visa bilden stor: ${caption}`}
            data-enlarge={file}
            data-caption={caption}
            data-source={source}
            sx={{
              display: "block",
              width: "100%",
              p: 0,
              border: 0,
              background: "none",
              cursor: "zoom-in",
            }}
          >
            {picture}
          </Box>
          {(caption || source) && (
            <Box component="figcaption" sx={{ typography: "body2", mt: 0.5 }}>
              {caption}
              {source && <Box sx={{ color: "text.secondary" }}>{source}</Box>}
            </Box>
          )}
        </>
      )}
    </NodeViewWrapper>
  );
}
