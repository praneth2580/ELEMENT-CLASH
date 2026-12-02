// Player-owned card progression: levels, XP, attribute upgrades, evolution
// (Ascend → Awaken), mastery, duplicates and fusion.
//
// Progress is stored per card id in profile.cardProgress and is applied on
// top of a base definition by effectiveCard(); base definitions are frozen
// and never modified. Every function is pure (profile in → profile out).

import { resolveAbilities } from "../abilities/abilities";
import { findSynergy } from "../elements/synergies";
import { fromLegacy, primaryStatFor } from "../core/legacy";
import { sanitizeCard } from "../core/migrate";
import { copyLimitFor } from "../core/registry";
import { cloneCard, newCardId } from "../core/schema";
import { RARITY_ECONOMY, nextRarity, rarityOrder } from "../rarities/rarities";
import { FAMILIES } from "../types/families";

// ---- tuning --------------------------------------------------------------------

export const STAGES = [
  { id: 0, name: "Base", maxLevel: 5 },
  { id: 1, name: "Ascended", maxLevel: 8 },
  { id: 2, name: "Awakened", maxLevel: 10 },
];
export const CARD_XP_PER_PLAY = 8;
export const CARD_XP_WIN_BONUS = 4;
export const xpToNextLevel = (level) => 20 * level;
export const levelUpCost = (level) => 15 * level;
export const EVOLUTION_COST = [150, 300];
export const EVOLUTION_BONUS = 0.1; // +10% to headline stats per stage
export const MASTERY_THRESHOLDS = [0, 5, 15, 35, 70]; // card plays for mastery levels 0–4
export const MASTERY_REWARDS = [
  { title: "Novice", reward: null },
  { title: "Adept", reward: "Bronze mastery crest" },
  { title: "Veteran", reward: "Silver mastery crest" },
  { title: "Master", reward: "Gold mastery crest" },
  { title: "Grandmaster", reward: "Radiant crest and title" },
];
export const FUSION_MIN_LEVEL = 3;
export const fusionCost = (a, b) => 100 + 50 * Math.max(rarityOrder(a.rarity), rarityOrder(b.rarity));
export const HISTORY_LIMIT = 12;
// Stars: endless growth after a card is Awakened and at max level. Each star
// adds +1 to the card's headline stats (+1 special every third star) and
// costs 20% more shards than the last.
export const starCost = (stars) => Math.round(250 * 1.2 ** stars);
export const starSpecialBonus = (stars) => Math.floor(stars / 3);

// ---- reading progress ------------------------------------------------------------

export function emptyProgress() {
  return { level: 1, xp: 0, upgrades: {}, stage: 0, stars: 0, mastery: { uses: 0, wins: 0 }, history: [] };
}

export function getProgress(profile, id) {
  return profile.cardProgress?.[id] ?? emptyProgress();
}

export const ownedCopies = (profile, id) => profile.collection?.[id] || 0;
export const maxLevelFor = (progress) => STAGES[progress.stage]?.maxLevel ?? STAGES[0].maxLevel;

export function masteryLevel(progress) {
  let level = 0;
  MASTERY_THRESHOLDS.forEach((needed, i) => {
    if ((progress.mastery?.uses ?? 0) >= needed) level = i;
  });
  return level;
}

export function masteryInfo(progress) {
  const level = masteryLevel(progress);
  const next = MASTERY_THRESHOLDS[level + 1];
  return { level, ...MASTERY_REWARDS[level], uses: progress.mastery?.uses ?? 0, next: next ?? null };
}

/** Upgrade options that apply to this card (e.g. no "Healing Power" on an attack spell). */
export function upgradeOptions(def) {
  const fam = FAMILIES[def.family];
  if (!fam) return [];
  const abilities = resolveAbilities(def.abilities);
  return fam.upgrades.filter((u) => {
    if (u.key === "special") return abilities.some((a) => a.effects?.some((e) => !isFlat(e)));
    return def.stats?.[u.key] !== undefined && def.stats[u.key] !== 0;
  });
}

export function upgradePoints(progress) {
  const total = Math.max(0, progress.level - 1) + progress.stage;
  const spent = Object.values(progress.upgrades ?? {}).reduce((a, b) => a + b, 0);
  return { total, spent, free: total - spent };
}

