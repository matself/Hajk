import type OlMap from "ol/Map";

export interface HajkApp {
  config: { activeMap: string; appConfig: { mapserviceBase: string } };
  globalObserver: {
    publish: (event: string, payload?: unknown) => void;
  };
  anchorModel: {
    getVisibleLayers: () => string;
    getPartlyToggledGroupLayers: () => Record<string, string>;
  };
  setLayerVisibilityFromParams: (layers: string, groupLayers: string) => void;
}

/** A map link to what the map shows now. */
export function currentLink(app: HajkApp, map: OlMap) {
  const [x, y] = map.getView().getCenter() ?? [0, 0];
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

/** Counts the links shown, to tell whether a newer one has taken over. */
let latest = 0;

/** Applies the view and layers of a map link. */
export function showLink(app: HajkApp, map: OlMap, link: string) {
  const params = new URLSearchParams(link.slice(link.indexOf("#") + 1));
  const mine = ++latest;
  const showLayers = () => {
    if (mine !== latest) return;
    const layers = params.get("l");
    if (layers !== null) {
      app.setLayerVisibilityFromParams(layers, params.get("gl") ?? "{}");
    }
  };
  if (!params.has("x") || !params.has("y")) return showLayers();

  const view = map.getView();
  view.cancelAnimations();
  // Layers go last. A layer change makes Hajk write the current view to the
  // address bar, and with `enableAppStateInHash` it then moves the map there.
  // Done during the animation, that stops the map halfway.
  view.animate(
    {
      center: [Number(params.get("x")), Number(params.get("y"))],
      zoom: Number(params.get("z") ?? view.getZoom()),
      duration: 800,
    },
    showLayers
  );
}
