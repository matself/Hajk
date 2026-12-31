import type OlMap from "ol/Map";
import { layer, type HajkApp, type View } from "./view";

/** Time to fade in, and again to fade out. */
const FADE = 350;
/** How long to wait for the new layers' images before showing them anyway. */
const MAX_WAIT = 2000;

const baseId = (id: string) => id.replace(/_l$/, "");

/**
 * Switches to the layers of a view without a flash: new layers are loaded
 * unseen and faded in over the old ones, which are then faded out.
 * Returns a function that stops the switch and puts the opacities back.
 */
export function switchLayers(app: HajkApp, map: OlMap, view: View) {
  const apply = (layers: string[], groups: Record<string, string>) =>
    app.setLayerVisibilityFromParams(layers.join(","), JSON.stringify(groups));
  const finish = () => apply(view.layers, view.groups ?? {});

  const current = app.anchorModel.getVisibleLayers().split(",").filter(Boolean);
  const has = (ids: string[], id: string) =>
    ids.some((other) => baseId(other) === baseId(id));
  const added = view.layers.filter((id) => !has(current, id));
  const removed = current.filter((id) => !has(view.layers, id));

  const faded = (ids: string[]) =>
    ids.flatMap((id) => {
      const found = layer(map, baseId(id));
      return found ? [{ layer: found, opacity: found.getOpacity() }] : [];
    });
  const incoming = faded(added);
  const outgoing = faded(removed);
  if (incoming.length === 0 && outgoing.length === 0) {
    finish();
    return () => {};
  }

  let frame = 0;
  let timer = 0;
  let stopped = false;
  const restore = () =>
    [...incoming, ...outgoing].forEach((f) => f.layer.setOpacity(f.opacity));

  const fade = (step: (part: number) => void, done: () => void) => {
    const start = performance.now();
    const tick = () => {
      const part = Math.min(1, (performance.now() - start) / FADE);
      step(part);
      if (part < 1) frame = requestAnimationFrame(tick);
      else done();
    };
    frame = requestAnimationFrame(tick);
  };

  const begin = () => {
    map.un("rendercomplete", begin);
    clearTimeout(timer);
    fade(
      (part) =>
        incoming.forEach((f) =>
          f.layer.setOpacity(f.opacity * Math.max(part, 0.001))
        ),
      () =>
        fade(
          (part) =>
            outgoing.forEach((f) => f.layer.setOpacity(f.opacity * (1 - part))),
          () => {
            finish();
            restore();
          }
        )
    );
  };

  // Not quite zero, so that the images are fetched.
  incoming.forEach((f) => f.layer.setOpacity(0.001));
  // Both the old and the new layers are on while fading.
  const groups = app.anchorModel.getPartlyToggledGroupLayers();
  const newGroups = Object.entries(view.groups ?? {}).filter(([id]) =>
    has(added, id)
  );
  apply([...current, ...added], {
    ...groups,
    ...Object.fromEntries(newGroups),
  });
  map.once("rendercomplete", begin);
  timer = window.setTimeout(begin, MAX_WAIT);
  map.render();

  return () => {
    if (stopped) return;
    stopped = true;
    map.un("rendercomplete", begin);
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    restore();
  };
}
