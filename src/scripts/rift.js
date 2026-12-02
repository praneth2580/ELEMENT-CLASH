// The Rift: an endless roguelike run. You take one deck through a chain of
// ever-stronger foes; your HP carries over between duels (with a short rest
// after each win), and after every win you choose one of three boons that
// last for the rest of the run. Lose and the run is over — the deeper you
// got, the bigger the payout. Every run has its own seed, so no two runs
// meet the same foes or boons in the same order.
//
// All functions are pure (profile in → profile out).

import { generateFoe } from "./encounters";
import { seededRandom } from "./cardFactory";
import { MAX_HP } from "./rules";
import { BOONS, BOON_IDS, boonTraits, modifierWeight } from "./traits";
import { addEssence } from "./rewards";

// After each won duel you rest: REST_HEAL HP plus REST_SHARE of what's missing.
export const REST_HEAL = 15;
export const REST_SHARE = 0.5;
export const restHeal = (hp, maxHp) => REST_HEAL + Math.round((maxHp - hp) * REST_SHARE);
export const BOON_CHOICES = 3;

export const emptyRift = () => ({ best: 0, runs: 0, clearedTotal: 0, current: null });

/** Rank of the duel at a depth: a boss every 10, an elite every 5. */
export const riftRank = (depth) => (depth % 10 === 0 ? "boss" : depth % 5 === 0 ? "elite" : "foe");

/**
 * Modifier stacks at a depth: one more every 4 depths, plus an accelerating
 * term (depth² / 400) so boons can never outgrow the Rift for good, plus
 * extra on elites and bosses. Unbounded.
 */
export const riftModifierStacks = (depth) => Math.floor(depth / 4) + Math.floor((depth * depth) / 400) + { foe: 0, elite: 1, boss: 2 }[riftRank(depth)];

/** The journey level a depth's foe is built like (accuracy, deck rarity, HP): one level deeper per depth. */
export const riftFoeLevel = (depth) => 2 + depth;

/** The foe met at `depth` in the run with this seed (deterministic). */
export function riftFoe(seed, depth) {
  const foe = generateFoe({
    level: riftFoeLevel(depth),
    salt: (seed % 100000) + depth,
    rank: riftRank(depth),
    modifierCount: riftModifierStacks(depth),
    id: `rift-${depth}`,
  });
  // Early Rift foes are lighter so a run can find its feet; full HP by depth 10.
  const maxHP = Math.round(foe.maxHP * Math.min(1, 0.5 + depth * 0.05));
  return { ...foe, maxHP, title: `${foe.title} · Rift depth ${depth}`, unlockLevel: 1, rift: true };
}

/** The run's max HP: the base plus Vitality boons. */
export const riftMaxHp = (run) => MAX_HP + boonTraits(run.boons).maxHp;

/** Rewards for winning the duel at `depth` (before Greed). */
export function riftDuelReward(depth, foe) {
  const weight = modifierWeight(foe?.modifiers);
  return { shards: 20 + depth * 6, essence: 15 + depth * 5 + weight * 3 };
}

/** Bonus Essence when a run ends, for the duels cleared in it: grows with the square of the depth. */
export const riftEndBonus = (cleared) => cleared * cleared * 2 + cleared * 10;

const essenceMultiplier = (run) => 1 + ((run.boons.greed ?? 0) * BOONS.greed.essence) / 100;

/** The three boons offered after winning at `depth` (deterministic per run). */
export function boonOffer(seed, depth) {
  const r = seededRandom(seed * 31 + depth * 977);
  return [...BOON_IDS].sort(() => r() - 0.5).slice(0, BOON_CHOICES);
}

/** Starts a new run with `deckId`. `seed` picks the run's foes and boons. */
export function startRun(profile, deckId, seed = Math.floor(Math.random() * 1e9)) {
  const rift = profile.rift ?? emptyRift();
  if (rift.current) return profile;
  const current = { seed, deckId, depth: 1, hp: MAX_HP, boons: {}, offer: null, essence: 0, shards: 0, startedAt: new Date().toISOString() };
  return { ...profile, rift: { ...rift, runs: rift.runs + 1, current } };
}

