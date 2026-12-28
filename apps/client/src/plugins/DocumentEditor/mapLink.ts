import type OlMap from "ol/Map";

export interface HajkApp {
  config: { activeMap: string; appConfig: { mapserviceBase: string } };
  anchorModel: {
    getVisibleLayers: () => string;
    getPartlyToggledGroupLayers: () => Record<string, string>;
  };
  setLayerVisibilityFromParams: (layers: string, groupLayers: string) => void;
}

/**
 * The widest part of the map, in pixels, that the editor's window doesn't
 * cover. Links are made from, and shown in, the middle of that part.
 */
function visibleMiddle(map: OlMap, panel: HTMLElement | null) {
  const [width, height] = map.getSize() ?? [0, 0];
  const rect = panel?.getBoundingClientRect();
  const left = map.getTargetElement().getBoundingClientRect().left;
  let [from, to] = [0, width];
  if (rect && rect.width > 0) {
    if (rect.left - left < left + width - rect.right) from = rect.right - left;
    else to = rect.left - left;
  }
  if (to - from < 100) [from, to] = [0, width]; // e.g. a phone
  return [(from + to) / 2, height / 2];
}

export function currentLink(
  app: HajkApp,
  map: OlMap,
  panel: HTMLElement | null
) {
  const [x, y] = map.getCoordinateFromPixel(visibleMiddle(map, panel));
  const gl = app.anchorModel.getPartlyToggledGroupLayers();
  const params = new URLSearchParams({
    m: app.config.activeMap,
    x: String(x),
    y: String(y),
    z: String(Math.round(map.getView().getZoom() ?? 0)),
    l: app.anchorModel.getVisibleLayers(),
    ...(Object.keys(gl).length > 0 && { gl: JSON.stringify(gl) }),
    p: "documentviewer",
  });
  return `${window.location.href.split(/[?#]/)[0]}#${params}`;
}

export function showLink(
  app: HajkApp,
  map: OlMap,
  panel: HTMLElement | null,
  link: string
) {
  const params = new URLSearchParams(link.slice(link.indexOf("#") + 1));
  const layers = params.get("l");
  if (layers !== null) {
    app.setLayerVisibilityFromParams(layers, params.get("gl") ?? "{}");
  }
  if (!params.has("x") || !params.has("y")) return;

  const view = map.getView();
  const zoom = Number(params.get("z") ?? view.getZoom());
  const resolution = view.getResolutionForZoom(zoom);
  const offset = visibleMiddle(map, panel)[0] - (map.getSize()?.[0] ?? 0) / 2;
  view.animate({
    center: [
      Number(params.get("x")) - offset * resolution,
      Number(params.get("y")),
    ],
    zoom,
    duration: 800,
  });
}