const isFlat = (effect) => ["freeze", "stun", "silence", "root", "cleanse"].includes(effect.type);

// ---- effective card (base + progress) --------------------------------------------

/** Bonus amounts a card's progress gives, keyed by attribute (and "special"). */
export function progressBonuses(def, progress) {
  const fam = FAMILIES[def.family];
  const bonus = {};
  if (!fam || !progress) return bonus;
  for (const [key, perLevel] of Object.entries(fam.levelGrowth ?? {})) {
    const add = Math.floor(perLevel * (progress.level - 1));
    if (add) bonus[key] = (bonus[key] ?? 0) + add;
  }
  for (const u of fam.upgrades) {
    const points = progress.upgrades?.[u.key] ?? 0;
    if (points) bonus[u.key] = (bonus[u.key] ?? 0) + points * u.perPoint;
  }
  if (progress.stage >= 2) bonus.special = (bonus.special ?? 0) + 2;
  const stars = progress.stars ?? 0;
  if (stars) {
    for (const key of fam.headline ?? []) if (typeof def.stats?.[key] === "number" && def.stats[key] > 0) bonus[key] = (bonus[key] ?? 0) + stars;
    if (starSpecialBonus(stars)) bonus.special = (bonus.special ?? 0) + starSpecialBonus(stars);
  }
  return bonus;
}

function scaled(value, stage) {
  if (!stage) return value;
  return value + Math.max(stage, Math.round(value * EVOLUTION_BONUS * stage));
}

/** The duel record with progress applied (only for duel-ready cards). */
export function effectiveBattleCard(def, progress) {
  if (!def?.battle) return null;
  const b = def.battle;
  const bonus = progressBonuses(def, progress ?? emptyProgress());
  const primary = primaryStatFor(b.type);
  const stage = progress?.stage ?? 0;
  const value = scaled(b.value + (bonus[primary] ?? 0), stage);
  const cost = Math.max(0, b.cost + (bonus.auraCost ?? 0));
  const out = { ...b, value, cost };
  if (b.special) out.special = { ...b.special, value: b.special.value + (bonus.special ?? 0) };
  return out;
}

/**
 * The card as the player owns it: base definition + level, upgrades and
 * evolution. Returns a new object; the base definition is untouched.
 */
export function effectiveCard(def, progress) {
  if (!def) return null;
  if (!progress || (progress.level <= 1 && progress.stage === 0 && !Object.keys(progress.upgrades ?? {}).length)) return def;

  if (def.battle) {
    // Duel cards: rebuild the display layers from the upgraded duel record, so
    // what the card shows is exactly what the engine will resolve.
    const battle = effectiveBattleCard(def, progress);
    const rebuilt = fromLegacy(battle, { visual: def.visual, collectionNumber: def.collectionNumber });
    return { ...rebuilt, origin: def.origin, faction: def.faction, battle };
  }

  const fam = FAMILIES[def.family];
  const card = cloneCard(def);
  const bonus = progressBonuses(def, progress);
  for (const [key, add] of Object.entries(bonus)) {
    if (key === "special" || card.stats[key] === undefined) continue;
    card.stats[key] = Math.max(0, card.stats[key] + add);
  }
  for (const key of fam.headline) {
    if (typeof card.stats[key] === "number" && card.stats[key] > 0) card.stats[key] = scaled(card.stats[key], progress.stage);
  }
  if (bonus.special) {
    card.abilities = resolveAbilities(card.abilities).map((a, i) =>
      i === 0 ? { ...a, effects: a.effects.map((e, j) => (j === 0 && !isFlat(e) ? { ...e, value: e.value + bonus.special } : e)) } : a
    );
  }
  if (progress.stage >= 2 && def.evolution?.awakenedAbility) {
    card.abilities = [...resolveAbilities(card.abilities), { ...def.evolution.awakenedAbility, awakened: true }];
  }
  return card;
}

// ---- actions -----------------------------------------------------------------

