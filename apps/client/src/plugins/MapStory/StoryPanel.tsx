import { useCallback, useRef, useState } from "react";
import type OlMap from "ol/Map";
import type { Editor } from "@tiptap/react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import FormControlLabel from "@mui/material/FormControlLabel";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { setApiBase } from "./api";
import ChapterSection from "./ChapterSection";
import LargeImage, { type Enlarged } from "./LargeImage";
import Login from "./Login";
import { move, newChapter, parseView, viewAt, viewsIn } from "./story";
import StoryPicker from "./StoryPicker";
import { storyStyles } from "./storyStyles";
import Toolbar from "./Toolbar";
import { useStory } from "./useStory";
import {
  currentView,
  layerName,
  missingInMap,
  showView,
  type HajkApp,
  type View,
} from "./view";

interface Props {
  app: HajkApp;
  map: OlMap;
  initial: string;
}

export default function StoryPanel({ app, map, initial }: Props) {
  setApiBase(app.config.appConfig.mapserviceBase);
  const mapName = app.config.activeMap;
  const s = useStory(initial);
  const { story, editing } = s;
  // Readers never see a story written for another map.
  const foreign = !!story && story.map !== mapName;
  const chapters = story && !foreign ? story.chapters : [];
  const [follow, setFollow] = useState(true);
  const [focused, setFocused] = useState<Editor | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const shown = useRef("");
  const [large, setLarge] = useState<Enlarged | null>(null);

  const show = useCallback(
    (view: View) => showView(app, map, view),
    [app, map]
  );
  const here = () => currentView(app, map);

  // Shows the view of the chapter that is being read.
  const followText = () => {
    const box = scroller.current;
    if (!box || editing) return;
    const line = box.getBoundingClientRect().top + box.clientHeight * 0.3;
    let current = -1;
    box.querySelectorAll("[data-chapter]").forEach((section, i) => {
      if (section.getBoundingClientRect().top <= line) current = i;
    });
    const view = viewAt(chapters, current);
    const key = JSON.stringify(view);
    if (view && key !== shown.current) {
      shown.current = key;
      show(view);
    }
  };

  // Publishing is refused while a view asks for layers the map lacks.
  const publish = () => {
    const missing = chapters.flatMap((chapter) =>
      viewsIn(chapter).flatMap((view) =>
        missingInMap(map, view).map((id) => `${chapter.title}: ${id}`)
      )
    );
    if (missing.length === 0) return s.publish();
    s.setMessage({
      ok: false,
      text: `Kan inte publicera. Lager som saknas i kartan: ${[...new Set(missing)].join("; ")}`,
    });
  };

  const restructure = (next: typeof chapters) => {
    s.change(next);
    setFocused(null);
    s.remount();
  };

  const onClick = (event: React.SyntheticEvent) => {
    const target = event.target as HTMLElement;
    const image = target.closest<HTMLElement>("[data-enlarge]");
    if (image) {
      const { enlarge = "", caption = "", source = "" } = image.dataset;
      return setLarge({ file: enlarge, caption, source });
    }
    const link = target.closest("a");
    if (!link) return;
    event.preventDefault();
    const view = parseView(link.dataset.view);
    if (view) show(view);
    else if (!editing && link.href) {
      window.open(link.href, "_blank", "noopener");
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {s.login && <Login onDone={s.loggedIn} />}
      <LargeImage image={large} onClose={() => setLarge(null)} />
      <Stack spacing={1} sx={{ p: 1, borderBottom: 1, borderColor: "divider" }}>
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: "wrap", alignItems: "center" }}
        >
          {editing ? (
            <>
              <Button
                variant="contained"
                onClick={publish}
                disabled={!s.hasDraft || foreign}
              >
                Publicera
              </Button>
              <Button
                variant="outlined"
                onClick={s.keepDraft}
                disabled={!s.dirty}
              >
                Spara utkast
              </Button>
              <Button color="error" onClick={s.discard} disabled={!s.hasDraft}>
                Släng utkast
              </Button>
              <Button onClick={s.preview}>Förhandsgranska</Button>
            </>
          ) : (
            <>
              <FormControlLabel
                sx={{ ml: "auto" }}
                label="Kartan följer texten"
                control={
                  <Switch
                    size="small"
                    checked={follow}
                    onChange={(e) => {
                      setFollow(e.target.checked);
                      // The map may have been moved by hand in the meantime.
                      shown.current = "";
                    }}
                  />
                }
              />
              <Tooltip title="Redigera">
                <IconButton size="small" aria-label="Redigera" onClick={s.edit}>
                  <EditOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </>
          )}
        </Stack>
        {editing && (
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexWrap: "wrap" }}
          >
            <StoryPicker
              value={s.name}
              map={mapName}
              onChange={s.open}
              onError={s.onError}
            />
          </Stack>
        )}
        {editing && focused && !focused.isDestroyed && (
          <Toolbar
            editor={focused}
            currentView={here}
            story={s.name}
            onError={s.onError}
          />
        )}
        {s.hasDraft && !editing && (
          <Alert severity="info">
            Du ser ditt utkast. Läsarna ser det publicerade.
          </Alert>
        )}
        {s.message && (
          <Alert severity={s.message.ok ? "success" : "error"}>
            {s.message.text}
          </Alert>
        )}
      </Stack>

      <Box
        ref={scroller}
        onScroll={follow ? followText : undefined}
        onClickCapture={onClick}
        onKeyDown={(e) => {
          const target = e.target as HTMLElement;
          if (e.key === "Enter" && target.matches("a[data-view]")) onClick(e);
        }}
        sx={storyStyles(follow && !editing)}
      >
        {!s.name && (
          <Typography>
            Ingen berättelse är vald för den här kartan. Välj Redigera för att
            öppna eller skapa en.
          </Typography>
        )}
        {foreign && (
          <Alert severity="warning">
            Berättelsen hör till en annan karta ({story.map}).
          </Alert>
        )}
        {chapters.map((chapter, i) => (
          <ChapterSection
            key={`${s.version}-${editing}-${chapter.id}`}
            chapter={chapter}
            editing={editing}
            layerName={(id) => layerName(map, id)}
            currentView={here}
            onShow={show}
            onFocus={setFocused}
            onChange={(patch) =>
              s.change(
                chapters.map((c) =>
                  c.id === chapter.id ? { ...c, ...patch } : c
                )
              )
            }
            onMove={(step) => restructure(move(chapters, i, step))}
            onRemove={() => {
              if (window.confirm(`Ta bort kapitlet "${chapter.title}"?`)) {
                restructure(chapters.filter((c) => c.id !== chapter.id));
              }
            }}
          />
        ))}
        {editing && story && !foreign && (
          <Button
            variant="outlined"
            onClick={() => restructure([...chapters, newChapter()])}
          >
            + Kapitel
          </Button>
        )}
      </Box>
    </Box>
  );
}
