import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiError,
  deleteDraft,
  loadDraft,
  loadStory,
  saveDraft,
  saveStory,
} from "./api";
import { UnsupportedImage } from "./resizeImage";
import { fingerprint, type Chapter, type Story } from "./story";

const describe = (error: unknown) => {
  if (error instanceof UnsupportedImage)
    return "Formatet stöds inte. Använd JPEG, PNG eller WebP.";
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 403) return "Du har inte behörighet att redigera.";
  if (status === 404) return "Berättelsen hittades inte.";
  if (status === 413)
    return "Berättelsen är större än serverns gräns (REQUEST_LIMIT).";
  return `Åtgärden misslyckades${status ? ` (HTTP ${status})` : ""}.`;
};

export type Message = { ok: boolean; text: string };

/** The published story, the writer's copy of it and what can be done. */
export function useStory(initial: string) {
  const [name, setName] = useState(initial);
  const [published, setPublished] = useState<Story | null>(null);
  // The writer's copy. Null while only reading.
  const [work, setWork] = useState<Story | null>(null);
  const [draftBase, setDraftBase] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [login, setLogin] = useState(false);
  const [dirty, setDirty] = useState(false);
  // Bumped when chapters are to be mounted anew.
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState<Message>();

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

  /** Switches on editing of `source`, or of the writer's draft of it. */
  const enterEdit = useCallback(
    async (story: string, source: Story | null) => {
      try {
        // Asking for a draft is also how admin access is checked.
        const draft = await loadDraft(story || "_access");
        setWork((current) => current ?? draft?.story ?? source);
        setDraftBase((current) => current ?? draft?.base ?? null);
        setVersion((v) => v + 1);
        setEditing(true);
        setMessage(undefined);
      } catch (error) {
        onError(error);
      }
    },
    [onError]
  );

  // A story chosen while editing opens straight into edit mode.
  const wantEditing = useRef(false);
  useEffect(() => {
    if (!name) return;
    loadStory(name).then((story) => {
      setPublished(story);
      setVersion((v) => v + 1);
      if (wantEditing.current) {
        wantEditing.current = false;
        enterEdit(name, story);
      }
    }, onError);
  }, [name, onError, enterEdit]);

  const stopEditing = () => {
    setWork(null);
    setDraftBase(null);
    setEditing(false);
    setDirty(false);
    setVersion((v) => v + 1);
  };

  const open = (next: string) => {
    if (dirty && !window.confirm("Släng ändringar som inte är sparade?"))
      return;
    wantEditing.current = true;
    stopEditing();
    setPublished(null);
    setMessage(undefined);
    setName(next);
  };

  const change = (chapters: Chapter[]) => {
    setWork((current) => current && { ...current, chapters });
    setDirty(true);
    setMessage(undefined);
  };

  const keepDraft = async () => {
    if (!work || !published) return;
    const base = draftBase ?? fingerprint(published);
    try {
      await saveDraft(name, { base, story: work });
      setDraftBase(base);
      setDirty(false);
      setMessage({ ok: true, text: "Utkastet är sparat." });
    } catch (error) {
      onError(error);
    }
  };

  const publish = async () => {
    if (!work || !published) return;
    try {
      const latest = await loadStory(name);
      const question =
        fingerprint(latest) === (draftBase ?? fingerprint(published))
          ? "Publicera? Ändringarna syns då för alla."
          : "Den publicerade berättelsen har ändrats sedan du började. Skriva över den?";
      if (!window.confirm(question)) return;
      await saveStory(name, work);
      await deleteDraft(name);
      setPublished(work);
      stopEditing();
      setMessage({ ok: true, text: "Publicerat." });
    } catch (error) {
      onError(error);
    }
  };

  const discard = async () => {
    if (!window.confirm("Släng utkastet och gå tillbaka till det publicerade?"))
      return;
    try {
      await deleteDraft(name);
      stopEditing();
    } catch (error) {
      onError(error);
    }
  };

  return {
    name,
    story: work ?? published,
    hasDraft: !!work,
    editing,
    dirty,
    version,
    message,
    login,
    onError,
    open,
    change,
    keepDraft,
    publish,
    discard,
    setMessage,
    edit: () => enterEdit(name, published),
    preview: () => setEditing(false),
    loggedIn: () => {
      setLogin(false);
      enterEdit(name, published);
    },
    remount: () => setVersion((v) => v + 1),
  };
}
