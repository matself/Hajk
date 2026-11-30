// FORK (hash-only URLs): this file does not exist in hajkmap/Hajk.
//
// Hajk keeps its URL parameters after "#". Links that carry them after "?" are
// still accepted, and rewritten when the app starts. Upstream instead keeps
// whatever "?" part the map was opened with, which gives addresses such as
// ?m=a#m=b where the hash silently wins.
//
// Every place changed for this is marked "FORK (hash-only URLs)", so that the
// changes can be found again when merging from upstream.

// Parameters that Hajk reads. Anything else in the address is not ours to move.
export const HAJK_URL_PARAMS = [
  "m",
  "x",
  "y",
  "z",
  "l",
  "gl",
  "f",
  "p",
  "q",
  "s",
  "q_pc",
  "clean",
  "enableAppStateInHash",
];

// Parameters that describe how the map was opened rather than its current state.
// The live hash updates carry them over, so they survive a page reload.
export const STICKY_URL_PARAMS = ["clean", "s", "enableAppStateInHash"];

export const getHashParams = (hash = window.location.hash) =>
  new URLSearchParams(hash.replaceAll("#", ""));

export const hasHajkParams = (params) =>
  HAJK_URL_PARAMS.some((key) => params.has(key));

// Moves Hajk's parameters from "?" to "#" without reloading the page. A value
// that already exists in the hash wins, same as in getMergedSearchAndHashParams.
export const moveSearchParamsToHash = () => {
  const searchParams = new URLSearchParams(window.location.search);
  if (!hasHajkParams(searchParams)) return;

  const hashParams = getHashParams();
  HAJK_URL_PARAMS.filter((key) => searchParams.has(key)).forEach((key) => {
    if (!hashParams.has(key)) {
      hashParams.set(key, searchParams.getAll(key).at(-1));
    }
    searchParams.delete(key);
  });

  const rest = searchParams.toString();
  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}${rest && `?${rest}`}#${hashParams}`
  );
};