function withProgress(profile, id, progress, event) {
  const history = event ? [{ ...event, at: new Date().toISOString() }, ...(progress.history ?? [])].slice(0, HISTORY_LIMIT) : progress.history;
  return { ...profile, cardProgress: { ...(profile.cardProgress ?? {}), [id]: { ...progress, history } } };
}

export function levelUpStatus(profile, def) {
  const p = getProgress(profile, def.id);
  const cost = levelUpCost(p.level);
  const need = xpToNextLevel(p.level);
  if (ownedCopies(profile, def.id) === 0) return { ok: false, reason: "You don't own this card.", cost, need };
  if (p.level >= maxLevelFor(p)) {
    return { ok: false, reason: p.stage < 2 ? `Level cap reached — ${STAGES[p.stage + 1].name.toLowerCase()} the card to raise it.` : "Maximum level.", cost, need, capped: true };
  }
  if (p.xp < need) return { ok: false, reason: `Needs ${need - p.xp} more card XP — play it in duels.`, cost, need };
  if (profile.shards < cost) return { ok: false, reason: `Needs ${cost} shards.`, cost, need };
  return { ok: true, reason: "", cost, need };
}

export function levelUp(profile, def) {
  const status = levelUpStatus(profile, def);
  if (!status.ok) throw new Error(status.reason);
  const p = getProgress(profile, def.id);
  const next = { ...p, level: p.level + 1, xp: p.xp - status.need };
  return withProgress({ ...profile, shards: profile.shards - status.cost }, def.id, next, { type: "level", detail: `Level ${next.level}` });
}

export function canUpgrade(profile, def, key) {
  const p = getProgress(profile, def.id);
  const option = upgradeOptions(def).find((u) => u.key === key);
  if (!option) return { ok: false, reason: "Not upgradeable." };
  if (ownedCopies(profile, def.id) === 0) return { ok: false, reason: "You don't own this card." };
  if ((p.upgrades?.[key] ?? 0) >= option.maxPoints) return { ok: false, reason: "Fully upgraded." };
  if (option.perPoint < 0) {
    const base = def.stats?.[key] ?? 0;
    if (base + option.perPoint * ((p.upgrades?.[key] ?? 0) + 1) < 0) return { ok: false, reason: "Already at minimum." };
  }
  if (upgradePoints(p).free <= 0) return { ok: false, reason: "No upgrade points — level the card up." };
  return { ok: true, reason: "" };
}

export function applyUpgrade(profile, def, key) {
  const check = canUpgrade(profile, def, key);
  if (!check.ok) throw new Error(check.reason);
  const p = getProgress(profile, def.id);
  const next = { ...p, upgrades: { ...p.upgrades, [key]: (p.upgrades?.[key] ?? 0) + 1 } };
  return withProgress(profile, def.id, next, { type: "upgrade", detail: key });
}

export function resetUpgrades(profile, def) {
  const p = getProgress(profile, def.id);
  return withProgress(profile, def.id, { ...p, upgrades: {} }, { type: "respec", detail: "Upgrades reset" });
}

/** Requirements for the next evolution stage. */
export function evolutionStatus(profile, def) {
  const p = getProgress(profile, def.id);
  if (p.stage >= 2) return { done: true, ok: false, requirements: [] };
  const target = STAGES[p.stage + 1];
  const copiesNeeded = Math.min(2, copyLimitFor(def));
  const cost = EVOLUTION_COST[p.stage];
  const requirements = [
    { label: `Reach level ${STAGES[p.stage].maxLevel}`, met: p.level >= STAGES[p.stage].maxLevel },
    p.stage === 0
      ? { label: `Own ${copiesNeeded} ${copiesNeeded > 1 ? "copies" : "copy"}`, met: ownedCopies(profile, def.id) >= copiesNeeded }
      : { label: "Mastery: Veteran", met: masteryLevel(p) >= 2 },
    { label: `${cost} shards`, met: profile.shards >= cost },
  ];
  return { done: false, target, cost, requirements, ok: requirements.every((r) => r.met) };
}

export function evolve(profile, def) {
  const status = evolutionStatus(profile, def);
  if (!status.ok) throw new Error("Evolution requirements not met");
  const p = getProgress(profile, def.id);
  return withProgress({ ...profile, shards: profile.shards - status.cost }, def.id, { ...p, stage: p.stage + 1 }, { type: "evolve", detail: status.target.name });
}

