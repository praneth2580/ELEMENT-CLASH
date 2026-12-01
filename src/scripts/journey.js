// The player's journey: XP, levels and what each level unlocks.

import { OPPONENTS } from "./opponents";

export const MAX_LEVEL = 15;
export const SHARDS_PER_LEVEL = 50;
export const FIRST_WIN_XP = 50; // bonus for beating an opponent the first time

/** Total XP needed to reach `level` (level 1 = 0 XP). Each level costs 50 XP more than the last. */
export function xpForLevel(level) {
  const n = Math.max(0, Math.min(level, MAX_LEVEL) - 1);
  return 100 * n + 25 * n * (n - 1);
}

export function levelForXp(xp) {
  let level = 1;
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level += 1;
  return level;
}

/** { level, xpIntoLevel, xpForNext, progress (0–1), maxed } */
export function levelProgress(xp) {
  const level = levelForXp(xp);
  if (level >= MAX_LEVEL) return { level, xpIntoLevel: 0, xpForNext: 0, progress: 1, maxed: true };
  const start = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, xpIntoLevel: xp - start, xpForNext: next - start, progress: (xp - start) / (next - start), maxed: false };
}

// Features gated by level.
export const FEATURES = {
  deckBuilder: { level: 2, name: "Deck Builder", icon: "🃏", description: "Build and edit your own decks." },
  packs: { level: 3, name: "Card Packs", icon: "🎁", description: "Spend shards on packs of random cards." },
  crafting: { level: 5, name: "Crafting", icon: "🔨", description: "Craft exactly the card you want." },
};

export function isUnlocked(feature, level) {
  return level >= FEATURES[feature].level;
}

// Deck slots grow as you level.
const DECK_SLOTS = [
  [1, 2],
  [2, 4],
  [7, 8],
  [11, 12],
];

export function deckSlots(level) {
  return DECK_SLOTS.filter(([lvl]) => level >= lvl).pop()[1];
}

/**
 * Everything on the journey timeline, grouped by level.
 * kinds: "opponent" | "feature" | "reward" | "slots"
 * Rewards: { shards } and/or { packs } are granted when the level is reached.
 */
export const MILESTONES = [
  ...OPPONENTS.map((o) => ({
    level: o.unlockLevel,
    kind: "opponent",
    id: `opponent-${o.id}`,
    opponentId: o.id,
    title: o.name,
    description: o.title,
  })),
  ...Object.entries(FEATURES).map(([id, f]) => ({
    level: f.level,
    kind: "feature",
    id: `feature-${id}`,
    feature: id,
    title: f.name,
    description: f.description,
    icon: f.icon,
  })),
  ...DECK_SLOTS.slice(1).map(([level, slots]) => ({
    level,
    kind: "slots",
    id: `slots-${slots}`,
    title: `${slots} deck slots`,
    description: `Keep up to ${slots} decks.`,
    icon: "🗂️",
  })),
  { level: 3, kind: "reward", id: "reward-3", title: "Free card pack", description: "A pack on the house.", icon: "🎁", packs: 1 },
  { level: 5, kind: "reward", id: "reward-5", title: "Shard cache", description: "+200 shards.", icon: "💎", shards: 200 },
  { level: 7, kind: "reward", id: "reward-7", title: "2 free card packs", description: "Two packs to grow your collection.", icon: "🎁", packs: 2 },
  { level: 9, kind: "reward", id: "reward-9", title: "Treasure chest", description: "+400 shards.", icon: "💰", shards: 400 },
  { level: 11, kind: "reward", id: "reward-11", title: "3 free card packs", description: "Prepare for the Sovereign.", icon: "🎁", packs: 3 },
  { level: 13, kind: "reward", id: "reward-13", title: "Royal hoard", description: "+600 shards.", icon: "👑", shards: 600 },
  { level: 15, kind: "reward", id: "reward-15", title: "Grand Master", description: "+1000 shards and eternal bragging rights.", icon: "🏆", shards: 1000 },
].sort((a, b) => a.level - b.level);

export function milestonesAt(level) {
  return MILESTONES.filter((m) => m.level === level);
}

/** The first milestone above `level`, for "next unlock" teasers. */
export function nextMilestone(level) {
  return MILESTONES.find((m) => m.level > level) ?? null;
}

/** Shards + packs granted for reaching each level from `fromLevel` (exclusive) to `toLevel` (inclusive). */
export function levelUpRewards(fromLevel, toLevel) {
  let shards = 0;
  let packs = 0;
  const milestones = [];
  for (let level = fromLevel + 1; level <= toLevel; level++) {
    shards += SHARDS_PER_LEVEL;
    for (const m of milestonesAt(level)) {
      shards += m.shards ?? 0;
      packs += m.packs ?? 0;
      milestones.push(m);
    }
  }
  return { shards, packs, milestones };
}
