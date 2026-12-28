import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type OlMap from "ol/Map";
import CloseIcon from "@mui/icons-material/Close";
import EditNoteIcon from "@mui/icons-material/EditNote";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import DocumentView from "./DocumentView";
import type { HajkApp } from "./mapLink";

interface Props {
  app: HajkApp;
  map: OlMap;
  options: {
    title?: string;
    /** The document that readers of this map see. */
    document?: string;
    folder?: string;
    visibleAtStart?: boolean;
  };
}

const KEY = "hajk.documenteditor.width";
const clamp = (width: number) =>
  Math.round(Math.min(window.innerWidth * 0.7, Math.max(360, width)));

/**
 * A document docked beside the map. Readers and writers share the view; the
 * latter can switch on editing.
 */
export default function DocumentEditor({ app, map, options }: Props) {
  const title = options.title || "Dokument";
  const narrow = useMediaQuery("(max-width: 899px)");
  const [open, setOpen] = useState(options.visibleAtStart === true);
  // Stays mounted after closing, so that unsaved text is not lost.
  const [opened, setOpened] = useState(open);
  const [width, setWidth] = useState(() =>
    clamp(Number(localStorage.getItem(KEY)) || window.innerWidth / 2)
  );

  // The drawer and the dock don't exist yet at the very first render.
  const [, setMounted] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setMounted(true));
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    app.globalObserver.publish(
      "core.setDockedPanelWidth",
      open && !narrow ? width : 0
    );
  }, [app, open, narrow, width]);

  const resize = (next: number) => {
    setWidth(clamp(next));
    localStorage.setItem(KEY, String(clamp(next)));
  };

  const buttons = document.getElementById("plugin-buttons");
  const dock = narrow ? document.body : document.getElementById("docked-panel");

  return (
    <>
      {buttons &&
        createPortal(
          <ListItemButton
            divider
            selected={open}
            onClick={() => {
              setOpen(true);
              setOpened(true);
              app.globalObserver.publish("core.onlyHideDrawerIfNeeded");
            }}
          >
            <ListItemIcon>
              <EditNoteIcon />
            </ListItemIcon>
            <ListItemText primary={title} />
          </ListItemButton>,
          buttons
        )}
      {opened &&
        dock &&
        createPortal(
          <Paper
            component="aside"
            aria-label={title}
            square
            elevation={4}
            sx={{
              display: open ? "flex" : "none",
              flexDirection: "column",
              pointerEvents: "auto",
              ...(narrow
                ? // Lower part of a small screen, the map above.
                  {
                    position: "fixed",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: "60%",
                    zIndex: 1300,
                  }
                : { position: "relative", height: "100%" }),
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", pl: 2 }}>
              <Typography variant="h6" component="h1" sx={{ flex: 1 }}>
                {title}
              </Typography>
              <IconButton aria-label="Stäng" onClick={() => setOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Box>
            <Box sx={{ flex: 1, minHeight: 0 }}>
              <DocumentView
                app={app}
                map={map}
                initial={{
                  folder: options.folder ?? "",
                  name: options.document ?? "",
                }}
              />
            </Box>
            {!narrow && (
              <Box
                role="separator"
                tabIndex={0}
                aria-label="Bredd på dokumentet"
                aria-orientation="vertical"
                aria-valuenow={width}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") resize(width - 40);
                  if (e.key === "ArrowRight") resize(width + 40);
                }}
                onPointerDown={(e) =>
                  e.currentTarget.setPointerCapture(e.pointerId)
                }
                onPointerMove={(e) => {
                  if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                  const panel = e.currentTarget.parentElement as HTMLElement;
                  resize(e.clientX - panel.getBoundingClientRect().left);
                }}
                sx={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  right: 0,
                  width: 6,
                  cursor: "col-resize",
                  touchAction: "none",
                  "&:hover, &:focus-visible": { bgcolor: "primary.main" },
                }}
              />
            )}
          </Paper>,
          dock
        )}
    </>
  );
}
