import type OlMap from "ol/Map";
import { switchLayers } from "./switchLayers";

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

/** What the map shows for a chapter or a link in the text. */
export interface View {
  center: [number, number];
  zoom: number;
  layers: string[];
  /** Selected sublayers of group layers that are only partly on. */
  groups?: Record<string, string>;
}

export function currentView(app: HajkApp, map: OlMap): View {
  const [x = 0, y = 0] = map.getView().getCenter() ?? [];
  // Metres need no decimals, degrees do.
  const round = (n: number) => Math.round(n * 1e6) / 1e6;
  const groups = app.anchorModel.getPartlyToggledGroupLayers();
  return {
    center: [round(x), round(y)],
    zoom: Math.round(map.getView().getZoom() ?? 0),
    layers: app.anchorModel.getVisibleLayers().split(",").filter(Boolean),
    ...(Object.keys(groups).length > 0 && { groups }),
  };
}

/** The same flight time as Genvägar uses. */
const DURATION = 1500;

/** Counts the views shown, to tell whether a newer one has taken over. */
let latest = 0;
/** Stops a layer switch that is still fading. */
let stopSwitch = () => {};

export function showView(app: HajkApp, map: OlMap, view: View) {
  const mine = ++latest;
  const olView = map.getView();
  olView.cancelAnimations();
  stopSwitch();
  // Layers go last. A layer change makes Hajk write the current view to the
  // address bar, which during the animation would be a half-way position.
  olView.animate(
    { center: view.center, zoom: view.zoom, duration: DURATION },
    () => {
      if (mine !== latest) return;
      stopSwitch = switchLayers(app, map, view);
    }
  );
}

export const layer = (map: OlMap, id: string) =>
  map
    .getLayers()
    .getArray()
    .find((l) => String(l.get("name")) === id);

export const layerName = (map: OlMap, id: string): string =>
  layer(map, id)?.get("caption") ?? id;

/** The layers of a view that this map does not have. */
export const missingInMap = (map: OlMap, view: View) =>
  [...view.layers, ...Object.keys(view.groups ?? {})]
    // "_l" marks labels, and ids below zero are the built-in backgrounds.
    .map((id) => id.replace(/_l$/, ""))
    .filter((id) => !id.startsWith("-") && !layer(map, id));