/** Whether the card can take another star (Awakened, max level, enough shards). */
export function starStatus(profile, def) {
  const p = getProgress(profile, def.id);
  const stars = p.stars ?? 0;
  const cost = starCost(stars);
  const unlocked = p.stage >= 2 && p.level >= maxLevelFor(p);
  if (ownedCopies(profile, def.id) === 0) return { ok: false, unlocked, stars, cost, reason: "You don't own this card." };
  if (!unlocked) return { ok: false, unlocked, stars, cost, reason: "Awaken the card and reach max level to add stars." };
  if (profile.shards < cost) return { ok: false, unlocked, stars, cost, reason: `Needs ${cost} shards.` };
  return { ok: true, unlocked, stars, cost, reason: "" };
}

/** Adds a star: +1 to the card's headline stats. There is no limit. */
export function addStar(profile, def) {
  const status = starStatus(profile, def);
  if (!status.ok) throw new Error(status.reason);
  const p = getProgress(profile, def.id);
  const next = { ...p, stars: status.stars + 1 };
  return withProgress({ ...profile, shards: profile.shards - status.cost }, def.id, next, { type: "star", detail: `★${next.stars}` });
}

/**
 * Card XP and mastery from a finished duel. `playedIds` lists every card the
 * player played (repeats count). Only owned cards gain progress.
 */
export function recordCardUsage(profile, playedIds, result) {
  if (!playedIds?.length) return profile;
  const counts = {};
  for (const id of playedIds) counts[id] = (counts[id] || 0) + 1;
  const cardProgress = { ...(profile.cardProgress ?? {}) };
  for (const [id, n] of Object.entries(counts)) {
    if (!ownedCopies(profile, id)) continue;
    const p = cardProgress[id] ?? emptyProgress();
    const xp = n * CARD_XP_PER_PLAY + (result === "win" ? n * CARD_XP_WIN_BONUS : 0);
    cardProgress[id] = {
      ...p,
      xp: Math.min(p.xp + xp, xpToNextLevel(p.level) * 3), // don't bank endless XP at the cap
      mastery: { uses: (p.mastery?.uses ?? 0) + n, wins: (p.mastery?.wins ?? 0) + (result === "win" ? 1 : 0) },
    };
  }
  return { ...profile, cardProgress };
}

export function toggleFavourite(profile, id) {
  const favs = new Set(profile.favourites ?? []);
  if (favs.has(id)) favs.delete(id);
  else favs.add(id);
  return { ...profile, favourites: [...favs] };
}

// ---- duplicates ----------------------------------------------------------------

export const salvageValue = (def) => RARITY_ECONOMY[def.rarity]?.salvage ?? 0;

/** Copies of this card used by the player's biggest deck. */
export function copiesInDecks(profile, id) {
  return Math.max(0, ...(profile.decks ?? []).map((d) => d.cards.filter((c) => c === id).length));
}

export function salvageStatus(profile, def) {
  const owned = ownedCopies(profile, def.id);
  if (owned <= 1) return { ok: false, reason: "Keep at least one copy." };
  if (owned - 1 < copiesInDecks(profile, def.id)) return { ok: false, reason: "A deck uses every spare copy." };
  return { ok: true, reason: "", refund: salvageValue(def) };
}

export function salvageCopy(profile, def) {
  const status = salvageStatus(profile, def);
  if (!status.ok) throw new Error(status.reason);
  return {
    ...profile,
    shards: profile.shards + status.refund,
    collection: { ...profile.collection, [def.id]: ownedCopies(profile, def.id) - 1 },
  };
}

// ---- fusion -------------------------------------------------------------------

