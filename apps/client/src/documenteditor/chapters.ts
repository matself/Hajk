export interface Chapter {
  header: string;
  headerIdentifier: string;
  html: string;
  chapters?: Chapter[];
  [key: string]: unknown;
}

export interface HajkDocument {
  chapters: Chapter[];
  [key: string]: unknown;
}

/** A chapter is addressed by its index at each level of the tree. */
export type Path = number[];

export const getChapter = (chapters: Chapter[], path: Path) =>
  path.reduce<Chapter | undefined>(
    (chapter, index, level) =>
      level === 0 ? chapters[index] : chapter?.chapters?.[index],
    undefined
  );

/** Returns a new tree where the list holding `path` is replaced by `change`. */
function changeSiblings(
  chapters: Chapter[],
  [index, ...rest]: Path,
  change: (siblings: Chapter[], index: number) => Chapter[]
): Chapter[] {
  if (rest.length === 0) return change(chapters, index);
  return chapters.map((chapter, i) =>
    i === index
      ? {
          ...chapter,
          chapters: changeSiblings(chapter.chapters ?? [], rest, change),
        }
      : chapter
  );
}

export const updateChapter = (
  chapters: Chapter[],
  path: Path,
  patch: Partial<Chapter>
) =>
  changeSiblings(chapters, path, (list, index) =>
    list.map((c, i) => (i === index ? { ...c, ...patch } : c))
  );

export const removeChapter = (chapters: Chapter[], path: Path) =>
  changeSiblings(chapters, path, (list, index) =>
    list.filter((_, i) => i !== index)
  );

export const moveChapter = (chapters: Chapter[], path: Path, step: number) =>
  changeSiblings(chapters, path, (list, index) => {
    const target = index + step;
    if (target < 0 || target >= list.length) return list;
    const copy = [...list];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    return copy;
  });

export const newChapter = (documentName: string): Chapter => ({
  header: "Ny rubrik",
  headerIdentifier: `${documentName}:${crypto.randomUUID().slice(0, 8)}`,
  html: "",
  keywords: [],
  geoObjects: [],
  chapters: [],
});
