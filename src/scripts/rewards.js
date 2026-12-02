// The endless reward track. Every duel earns Essence; Essence fills a track
// of chests that never ends. Each chest costs a little more than the last and
// holds a little more: shards every time, card packs every third chest, a new
// title every fifth, and a jackpot every tenth. Chest tiers climb forever
// (Bronze → … → Diamond → Mythic I, II, III …).
//
// All functions are pure (profile in → profile out).

export const emptyTrack = () => ({ essence: 0, chestsClaimed: 0, titles: [], activeTitle: null });

/** Essence needed for chest n alone (n = 1, 2, 3 …). */
export const chestCost = (n) => 100 + 25 * (n - 1);

/** Total Essence needed to earn chests 1…n. */
export const essenceForChests = (n) => 100 * n + (25 * n * (n - 1)) / 2;

/** How many chests `essence` has earned in total. */
export function chestsEarned(essence) {
  // Solve 12.5n² + 87.5n − essence ≤ 0, then correct for rounding.
  let n = Math.max(0, Math.floor((-87.5 + Math.sqrt(87.5 * 87.5 + 50 * Math.max(0, essence))) / 25));
  while (essenceForChests(n + 1) <= essence) n += 1;
  while (n > 0 && essenceForChests(n) > essence) n -= 1;
  return n;
}

const ROMAN = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];
export function roman(n) {
  let out = "";
  for (const [v, s] of ROMAN) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
}

const TIERS = [
  { from: 1, name: "Bronze", color: "#c08a52" },
  { from: 10, name: "Silver", color: "#c9d1d9" },
  { from: 25, name: "Gold", color: "#e2c46c" },
  { from: 50, name: "Platinum", color: "#8fd3c7" },
  { from: 100, name: "Diamond", color: "#7fc8ff" },
];
/** The tier of chest n: Bronze … Diamond, then Mythic I, II, III … every 100 chests. */
export function chestTier(n) {
  if (n >= 200) return { name: `Mythic ${roman(Math.floor((n - 200) / 100) + 1)}`, color: "#ff6b9a", mythic: true };
  return [...TIERS].reverse().find((t) => n >= t.from);
}

// ---- titles: an endless supply, generated in order ----------------------------

const TITLE_WORDS = ["Ember", "Tide", "Stone", "Gale", "Rift", "Ash", "Storm", "Thorn", "Frost", "Dusk", "Iron", "Star"];
const TITLE_NOUNS = ["Walker", "Warden", "Breaker", "Sworn", "Caller", "Seeker", "Bane", "Heart", "Born", "Lord"];

/** The k-th title (1-based): "Ember-Walker", "Tide-Walker", … then "Ember-Walker II", … forever. */
export function titleFor(k) {
  const i = k - 1;
  const word = TITLE_WORDS[i % TITLE_WORDS.length];
  const noun = TITLE_NOUNS[Math.floor(i / TITLE_WORDS.length) % TITLE_NOUNS.length];
  const cycle = Math.floor(i / (TITLE_WORDS.length * TITLE_NOUNS.length));
  return `${word}-${noun}${cycle ? ` ${roman(cycle + 1)}` : ""}`;
}

/** What chest n holds: { shards, packs, title, jackpot }. */
export function chestContents(n) {
  const jackpot = n % 10 === 0;
  return {
    shards: (50 + 12 * n) * (jackpot ? 3 : 1),
    packs: n % 3 === 0 ? 1 + Math.floor(n / 30) : 0,
    title: n % 5 === 0 ? titleFor(n / 5) : null,
    jackpot,
  };
}

// ---- profile actions -------------------------------------------------------------

/** Adds Essence to the profile's track. */
export function addEssence(profile, amount) {
  const track = profile.track ?? emptyTrack();
  return { ...profile, track: { ...track, essence: track.essence + Math.max(0, Math.round(amount)) } };
}

/** { earned, claimed, ready, next: { n, cost, progress (0–1), into } } for the track UI. */
export function trackStatus(profile) {
  const track = profile.track ?? emptyTrack();
  const earned = chestsEarned(track.essence);
  const n = earned + 1;
  const into = track.essence - essenceForChests(earned);
  return { essence: track.essence, earned, claimed: track.chestsClaimed, ready: earned - track.chestsClaimed, next: { n, cost: chestCost(n), into, progress: into / chestCost(n) } };
}

/** Opens the next earned chest. Returns { profile, chest: { n, tier, ...contents } | null }. */
export function claimChest(profile) {
  const track = profile.track ?? emptyTrack();
  if (chestsEarned(track.essence) <= track.chestsClaimed) return { profile, chest: null };
  const n = track.chestsClaimed + 1;
  const contents = chestContents(n);
  const titles = contents.title && !track.titles.includes(contents.title) ? [...track.titles, contents.title] : track.titles;
  return {
    profile: {
      ...profile,
      shards: profile.shards + contents.shards,
      freePacks: profile.freePacks + contents.packs,
      track: { ...track, chestsClaimed: n, titles },
    },
    chest: { n, tier: chestTier(n), ...contents },
  };
}

/** Wears one of the earned titles (or none). */
export function setTitle(profile, title) {
  const track = profile.track ?? emptyTrack();
  if (title !== null && !track.titles.includes(title)) return profile;
  return { ...profile, track: { ...track, activeTitle: title } };
}

/**
 * Essence for a journey duel against `opponent`: more for tougher foes and
 * for modifiers, a little for losses; nothing for forfeits.
 */
export function essenceForMatch(result, opponent, { forfeit = false } = {}) {
  if (forfeit) return 0;
  const level = opponent.unlockLevel ?? 1;
  const weight = (opponent.modifiers ?? []).reduce((s, m) => s + m.stacks, 0);
  const win = 10 + Math.floor(level * 1.2) + weight * 3 + (opponent.boss ? 15 : 0);
  return { win, draw: Math.round(win / 2), loss: 3 + Math.floor(level / 4) }[result] ?? 0;
}

/** Sanitises saved track data. */
export function sanitizeTrack(raw) {
  const fresh = emptyTrack();
  if (!raw || typeof raw !== "object") return fresh;
  const count = (n) => (Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0);
  const essence = count(raw.essence);
  const titles = Array.isArray(raw.titles) ? [...new Set(raw.titles.filter((t) => typeof t === "string" && t.length <= 40))] : [];
  return {
    essence,
    chestsClaimed: Math.min(count(raw.chestsClaimed), chestsEarned(essence)),
    titles,
    activeTitle: titles.includes(raw.activeTitle) ? raw.activeTitle : null,
  };
}
