// Haptics: short vibrations that go with the game's sounds, on phones and
// tablets that allow it (the Vibration API — Android browsers. iPhones and
// iPads don't let web pages vibrate, and desktops have nothing to vibrate).
//
// Every sound effect goes through sfx(), which calls haptic() with the same
// name and options, so a pattern here is all a sound needs to be felt. What
// happens to you is felt; most of what happens to the opponent isn't (a hit
// you land is a light tap, a hit you take is a thump that grows with the
// damage). Patterns are milliseconds: [vibrate, pause, vibrate, …].
//
// Only one pattern plays at a time, so a stronger one already playing isn't
// cut short by a weaker one, and rapid repeats (five cards dealt) are thinned
// out. Turned off in Settings → Vibration; independent of the sound volume.

const vibrateFn = () => (typeof navigator !== "undefined" && typeof navigator.vibrate === "function" ? navigator.vibrate.bind(navigator) : null);

/** Whether this device can vibrate for a web page. */
export const hapticsSupported = () => Boolean(vibrateFn()) && (typeof window === "undefined" || window.matchMedia?.("(pointer: coarse)")?.matches !== false);

let enabled = true;

/** Turns haptics on or off (Settings). */
export function configureHaptics({ haptics = true } = {}) {
  enabled = haptics !== false;
  if (!enabled) vibrateFn()?.(0); // stop anything playing
}

const REVEAL = { Common: [10], Uncommon: [16], Rare: [20, 40, 20], Epic: [30, 40, 30, 40, 30], Legendary: [40, 40, 40, 40, 40, 40, 120] };

// name -> pattern, or (options) -> pattern | null (null: nothing to feel).
const PATTERNS = {
  // the interface
  click: [8],
  tick: [5],
  choice: [14],
  deny: [25, 40, 25],
  countdown: ({ last }) => (last ? [24] : [6]),
  // cards in hand
  deal: [5],
  pickup: [8],
  drop: [14],
  swap: [8, 40, 8],
  play: ({ foe }) => (foe ? null : [18]),
  // damage and protection: yours is felt, theirs lightly or not at all
  hit: ({ amount = 8, foe }) => {
    if (foe) return [Math.min(30, 12 + amount)]; // you landed it
    const thump = Math.min(90, 20 + amount * 3);
    return amount >= 15 ? [thump, 40, Math.round(thump * 0.6)] : [thump];
  },
  shield: ({ foe }) => (foe ? null : [10, 30, 10]),
  shieldBreak: ({ foe }) => (foe ? [15] : [40, 30, 20]),
  heal: ({ foe }) => (foe ? null : [12, 60, 12, 60, 12]),
  combo: [20, 30, 20],
  // Ascension
  ascendReady: [15, 50, 15, 50, 30],
  ascend: [40, 40, 80],
  // the table
  clash: [60, 50, 60],
  turn: [12, 80, 12],
  heartbeat: [30, 140, 22],
  summon: ({ foe }) => (foe ? [10] : [25]),
  unitStrike: [15],
  unitHit: [10],
  unitDie: [30, 30, 15],
  equip: [20],
  relic: [15],
  relicFire: [12],
  field: [35],
  trapSet: [6, 30, 6],
  trapSpring: [50, 30, 50],
  // results and rewards
  victory: [40, 60, 40, 60, 120],
  defeat: [150],
  draw: [40, 80, 40],
  chest: [20, 40, 20, 40, 60],
  boon: [25],
  levelUp: [30, 50, 30, 50, 30, 50, 100],
  shards: [8],
  packOpen: [20, 40, 60],
  reveal: ({ rarity = "Common" }) => REVEAL[rarity] ?? REVEAL.Common,
};

const length = (pattern) => pattern.reduce((a, b) => a + b, 0);
// How much a pattern counts when deciding whether it may cut in: the vibrating parts, weighted up for long single pulses.
const weight = (pattern) => pattern.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0);

let busyUntil = 0; // when the pattern playing now ends (ms, performance clock)
let busyWeight = 0;
const lastAt = new Map(); // name -> when it last played

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** The pattern for a sound, or null. */
export function patternFor(name, options = {}) {
  const p = PATTERNS[name];
  const pattern = typeof p === "function" ? p(options) : p;
  return Array.isArray(pattern) && pattern.length ? pattern : null;
}

function fire(name, pattern) {
  const vibrate = vibrateFn();
  if (!vibrate || !enabled) return;
  const t = now();
  // Rapid repeats of the same thing (cards dealt one after another) are felt once.
  if (t - (lastAt.get(name) ?? -Infinity) < 70) return;
  // A stronger pattern still playing isn't cut short by a weaker one.
  if (t < busyUntil && weight(pattern) < busyWeight) return;
  lastAt.set(name, t);
  busyUntil = t + length(pattern);
  busyWeight = weight(pattern);
  try {
    vibrate(pattern);
  } catch {
    // some browsers throw before the first tap; nothing to do
  }
}

/** Feels a sound (by its sfx name and options). `delay` (seconds) matches the sound's own delay. */
export function haptic(name, { delay = 0, ...options } = {}) {
  if (!enabled || !vibrateFn()) return;
  const pattern = patternFor(name, options);
  if (!pattern) return;
  if (delay > 0) setTimeout(() => fire(name, pattern), delay * 1000);
  else fire(name, pattern);
}
