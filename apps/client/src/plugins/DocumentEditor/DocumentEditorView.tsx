import { useCallback, useEffect, useRef, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import {
  ApiError,
  listDocuments,
  loadDocument,
  saveDocument,
  setApiBase,
} from "./api";
import {
  getChapter,
  moveChapter,
  newChapter,
  removeChapter,
  updateChapter,
  type Chapter,
  type HajkDocument,
  type Path,
} from "./chapters";
import ChapterEditor from "./ChapterEditor";
import ChapterTree from "./ChapterTree";
import type OlMap from "ol/Map";
import { currentLink, showLink, type HajkApp } from "./mapLink";
import DocumentPicker, { type DocumentRef } from "./DocumentPicker";
import Login from "./Login";

const describe = (error: unknown) => {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 403) return "Du har inte behörighet att redigera dokument.";
  if (status === 413)
    return "Dokumentet är större än serverns gräns (REQUEST_LIMIT).";
  return `Åtgärden misslyckades${status ? ` (HTTP ${status})` : ""}.`;
};

interface Props {
  app: HajkApp;
  map: OlMap;
  /** Set by BaseWindowPlugin. */
  windowVisible?: boolean;
}

export default function DocumentEditorView({ app, map, windowVisible }: Props) {
  setApiBase(app.config.appConfig.mapserviceBase);

  const [access, setAccess] = useState<"checking" | "login" | "ok">("checking");
  const [ref, setRef] = useState<DocumentRef>({ folder: "", name: "" });
  const [doc, setDoc] = useState<HajkDocument | null>(null);
  const [selected, setSelected] = useState<Path>([0]);
  // Bumped when chapters change place, so that the editor is mounted anew.
  const [version, setVersion] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const panel = useRef<HTMLDivElement>(null);
  const shown = useRef("");

  const onError = useCallback((error: unknown) => {
    // An expired session while editing keeps the unsaved text on screen.
    if (error instanceof ApiError && error.status === 401) setAccess("login");
    else setMessage({ ok: false, text: describe(error) });
  }, []);

  const checkAccess = useCallback(() => {
    listDocuments("").then(
      () => setAccess("ok"),
      (error) => {
        setAccess("ok");
        onError(error);
      }
    );
  }, [onError]);

  // Not until the window is opened: most visitors never use the editor.
  const started = useRef(false);
  useEffect(() => {
    if (!windowVisible || started.current) return;
    started.current = true;
    checkAccess();
  }, [windowVisible, checkAccess]);

  const show = useCallback(
    (link: string) => showLink(app, map, panel.current, link),
    [app, map]
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // The map follows the text: show the chapter's first map link when the
  // chapter is opened.
  useEffect(() => {
    const key = `${version}-${selected.join(".")}`;
    const chapter = doc && getChapter(doc.chapters, selected);
    if (!chapter || shown.current === key) return;
    shown.current = key;
    const link = new DOMParser()
      .parseFromString(chapter.html, "text/html")
      .querySelector("a[data-maplink]")
      ?.getAttribute("data-maplink");
    if (link) show(link);
  }, [doc, selected, version, show]);

  const open = (next: DocumentRef) => {
    if (dirty && !window.confirm("Släng ändringar som inte är sparade?"))
      return;
    setRef(next);
    setDoc(null);
    setDirty(false);
    setMessage(undefined);
    setSelected([0]);
    if (next.name) {
      loadDocument(next.folder, next.name).then((loaded) => {
        setDoc(loaded);
        setVersion((v) => v + 1);
      }, onError);
    }
  };

  const change = (chapters: Chapter[]) => {
    setDoc((current) => current && { ...current, chapters });
    setDirty(true);
    setMessage(undefined);
  };

  const restructure = (chapters: Chapter[], path: Path) => {
    change(chapters);
    setSelected(path);
    setVersion((v) => v + 1);
  };

  const save = () => {
    if (!doc) return;
    saveDocument(ref.folder, ref.name, doc).then(() => {
      setDirty(false);
      setMessage({ ok: true, text: "Sparat." });
    }, onError);
  };

  const chapter = doc ? getChapter(doc.chapters, selected) : undefined;
  const siblingPath = selected.slice(0, -1);
  const index = selected[selected.length - 1];

  return (
    <>
      {access === "login" && <Login onDone={checkAccess} />}
      {/* Hidden rather than unmounted, so that logging in again loses nothing. */}
      <Box
        ref={panel}
        sx={{
          display: access === "ok" ? "block" : "none",
          // Window turns text selection off, which an editor can't do without.
          userSelect: "text",
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: "wrap", alignItems: "start", mb: 2 }}
        >
          <DocumentPicker
            key={access}
            value={ref}
            map={app.config.activeMap}
            onChange={open}
            onError={onError}
          />
          <Button variant="contained" disabled={!dirty} onClick={save}>
            Spara
          </Button>
        </Stack>
        {message && (
          <Alert severity={message.ok ? "success" : "error"} sx={{ mb: 2 }}>
            {message.text}
          </Alert>
        )}
        {doc && (
          <Stack direction="column" spacing={2}>
            <Box
              component="nav"
              aria-label="Kapitel"
              sx={{ width: { md: 280 } }}
            >
              <ChapterTree
                chapters={doc.chapters}
                selected={selected}
                onSelect={setSelected}
              />
              <Button
                onClick={() =>
                  restructure(
                    [...doc.chapters, newChapter(ref.name)],
                    [doc.chapters.length]
                  )
                }
              >
                + Kapitel
              </Button>
            </Box>
            {chapter && (
              <Box
                component="main"
                sx={{ flex: 1, minWidth: 0, maxWidth: 900 }}
              >
                <TextField
                  fullWidth
                  label="Rubrik"
                  value={chapter.header}
                  onChange={(e) =>
                    change(
                      updateChapter(doc.chapters, selected, {
                        header: e.target.value,
                      })
                    )
                  }
                  sx={{ mb: 1 }}
                />
                <Stack
                  direction="row"
                  useFlexGap
                  sx={{ flexWrap: "wrap", mb: 1 }}
                >
                  <Button
                    onClick={() => {
                      const children = chapter.chapters ?? [];
                      restructure(
                        updateChapter(doc.chapters, selected, {
                          chapters: [...children, newChapter(ref.name)],
                        }),
                        [...selected, children.length]
                      );
                    }}
                  >
                    + Underkapitel
                  </Button>
                  {[-1, 1].map((step) => (
                    <Button
                      key={step}
                      onClick={() => {
                        const moved = moveChapter(doc.chapters, selected, step);
                        const target = [...siblingPath, index + step];
                        if (getChapter(doc.chapters, target)) {
                          restructure(moved, target);
                        }
                      }}
                    >
                      {step < 0 ? "Flytta upp" : "Flytta ned"}
                    </Button>
                  ))}
                  <Button
                    color="error"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Ta bort "${chapter.header}" med underkapitel?`
                        )
                      ) {
                        restructure(removeChapter(doc.chapters, selected), [0]);
                      }
                    }}
                  >
                    Ta bort
                  </Button>
                </Stack>
                <ChapterEditor
                  key={`${version}-${selected.join(".")}`}
                  html={chapter.html}
                  onChange={(html) =>
                    change(updateChapter(doc.chapters, selected, { html }))
                  }
                  currentLink={() => currentLink(app, map, panel.current)}
                  onShowMap={show}
                />
              </Box>
            )}
          </Stack>
        )}
      </Box>
    </>
  );
}
