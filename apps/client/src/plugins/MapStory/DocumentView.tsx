import { useCallback, useEffect, useRef, useState } from "react";
import type OlMap from "ol/Map";
import type { Editor } from "@tiptap/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import {
  ApiError,
  deleteDraft,
  loadDocument,
  loadDraft,
  saveDocument,
  saveDraft,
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
import ChapterText from "./ChapterText";
import DocumentPicker, { type DocumentRef } from "./DocumentPicker";
import { setMediaBase } from "./extensions";
import Login from "./Login";
import { currentLink, showLink, type HajkApp } from "./mapLink";
import Toolbar from "./Toolbar";

const describe = (error: unknown) => {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 403) return "Du har inte behörighet att redigera dokument.";
  if (status === 404) return "Dokumentet hittades inte.";
  if (status === 413)
    return "Dokumentet är större än serverns gräns (REQUEST_LIMIT).";
  return `Åtgärden misslyckades${status ? ` (HTTP ${status})` : ""}.`;
};

/** A short fingerprint, to notice that the published document has changed. */
const fingerprint = (doc: HajkDocument) => {
  let hash = 5381;
  for (const c of JSON.stringify(doc)) {
    hash = ((hash << 5) + hash + c.charCodeAt(0)) | 0;
  }
  return String(hash);
};

const firstMapLink = (html: string) =>
  new DOMParser()
    .parseFromString(html, "text/html")
    .querySelector("a[data-maplink]")
    ?.getAttribute("data-maplink");

/** The chapter's first map link, or that of the nearest chapter above it. */
const mapLinkFor = (chapters: Chapter[], path: Path) => {
  for (let length = path.length; length > 0; length--) {
    const chapter = getChapter(chapters, path.slice(0, length));
    const link = chapter && firstMapLink(chapter.html);
    if (link) return link;
  }
};

const flatten = (chapters: Chapter[], parent: Path = []) =>
  chapters.flatMap((chapter, i): { chapter: Chapter; path: Path }[] => [
    { chapter, path: [...parent, i] },
    ...flatten(chapter.chapters ?? [], [...parent, i]),
  ]);

interface Props {
  app: HajkApp;
  map: OlMap;
  initial: DocumentRef;
}

