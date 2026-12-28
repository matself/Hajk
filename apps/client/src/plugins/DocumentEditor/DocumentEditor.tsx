import EditNoteIcon from "@mui/icons-material/EditNote";

import BaseWindowPlugin from "../BaseWindowPlugin";
import DocumentEditorView from "./DocumentEditorView";

// BaseWindowPlugin is plain JavaScript and passes its props on.
const Base = BaseWindowPlugin as unknown as React.ComponentType<
  Record<string, unknown>
>;

/** Writes DocumentHandler documents, with the map visible beside the text. */
export default function DocumentEditor(props: {
  app: Parameters<typeof DocumentEditorView>[0]["app"];
  map: Parameters<typeof DocumentEditorView>[0]["map"];
  [key: string]: unknown;
}) {
  return (
    <Base
      {...props}
      type="DocumentEditor"
      custom={{
        icon: <EditNoteIcon />,
        title: "Dokumentredigering",
        description: "Skriv dokument med kartan bredvid",
        // Half the screen, so that the text and the map are equally visible.
        width: Math.max(420, Math.round(window.innerWidth / 2) - 80),
        height: "auto",
        allowMaximizedWindow: false,
      }}
    >
      <DocumentEditorView app={props.app} map={props.map} />
    </Base>
  );
}
