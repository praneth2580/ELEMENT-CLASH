// The player's journey: XP, levels and what each level unlocks.
//
// The journey never ends. Levels 1–15 are the story (hand-written rivals up
// to the Elemental Sovereign); after that the road runs through region after
// region of generated encounters, with an elite every 5 levels, a boss every
// 10, and rewards all the way.

import { ACT_LENGTH, STORY_END_LEVEL, encounterRank, regionForLevel } from "./encounters";
import { OPPONENTS, opponentsAtLevel } from "./opponents";

/** The last hand-written level. There is no maximum level. */
export const MAX_LEVEL = STORY_END_LEVEL;
export const STORY_LEVEL = STORY_END_LEVEL;
export const SHARDS_PER_LEVEL = 50;
export const FIRST_WIN_XP = 50; // bonus for beating an opponent the first time

// XP curve: through the story each level costs 50 XP more than the last.
// After it, the climb flattens to +25 XP per level so the road stays walkable.
const STORY_XP = (n) => 100 * n + 25 * n * (n - 1);
const POST_STORY_BASE = 800;
const POST_STORY_STEP = 25;

/** Total XP needed to reach `level` (level 1 = 0 XP). */
export function xpForLevel(level) {
  const lvl = Math.max(1, Math.floor(level));
  if (lvl <= STORY_LEVEL) return STORY_XP(lvl - 1);
  const n = lvl - STORY_LEVEL;
  return STORY_XP(STORY_LEVEL - 1) + POST_STORY_BASE * n + (POST_STORY_STEP * n * (n - 1)) / 2;
}

export function levelForXp(xp) {
  // Binary search: levels are unbounded, and the curve is increasing.
  let lo = 1;
  let hi = 2;
  while (xpForLevel(hi) <= xp && hi < 1e6) hi *= 2;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (xpForLevel(mid) <= xp) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** { level, xpIntoLevel, xpForNext, progress (0–1), maxed (always false: the road goes on) } */
export function levelProgress(xp) {
  const level = levelForXp(xp);
  const start = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, xpIntoLevel: xp - start, xpForNext: next - start, progress: (xp - start) / (next - start), maxed: false };
}

// Features gated by level.
export const FEATURES = {
  deckBuilder: { level: 2, name: "Deck Builder", icon: "deck", description: "Build and edit your own decks." },
  packs: { level: 3, name: "Card Packs", icon: "pack", description: "Spend shards on packs of random cards." },
  crafting: { level: 5, name: "Crafting", icon: "anvil", description: "Craft exactly the card you want." },
  rift: { level: 4, name: "The Rift", icon: "summon", description: "Endless runs: how deep can your deck go?" },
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
 * Hand-written milestones of the story levels.
 * kinds: "opponent" (story rival) | "encounter" (generated foe) | "feature" | "reward" | "slots" | "region"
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
    icon: "deck",
  })),
  { level: 3, kind: "reward", id: "reward-3", title: "Free card pack", description: "A pack on the house.", icon: "pack", packs: 1 },
  { level: 5, kind: "reward", id: "reward-5", title: "Shard cache", description: "+200 shards.", icon: "shard", shards: 200 },
  { level: 7, kind: "reward", id: "reward-7", title: "2 free card packs", description: "Two packs to grow your collection.", icon: "pack", packs: 2 },
  { level: 9, kind: "reward", id: "reward-9", title: "Treasure chest", description: "+400 shards.", icon: "trophy", shards: 400 },
  { level: 11, kind: "reward", id: "reward-11", title: "3 free card packs", description: "Prepare for the Sovereign.", icon: "pack", packs: 3 },
  { level: 13, kind: "reward", id: "reward-13", title: "Royal hoard", description: "+600 shards.", icon: "crown", shards: 600 },
  { level: 15, kind: "reward", id: "reward-15", title: "Grand Master", description: "+1000 shards and eternal bragging rights.", icon: "trophy", shards: 1000 },
].sort((a, b) => a.level - b.level);

/** Generated milestones for any level: its encounter, region entry, and endless rewards. */
function generatedMilestones(level) {
  const out = [];
  for (const o of opponentsAtLevel(level)) {
    if (!o.generated) continue;
    out.push({ level, kind: "encounter", id: `encounter-${level}`, opponentId: o.id, title: o.name, description: o.title, rank: o.rank });
  }
  if (level > STORY_LEVEL) {
    const { region, act, depth } = regionForLevel(level);
    if ((level - STORY_LEVEL - 1) % ACT_LENGTH === 0) {
      out.unshift({
        level,
        kind: "region",
        id: `region-${level}`,
        title: `Act ${act}: ${region.name}${depth > 1 ? ` (depth ${depth})` : ""}`,
        description: region.description,
        icon: "map",
        regionId: region.id,
      });
    }
    if (encounterRank(level) === "boss") {
      out.push({ level, kind: "reward", id: `reward-${level}`, title: "Warlord's hoard", description: `+${200 + level * 10} shards and 2 free packs.`, icon: "crown", shards: 200 + level * 10, packs: 2 });
    } else if (level % 5 === 0) {
      out.push({ level, kind: "reward", id: `reward-${level}`, title: "Spoils of the road", description: "A free card pack.", icon: "pack", packs: 1 });
    }
  }
  return out;
}

export function milestonesAt(level) {
  return [...MILESTONES.filter((m) => m.level === level), ...generatedMilestones(level)];
}

/** The first milestone above `level`, for "next unlock" teasers. Always exists: the road never ends. */
export function nextMilestone(level) {
  for (let l = level + 1; l < level + 50; l++) {
    const found = milestonesAt(l);
    if (found.length) return found.find((m) => m.kind === "opponent" || m.kind === "encounter") ?? found[0];
  }
  return null;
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