export default function DocumentView({ app, map, initial }: Props) {
  const base = app.config.appConfig.mapserviceBase;
  setApiBase(base);
  setMediaBase(base);

  const [ref, setRef] = useState<DocumentRef>(initial);
  const [published, setPublished] = useState<HajkDocument | null>(null);
  // The writer's copy. Null while only reading.
  const [work, setWork] = useState<HajkDocument | null>(null);
  const [draftBase, setDraftBase] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [login, setLogin] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [follow, setFollow] = useState(true);
  const [focused, setFocused] = useState<Editor | null>(null);
  // Bumped when chapters change place, so that the editors are mounted anew.
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const scroller = useRef<HTMLDivElement>(null);
  const shown = useRef("");

  const onError = useCallback((error: unknown) => {
    // An expired session keeps the unsaved text on screen.
    if (error instanceof ApiError && error.status === 401) setLogin(true);
    else setMessage({ ok: false, text: describe(error) });
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const doc = work ?? published;
  const show = useCallback(
    (link: string) => showLink(app, map, link),
    [app, map]
  );

  // Shows the map link of the chapter that is being read.
  const followText = useCallback(() => {
    const box = scroller.current;
    if (!box || !doc) return;
    const line = box.getBoundingClientRect().top + box.clientHeight * 0.3;
    let current: string | undefined;
    for (const section of box.querySelectorAll<HTMLElement>("[data-path]")) {
      if (section.getBoundingClientRect().top <= line) {
        current = section.dataset.path;
      }
    }
    const link =
      current && mapLinkFor(doc.chapters, current.split(".").map(Number));
    if (link && link !== shown.current) {
      shown.current = link;
      show(link);
    }
  }, [doc, show]);

  const scrollTo = (selector: string) =>
    scroller.current
      ?.querySelector(selector)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });

  const open = (next: DocumentRef) => {
    if (dirty && !window.confirm("Släng ändringar som inte är sparade?"))
      return;
    setRef(next);
    setPublished(null);
    setWork(null);
    setDraftBase(null);
    setEditing(false);
    setDirty(false);
    setMessage(undefined);
  };

  /** Switches on editing of `source`, or of the writer's draft of it. */
  const enterEdit = useCallback(
    async (folder: string, name: string, source: HajkDocument | null) => {
      try {
        // Asking for a draft is also how admin access is checked.
        const draft = await loadDraft(folder, name || "_access");
        setWork((current) => current ?? draft?.document ?? source);
        setDraftBase((current) => current ?? draft?.base ?? null);
        setVersion((v) => v + 1);
        setEditing(true);
        setFollow(false);
        setMessage(undefined);
      } catch (error) {
        onError(error);
      }
    },
    [onError]
  );
  const startEditing = () => enterEdit(ref.folder, ref.name, published);

  // A document chosen while editing opens straight into edit mode.
  const wantEditing = useRef(false);
  useEffect(() => {
    if (!ref.name) return;
    loadDocument(ref.folder, ref.name).then((doc) => {
      setPublished(doc);
      setVersion((v) => v + 1);
      if (wantEditing.current) {
        wantEditing.current = false;
        enterEdit(ref.folder, ref.name, doc);
      }
    }, onError);
  }, [ref, onError, enterEdit]);

  const change = (chapters: Chapter[]) => {
    setWork((current) => current && { ...current, chapters });
    setDirty(true);
    setMessage(undefined);
  };

  const restructure = (chapters: Chapter[]) => {
    change(chapters);
    setFocused(null);
    setVersion((v) => v + 1);
  };

  const keepDraft = async () => {
    if (!work || !published) return;
    const start = draftBase ?? fingerprint(published);
    try {
      await saveDraft(ref.folder, ref.name, { base: start, document: work });
      setDraftBase(start);
      setDirty(false);
      setMessage({ ok: true, text: "Utkastet är sparat." });
    } catch (error) {
      onError(error);
    }
  };

  const publish = async () => {
    if (!work || !published) return;
    try {
      const latest = await loadDocument(ref.folder, ref.name);
      const question =
        fingerprint(latest) === (draftBase ?? fingerprint(published))
          ? "Publicera? Ändringarna syns då för alla."
          : "Det publicerade dokumentet har ändrats sedan du började. Skriva över det?";
      if (!window.confirm(question)) return;
      await saveDocument(ref.folder, ref.name, work);
      await deleteDraft(ref.folder, ref.name);
      setPublished(work);
      setWork(null);
      setDraftBase(null);
      setEditing(false);
      setDirty(false);
      setMessage({ ok: true, text: "Publicerat." });
    } catch (error) {
      onError(error);
    }
  };

  const discard = async () => {
    if (!window.confirm("Släng utkastet och gå tillbaka till det publicerade?"))
      return;
    try {
      await deleteDraft(ref.folder, ref.name);
      setWork(null);
      setDraftBase(null);
      setEditing(false);
      setDirty(false);
      setVersion((v) => v + 1);
    } catch (error) {
      onError(error);
    }
  };

  const onLinkClick = (event: React.MouseEvent) => {
    const link = (event.target as HTMLElement).closest("a");
    if (!link) return;
    event.preventDefault();
    const { maplink, document: name, headerIdentifier } = link.dataset;
    if (maplink) show(maplink);
    else if (editing) return;
    else if (name && name !== ref.name) open({ folder: ref.folder, name });
    else if (headerIdentifier) {
      scrollTo(`[data-id="${CSS.escape(headerIdentifier)}"]`);
    } else {
      const href = link.getAttribute("href");
      if (href) window.open(href, "_blank", "noopener");
    }
  };

  const chapters = doc ? flatten(doc.chapters) : [];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {login && (
        <Login
          onDone={() => {
            setLogin(false);
            startEditing();
          }}
        />
      )}
      <Stack spacing={1} sx={{ p: 1, borderBottom: 1, borderColor: "divider" }}>
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: "wrap", alignItems: "center" }}
        >
          {editing ? (
            <>
              <Button variant="contained" onClick={publish} disabled={!work}>
                Publicera
              </Button>
              <Button variant="outlined" onClick={keepDraft} disabled={!dirty}>
                Spara utkast
              </Button>
              <Button color="error" onClick={discard} disabled={!work}>
                Släng utkast
              </Button>
              <Button onClick={() => setEditing(false)}>Förhandsgranska</Button>
            </>
          ) : (
            <Button variant="outlined" onClick={startEditing}>
              Redigera
            </Button>
          )}
          <FormControlLabel
            control={
              <Switch
                size="small"
                checked={follow}
                onChange={(e) => {
                  setFollow(e.target.checked);
                  if (!e.target.checked) return;
                  // The map may have been moved by hand in the meantime.
                  shown.current = "";
                  followText();
                }}
              />
            }
            label="Kartan följer texten"
            sx={{ ml: "auto" }}
          />
        </Stack>
        {editing && (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: "wrap" }}
          >
            <DocumentPicker
              value={ref}
              map={app.config.activeMap}
              onChange={(next) => {
                wantEditing.current = true;
                open(next);
              }}
              onError={onError}
            />
          </Stack>
        )}
        {editing && focused && !focused.isDestroyed && (
          <Toolbar editor={focused} currentLink={() => currentLink(app, map)} />
        )}
        {work && !editing && (
          <Alert severity="info">
            Du ser ditt utkast. Läsarna ser det publicerade.
          </Alert>
        )}
        {message && (
          <Alert severity={message.ok ? "success" : "error"}>
            {message.text}
          </Alert>
        )}
      </Stack>

      <Box
        ref={scroller}
        onScroll={follow ? followText : undefined}
        onClickCapture={onLinkClick}
        sx={{
          flex: 1,
          overflow: "auto",
          px: 3,
          py: 2,
          // Room after the text, so that short chapters at the end can be
          // scrolled up to the line where the map follows them.
          containerType: "size",
          "&::after": follow
            ? { content: '""', display: "block", height: "70cqh" }
            : undefined,
          // Hajk turns text selection off in places.
          userSelect: "text",
          "& .chapter-text": { outline: "none", overflowWrap: "break-word" },
          "& [contenteditable=true]": {
            minHeight: 48,
            borderLeft: "3px solid",
            borderColor: "divider",
            pl: 1,
          },
          "& [contenteditable=true]:focus": { borderColor: "primary.main" },
          "& blockquote": {
            m: 0,
            mb: 2,
            p: 2,
            bgcolor: "action.hover",
            border: "2px solid transparent",
            borderRadius: 1,
          },
          "& blockquote[data-accordion-title]::before": {
            content: "attr(data-accordion-title)",
            fontWeight: "bold",
          },
          "& a": { color: "info.main", cursor: "pointer" },
          "& img, & iframe, & video": { maxWidth: "100%", height: "auto" },
        }}
      >
        {!ref.name && (
          <Typography>
            Inget dokument är valt för den här kartan. Välj Redigera för att
            öppna eller skapa ett.
          </Typography>
        )}
        {chapters.length > 1 && (
          <Box component="nav" aria-label="Innehåll" sx={{ mb: 3 }}>
            {chapters.map(({ chapter, path }) => (
              <Button
                key={path.join(".")}
                onClick={() => scrollTo(`[data-path="${path.join(".")}"]`)}
                sx={{
                  display: "block",
                  textAlign: "left",
                  textTransform: "none",
                  pl: 2 * (path.length - 1),
                  py: 0,
                }}
              >
                {chapter.header || "(utan rubrik)"}
              </Button>
            ))}
          </Box>
        )}
        {doc &&
          chapters.map(({ chapter, path }) => {
            const siblings = path.slice(0, -1);
            const index = path[path.length - 1];
            const move = (step: number) => {
              if (getChapter(doc.chapters, [...siblings, index + step])) {
                restructure(moveChapter(doc.chapters, path, step));
              }
            };
            return (
              <Box
                component="section"
                key={`${version}-${path.join(".")}`}
                data-path={path.join(".")}
                data-id={chapter.headerIdentifier}
                sx={{ mb: 3 }}
              >
                {editing ? (
                  <>
                    <TextField
                      fullWidth
                      size="small"
                      label="Rubrik"
                      value={chapter.header}
                      onChange={(e) =>
                        change(
                          updateChapter(doc.chapters, path, {
                            header: e.target.value,
                          })
                        )
                      }
                      sx={{ mb: 0.5 }}
                    />
                    <Box sx={{ mb: 1 }}>
                      <Button
                        size="small"
                        onClick={() =>
                          restructure(
                            updateChapter(doc.chapters, path, {
                              chapters: [
                                ...(chapter.chapters ?? []),
                                newChapter(ref.name),
                              ],
                            })
                          )
                        }
                      >
                        + Underkapitel
                      </Button>
                      <Button size="small" onClick={() => move(-1)}>
                        Flytta upp
                      </Button>
                      <Button size="small" onClick={() => move(1)}>
                        Flytta ned
                      </Button>
                      <Button
                        size="small"
                        color="error"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Ta bort "${chapter.header}" med underkapitel?`
                            )
                          ) {
                            restructure(removeChapter(doc.chapters, path));
                          }
                        }}
                      >
                        Ta bort
                      </Button>
                    </Box>
                  </>
                ) : (
                  <Typography
                    variant={path.length === 1 ? "h5" : "h6"}
                    component={`h${Math.min(path.length + 1, 6)}` as "h2"}
                    gutterBottom
                  >
                    {chapter.header}
                  </Typography>
                )}
                <ChapterText
                  html={chapter.html}
                  editing={editing}
                  mediaBase={base}
                  onFocus={setFocused}
                  onChange={(html) =>
                    change(updateChapter(doc.chapters, path, { html }))
                  }
                />
              </Box>
            );
          })}
        {editing && doc && ref.name && (
          <Button
            variant="outlined"
            onClick={() => restructure([...doc.chapters, newChapter(ref.name)])}
          >
            + Kapitel
          </Button>
        )}
      </Box>
    </Box>
  );
}