export function fusionStatus(profile, a, b) {
  const reasons = [];
  if (!a || !b) return { ok: false, reasons: ["Choose two cards."] };
  if (a.id === b.id) reasons.push("Choose two different cards.");
  if (a.family !== b.family) reasons.push("Both cards must be the same type.");
  for (const def of [a, b]) {
    if (!ownedCopies(profile, def.id)) reasons.push(`You don't own ${def.name}.`);
    else if (getProgress(profile, def.id).level < FUSION_MIN_LEVEL) reasons.push(`${def.name} must be level ${FUSION_MIN_LEVEL}+.`);
    else if (ownedCopies(profile, def.id) - 1 < copiesInDecks(profile, def.id)) reasons.push(`${def.name}: a deck needs every copy you own.`);
  }
  const synergy = findSynergy(a.element, b.element);
  if (a.element !== b.element && !synergy) reasons.push(`${a.element} and ${b.element} don't fuse — use one element or a synergy pair.`);
  const cost = fusionCost(a, b);
  if (profile.shards < cost) reasons.push(`Needs ${cost} shards.`);
  return { ok: reasons.length === 0, reasons, synergy, cost };
}

const words = (name) => String(name).split(/\s+/).filter(Boolean);

/** The card two parents fuse into (a new custom definition). */
export function buildFusion(a, b, { at = new Date().toISOString() } = {}) {
  const synergy = findSynergy(a.element, b.element);
  const fam = FAMILIES[a.family];
  const name = (synergy ? `${synergy.name} ${words(a.name).slice(-1)[0]}` : `${words(a.name)[0]} ${words(b.name).slice(-1)[0]}`).slice(0, 40);
  const stats = {};
  for (const key of new Set([...Object.keys(a.stats ?? {}), ...Object.keys(b.stats ?? {})])) {
    const va = a.stats?.[key];
    const vb = b.stats?.[key];
    if (typeof va === "number" || typeof vb === "number") {
      const nums = [va, vb].filter((v) => typeof v === "number");
      stats[key] = Math.round((nums.reduce((s, v) => s + v, 0) / nums.length) * 1.1);
    } else stats[key] = va ?? vb;
  }
  const abilities = [...resolveAbilities(a.abilities), ...resolveAbilities(b.abilities)].map(({ engine, ...rest }) => rest);
  if (synergy) {
    abilities.unshift({
      id: `fusion-${synergy.id}`,
      name: synergy.name,
      icon: "fusion",
      trigger: "manual",
      conditions: [],
      target: synergy.effect.target ?? "enemy",
      effects: [{ type: synergy.effect.type, value: synergy.effect.type === "damage" ? 10 : 3, ...(synergy.effect.duration ? { duration: synergy.effect.duration } : {}) }],
      modifiers: {},
      auraCost: 2,
      cooldown: 2,
      description: synergy.description,
    });
  }
  const raw = {
    schemaVersion: 2,
    id: newCardId(name),
    name,
    description: `Fused from ${a.name} and ${b.name}.`,
    family: a.family,
    subtype: a.subtype,
    element: a.element,
    rarity: nextRarity(rarityOrder(a.rarity) >= rarityOrder(b.rarity) ? a.rarity : b.rarity),
    faction: a.faction,
    tags: ["fused"],
    stats,
    abilities: abilities.slice(0, fam?.maxAbilities ?? 2),
    visual: { ...cloneCard(a.visual ?? {}), variant: "alternate", art: { ...(a.visual?.art ?? {}), seed: `${a.id}+${b.id}` } },
    meta: { status: "saved", createdAt: at, updatedAt: at, fusion: { parents: [a.id, b.id], at } },
  };
  return sanitizeCard(raw, { origin: "fusion" }).card;
}

/** Fuses two owned cards: spends shards and one copy of each, adds the result. */
export function fuseCards(profile, a, b, options) {
  const status = fusionStatus(profile, a, b);
  if (!status.ok) throw new Error(status.reasons[0]);
  const result = buildFusion(a, b, options);
  const collection = { ...profile.collection, [a.id]: ownedCopies(profile, a.id) - 1, [b.id]: ownedCopies(profile, b.id) - 1, [result.id]: 1 };
  for (const id of [a.id, b.id]) if (collection[id] <= 0) delete collection[id];
  return {
    profile: {
      ...profile,
      shards: profile.shards - status.cost,
      collection,
      customCards: [...(profile.customCards ?? []), result],
      fusionHistory: [{ id: result.id, parents: [a.id, b.id], at: result.meta.createdAt }, ...(profile.fusionHistory ?? [])].slice(0, 50),
    },
    card: result,
  };
}