/** Ends the current run, paying the depth bonus. Returns { profile, summary }. */
function endRun(profile) {
  const rift = profile.rift;
  const run = rift.current;
  const cleared = run.depth - 1;
  const bonus = Math.round(riftEndBonus(cleared) * essenceMultiplier(run));
  const best = Math.max(rift.best, cleared);
  const summary = { cleared, bonusEssence: bonus, newBest: cleared > rift.best && cleared > 0, best, essence: run.essence + bonus, shards: run.shards };
  const next = { ...profile, rift: { ...rift, best, clearedTotal: rift.clearedTotal + cleared, current: null } };
  return { profile: addEssence(next, bonus), summary };
}

/**
 * Records the result of the current Rift duel.
 * result: "win" | "loss" | "draw"; hpLeft: the player's HP at the end.
 * A win heals, pays the duel's rewards and offers boons; anything else ends the run.
 * Returns { profile, reward: { result, depth, shards, essence, runOver, summary? } }.
 */
export function recordRiftDuel(profile, { result, hpLeft = 0, forfeit = false }) {
  const run = profile.rift?.current;
  if (!run || run.offer) return { profile, reward: null };
  const depth = run.depth;
  if (result === "win" && !forfeit) {
    const foe = riftFoe(run.seed, depth);
    const base = riftDuelReward(depth, foe);
    const essence = Math.round(base.essence * essenceMultiplier(run));
    const current = {
      ...run,
      depth: depth + 1,
      hp: Math.min(riftMaxHp(run), Math.max(1, hpLeft) + restHeal(Math.max(1, hpLeft), riftMaxHp(run))),
      offer: boonOffer(run.seed, depth),
      essence: run.essence + essence,
      shards: run.shards + base.shards,
    };
    const next = addEssence({ ...profile, shards: profile.shards + base.shards, rift: { ...profile.rift, current } }, essence);
    return { profile: next, reward: { result, depth, shards: base.shards, essence, runOver: false } };
  }
  const ended = endRun(profile);
  return { profile: ended.profile, reward: { result, depth, shards: 0, essence: 0, runOver: true, summary: ended.summary } };
}

/** Takes one of the offered boons. Healing boons apply at once. */
export function chooseBoon(profile, boonId) {
  const run = profile.rift?.current;
  if (!run?.offer?.includes(boonId)) return profile;
  const boon = BOONS[boonId];
  const boons = { ...run.boons, [boonId]: (run.boons[boonId] ?? 0) + 1 };
  const maxHp = MAX_HP + boonTraits(boons).maxHp;
  const hp = Math.min(maxHp, run.hp + (boon.heal ?? 0) + (boon.maxHp ?? 0));
  return { ...profile, rift: { ...profile.rift, current: { ...run, boons, hp, offer: null } } };
}

/** Gives up the current run (pays the bonus for the depth reached). */
export function abandonRun(profile) {
  if (!profile.rift?.current) return { profile, summary: null };
  return endRun(profile);
}

/** Sanitises saved Rift data. */
export function sanitizeRift(raw, deckIds) {
  const fresh = emptyRift();
  if (!raw || typeof raw !== "object") return fresh;
  const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);
  const out = { best: count(raw.best), runs: count(raw.runs), clearedTotal: count(raw.clearedTotal), current: null };
  const c = raw.current;
  if (c && Number.isInteger(c.seed) && Number.isInteger(c.depth) && c.depth >= 1 && deckIds.includes(c.deckId)) {
    const boons = Object.fromEntries(Object.entries(c.boons ?? {}).filter(([id, n]) => BOONS[id] && Number.isInteger(n) && n > 0));
    const offer = Array.isArray(c.offer) && c.offer.every((id) => BOONS[id]) ? c.offer.slice(0, BOON_CHOICES) : null;
    out.current = {
      seed: c.seed,
      deckId: c.deckId,
      depth: c.depth,
      hp: Math.max(1, Math.min(MAX_HP + boonTraits(boons).maxHp, Number.isInteger(c.hp) ? c.hp : MAX_HP)),
      boons,
      offer,
      essence: count(c.essence),
      shards: count(c.shards),
      startedAt: typeof c.startedAt === "string" ? c.startedAt : new Date().toISOString(),
    };
  }
  return out;
}
