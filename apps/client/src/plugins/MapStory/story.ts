import type { View } from "./view";

export interface Chapter {
  id: string;
  title: string;
  /** Without a view the map keeps that of the chapter before. */
  view: View | null;
  html: string;
}

export interface Story {
  map: string;
  chapters: Chapter[];
}

export const newChapter = (): Chapter => ({
  id: Math.random().toString(36).slice(2, 10),
  title: "",
  view: null,
  html: "",
});

/** The view in force at a chapter. */
export const viewAt = (chapters: Chapter[], index: number) => {
  for (let i = index; i >= 0; i--) {
    const view = chapters[i]?.view;
    if (view) return view;
  }
};

export const parseView = (json: string | null | undefined) => {
  try {
    return JSON.parse(json ?? "") as View;
  } catch {
    return undefined;
  }
};

/** Every view a chapter can show: its own and those of links in the text. */
export const viewsIn = (chapter: Chapter): View[] => {
  const html = new DOMParser().parseFromString(chapter.html, "text/html");
  return [
    chapter.view,
    ...[...html.querySelectorAll("a[data-view]")].map((a) =>
      parseView(a.getAttribute("data-view"))
    ),
  ].filter((view): view is View => !!view);
};

export const move = (chapters: Chapter[], index: number, step: number) => {
  const target = index + step;
  if (target < 0 || target >= chapters.length) return chapters;
  const copy = [...chapters];
  [copy[index], copy[target]] = [copy[target], copy[index]];
  return copy;
};

/** A short fingerprint, to notice that the published story has changed. */
export const fingerprint = (story: Story) => {
  let hash = 5381;
  for (const c of JSON.stringify(story)) {
    hash = ((hash << 5) + hash + c.charCodeAt(0)) | 0;
  }
  return String(hash);
};
