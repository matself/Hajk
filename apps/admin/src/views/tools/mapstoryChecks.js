// The checks that tie a MapStory document to its map.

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

// The layer ids a map link turns on. "_l" marks labels, and ids below zero are
// the built-in backgrounds, which every map has.
function layerIdsInLink(link) {
  const params = new URLSearchParams(link.slice(link.indexOf("#") + 1));
  const ids = (params.get("l") || "").split(",");
  try {
    ids.push(...Object.keys(JSON.parse(params.get("gl") || "{}")));
  } catch (error) {
    // A broken "gl" turns nothing on in the map either.
  }
  return ids
    .map((id) => id.replace(/_l$/, ""))
    .filter((id) => id && !id.startsWith("-"));
}

// One entry per chapter and missing layer.
export function missingLayers(chapters, inMap) {
  const missing = new Map();
  const walk = (chapter) => {
    const html = new DOMParser().parseFromString(
      chapter.html || "",
      "text/html"
    );
    html.querySelectorAll("a[data-maplink]").forEach((a) => {
      layerIdsInLink(a.getAttribute("data-maplink"))
        .filter((id) => !inMap.has(id))
        .forEach((id) =>
          missing.set(`${chapter.headerIdentifier}|${id}`, {
            chapter: chapter.header,
            id,
          })
        );
    });
    (chapter.chapters || []).forEach(walk);
  };
  (chapters || []).forEach(walk);
  return [...missing.values()];
}
