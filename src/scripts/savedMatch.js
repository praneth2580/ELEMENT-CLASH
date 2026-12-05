// A duel in progress survives a page refresh (or a closed tab): the engine's
// snapshot and the match recording are kept in localStorage while the duel
// runs, and the battle screen picks them up again when it reopens.
//
// One duel is kept at a time, tagged with a key naming it (mode, deck,
// opponent, Rift depth or story beat). A saved duel is only resumed by the
// same duel; anything else throws it away. A finished duel is never kept —
// its result has already been recorded, and resuming it would record it twice.

const STORAGE_KEY = "elementide.savedMatch.v1";

function storage() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null; // private mode / blocked storage: duels just aren't kept
  }
}

function read() {
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** The saved duel for `key` ({ engine, recording }), or null. A saved duel for any other key is discarded. */
export function loadSavedMatch(key) {
  const saved = read();
  if (!saved) return null;
  if (saved.key !== key) {
    clearSavedMatch();
    return null;
  }
  return saved;
}

/** Saves one part ("engine" or "recording") of the duel `key`. */
export function saveMatchPart(key, part, data) {
  const s = storage();
  if (!s || !key) return;
  const saved = read();
  const next = saved?.key === key ? { ...saved, [part]: data, savedAt: Date.now() } : { key, [part]: data, savedAt: Date.now() };
  try {
    s.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked: the duel just isn't kept
  }
}

/** Forgets the saved duel (`key`: only if it's that one). */
export function clearSavedMatch(key) {
  const s = storage();
  if (!s) return;
  if (key && read()?.key !== key) return;
  try {
    s.removeItem(STORAGE_KEY);
  } catch {
    // nothing to do
  }
}
