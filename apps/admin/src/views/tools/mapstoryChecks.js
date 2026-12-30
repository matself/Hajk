// The layer check of a MapStory story against its map.

export const mapName = (file) => String(file || "").replace(/\.json$/, "");

// Ids of the layers in the map's layer menu, i.e. the layerswitcher options.
export function layerIdsInMap(toolConfig) {
  const options =
    toolConfig.find((tool) => tool.type === "layerswitcher")?.options || {};
  const ids = new Set();
  const walk = (group) => {
    (group.layers || []).forEach((layer) => ids.add(String(layer.id)));
    (group.groups || []).forEach(walk);
  };
  (options.baselayers || []).forEach((layer) => ids.add(String(layer.id)));
  (options.groups || []).forEach(walk);
  return ids;
}

// A chapter's own view and those of links in its text.
function viewsIn(chapter) {
  const html = new DOMParser().parseFromString(chapter.html || "", "text/html");
  const linked = [...html.querySelectorAll("a[data-view]")].map((a) => {
    try {
      return JSON.parse(a.getAttribute("data-view"));
    } catch (error) {
      return null;
    }
  });
  return [chapter.view, ...linked].filter(Boolean);
}

// One entry per chapter and missing layer. "_l" marks labels, and ids below
// zero are the built-in backgrounds, which every map has.
export function missingLayers(chapters, inMap) {
  const missing = new Map();
  (chapters || []).forEach((chapter) =>
    viewsIn(chapter).forEach((view) =>
      [...(view.layers || []), ...Object.keys(view.groups || {})]
        .map((id) => id.replace(/_l$/, ""))
        .filter((id) => !id.startsWith("-") && !inMap.has(id))
        .forEach((id) =>
          missing.set(`${chapter.id}|${id}`, { chapter: chapter.title, id })
        )
    )
  );
  return [...missing.values()];
}
