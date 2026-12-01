// Player progression: XP and levels, collection, decks, shards (currency),
// packs, crafting and match stats. Every function is pure: it takes a profile
// and returns a new one, so the React layer only has to store and persist it.

import { CARDS, RARITY_ORDER, copyLimit, getCard } from "./cardPool";
import { DECK_SIZE, MAX_DECKS, validateDeck } from "./deckRules";
import { FIRST_WIN_XP, deckSlots, isUnlocked, levelForXp, levelUpRewards } from "./journey";
import { OPPONENTS, getOpponent } from "./opponents";

export const PROFILE_VERSION = 2;
export const STARTING_SHARDS = 150;
export const PACK_COST = 100;
export const PACK_SIZE = 3;
export const PACK_WEIGHTS = { Common: 50, Uncommon: 28, Rare: 14, Epic: 6, Legendary: 2 };
export const CRAFT_COST = { Common: 30, Uncommon: 60, Rare: 120, Epic: 240, Legendary: 480 };
// Shards you get back for a pack card you already own the maximum of.
export const DUPLICATE_REFUND = { Common: 5, Uncommon: 10, Rare: 25, Epic: 50, Legendary: 100 };
export const HISTORY_LENGTH = 20;
export const AI_SPEEDS = { fast: 500, normal: 1100, slow: 2000 };

let deckCounter = 0;
const newDeckId = () => `deck-${Date.now().toString(36)}-${(deckCounter++).toString(36)}`;

// ---- starting state -----------------------------------------------------------

/** Every Common card, two copies each. */
export function starterCollection() {
  return Object.fromEntries(
    CARDS.filter((card) => card.rarity === "Common").map((card) => [card.id, 2])
  );
}

/** Two ready-to-play decks built only from the starter collection. */
export function starterDecks() {
  const commons = CARDS.filter((card) => card.rarity === "Common");
  const build = (name, elements) => {
    const mine = commons.filter((card) => elements.includes(card.element));
    const ofType = (type) => mine.filter((card) => card.type === type).flatMap((c) => [c.id, c.id]);
    const cards = [...ofType("Attack"), ...ofType("Defend").slice(0, 4), ...ofType("Heal").slice(0, 4)];
    return { id: newDeckId(), name, cards: cards.slice(0, DECK_SIZE) };
  };
  return [build("Ember & Gale", ["Fire", "Air"]), build("Tide & Stone", ["Water", "Earth"])];
}

const emptyRecord = () => ({ played: 0, wins: 0, losses: 0, draws: 0 });

function emptyStats() {
  return {
    played: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    streak: 0,
    bestStreak: 0,
    shardsEarned: 0,
    byOpponent: Object.fromEntries(OPPONENTS.map((o) => [o.id, emptyRecord()])),
  };
}

export const DEFAULT_PLAYER_NAME = "Challenger";

export function createProfile() {
  const decks = starterDecks();
  return {
    version: PROFILE_VERSION,
    playerName: DEFAULT_PLAYER_NAME,
    xp: 0,
    shards: STARTING_SHARDS,
    freePacks: 0,
    collection: starterCollection(),
    decks,
    activeDeckId: decks[0].id,
    stats: emptyStats(),
    history: [],
    settings: { aiSpeed: "normal", lastOpponentId: "pip" },
  };
}

export function getLevel(profile) {
  return levelForXp(profile.xp);
}

const isCount = (n) => Number.isInteger(n) && n >= 0;

/**
 * Turns whatever was stored (possibly old, partial or corrupted) into a valid
 * profile. Unknown cards are dropped; missing fields get defaults. Version 1
 * saves (before levels existed) keep their cards and decks and get XP for the
 * matches they already played.
 */
export function sanitizeProfile(raw) {
  const fresh = createProfile();
  if (!raw || typeof raw !== "object" || ![1, PROFILE_VERSION].includes(raw.version)) return fresh;

  const collection = {};
  for (const [id, count] of Object.entries(raw.collection ?? {})) {
    const card = getCard(id);
    if (card && Number.isInteger(count) && count > 0) collection[id] = Math.min(count, copyLimit(card));
  }

  const decks = Array.isArray(raw.decks)
    ? raw.decks
        .filter((deck) => deck && typeof deck.id === "string" && Array.isArray(deck.cards))
        .map((deck) => ({
          id: deck.id,
          name: String(deck.name || "Untitled deck").slice(0, 40),
          cards: deck.cards.filter((id) => getCard(id)),
        }))
        .slice(0, MAX_DECKS)
    : fresh.decks;

  const rawStats = raw.stats ?? {};
  const stats = { ...emptyStats() };
  for (const key of ["played", "wins", "losses", "draws", "streak", "bestStreak", "shardsEarned"]) {
    if (isCount(rawStats[key])) stats[key] = rawStats[key];
  }
  for (const o of OPPONENTS) {
    const r = rawStats.byOpponent?.[o.id];
    if (r && ["played", "wins", "losses", "draws"].every((k) => isCount(r[k]))) stats.byOpponent[o.id] = { ...r };
  }

  const migratedXp = raw.version === 1 ? stats.wins * 60 + (stats.losses + stats.draws) * 20 : 0;
  const xp = isCount(raw.xp) ? raw.xp : migratedXp;

  return {
    version: PROFILE_VERSION,
    playerName: String(raw.playerName || DEFAULT_PLAYER_NAME).slice(0, 24),
    xp,
    shards: Number.isFinite(raw.shards) ? Math.max(0, Math.floor(raw.shards)) : fresh.shards,
    freePacks: isCount(raw.freePacks) ? raw.freePacks : 0,
    collection: Object.keys(collection).length ? collection : fresh.collection,
    decks,
    activeDeckId: decks.some((d) => d.id === raw.activeDeckId) ? raw.activeDeckId : decks[0]?.id ?? null,
    stats,
    history: Array.isArray(raw.history) ? raw.history.filter((h) => h && h.opponentId).slice(0, HISTORY_LENGTH) : [],
    settings: {
      aiSpeed: ["fast", "normal", "slow"].includes(raw.settings?.aiSpeed) ? raw.settings.aiSpeed : "normal",
      lastOpponentId: OPPONENTS.some((o) => o.id === raw.settings?.lastOpponentId) ? raw.settings.lastOpponentId : "pip",
    },
  };
}

/** Opponents the player can challenge at their level. */
export function unlockedOpponents(profile) {
  const level = getLevel(profile);
  return OPPONENTS.filter((o) => o.unlockLevel <= level);
}

/** The first unlocked opponent the player hasn't beaten yet (or the toughest unlocked one). */
export function nextChallenge(profile) {
  const open = unlockedOpponents(profile);
  return open.find((o) => !profile.stats.byOpponent[o.id]?.wins) ?? open[open.length - 1];
}

// ---- collection ---------------------------------------------------------------

export function uniqueOwned(profile) {
  return Object.values(profile.collection).filter((n) => n > 0).length;
}

/** Adds cards; copies above the copy limit become shards. */
export function addCards(profile, ids) {
  const collection = { ...profile.collection };
  let shards = profile.shards;
  const results = ids.map((id) => {
    const card = getCard(id);
    const owned = collection[id] || 0;
    if (owned >= copyLimit(card)) {
      const refund = DUPLICATE_REFUND[card.rarity];
      shards += refund;
      return { id, isNew: false, refund };
    }
    collection[id] = owned + 1;
    return { id, isNew: owned === 0, refund: 0 };
  });
  return { profile: { ...profile, collection, shards }, results };
}

function rollRarity(random, minimumRarity = "Common") {
  const allowed = RARITY_ORDER.slice(RARITY_ORDER.indexOf(minimumRarity));
  const total = allowed.reduce((sum, r) => sum + PACK_WEIGHTS[r], 0);
  let roll = random() * total;
  for (const rarity of allowed) {
    roll -= PACK_WEIGHTS[rarity];
    if (roll < 0) return rarity;
  }
  return allowed[allowed.length - 1];
}

/**
 * Opens a pack of PACK_SIZE random cards (the last one is Uncommon or better).
 * Uses a free pack if the player has one, otherwise costs PACK_COST shards.
 */
export function openPack(profile, random = Math.random) {
  if (!isUnlocked("packs", getLevel(profile))) throw new Error("Card packs are locked");
  const free = profile.freePacks > 0;
  if (!free && profile.shards < PACK_COST) throw new Error("Not enough shards");
  const ids = Array.from({ length: PACK_SIZE }, (_, i) => {
    const rarity = rollRarity(random, i === PACK_SIZE - 1 ? "Uncommon" : "Common");
    const options = CARDS.filter((card) => card.rarity === rarity);
    return options[Math.floor(random() * options.length)].id;
  });
  const paid = free
    ? { ...profile, freePacks: profile.freePacks - 1 }
    : { ...profile, shards: profile.shards - PACK_COST };
  return addCards(paid, ids);
}

export function canOpenPack(profile) {
  return isUnlocked("packs", getLevel(profile)) && (profile.freePacks > 0 || profile.shards >= PACK_COST);
}

export function craftCost(card) {
  return CRAFT_COST[card.rarity];
}

export function canCraft(profile, card) {
  return (
    isUnlocked("crafting", getLevel(profile)) &&
    (profile.collection[card.id] || 0) < copyLimit(card) &&
    profile.shards >= craftCost(card)
  );
}

export function craftCard(profile, id) {
  const card = getCard(id);
  if (!card || !canCraft(profile, card)) throw new Error("Cannot craft this card");
  return {
    ...profile,
    shards: profile.shards - craftCost(card),
    collection: { ...profile.collection, [id]: (profile.collection[id] || 0) + 1 },
  };
}

// ---- decks --------------------------------------------------------------------

export function canCreateDeck(profile) {
  const level = getLevel(profile);
  return isUnlocked("deckBuilder", level) && profile.decks.length < deckSlots(level);
}

export function createDeck(profile, name = "New deck", cards = []) {
  if (!canCreateDeck(profile)) throw new Error("No free deck slots");
  const deck = { id: newDeckId(), name, cards };
  return { profile: { ...profile, decks: [...profile.decks, deck] }, deck };
}

export function saveDeck(profile, deck) {
  return { ...profile, decks: profile.decks.map((d) => (d.id === deck.id ? { ...deck } : d)) };
}

export function deleteDeck(profile, deckId) {
  const decks = profile.decks.filter((d) => d.id !== deckId);
  const activeDeckId = profile.activeDeckId === deckId ? decks[0]?.id ?? null : profile.activeDeckId;
  return { ...profile, decks, activeDeckId };
}

export function isDeckPlayable(profile, deck) {
  return validateDeck(deck.cards, profile.collection).valid;
}

// ---- matches ------------------------------------------------------------------

/**
 * Shards and XP for a match result ("win" | "loss" | "draw") against an opponent.
 * Forfeits earn nothing.
 */
export function matchRewards(result, opponentId, { forfeit = false } = {}) {
  if (forfeit) return { shards: 0, xp: 0 };
  const { reward } = getOpponent(opponentId);
  const xp = { win: reward.xpWin, loss: reward.xpLoss, draw: Math.round((reward.xpWin + reward.xpLoss) / 2) }[result];
  return { shards: reward[result] ?? 0, xp };
}

/**
 * Records a finished match: stats, history, shards, XP and any level-ups.
 * Returns { profile, reward } where reward describes everything earned, for
 * the results screen: { shards, xp, firstWin, levelBefore, levelAfter, levelUp }.
 */
export function recordMatch(profile, { result, opponentId, rounds, deckName, forfeit = false }) {
  const s = profile.stats;
  const key = { win: "wins", loss: "losses", draw: "draws" }[result];
  const record = s.byOpponent[opponentId] ?? emptyRecord();
  const firstWin = result === "win" && !forfeit && record.wins === 0;

  const base = matchRewards(result, opponentId, { forfeit });
  const xpGained = base.xp + (firstWin ? FIRST_WIN_XP : 0);
  const levelBefore = getLevel(profile);
  const xp = profile.xp + xpGained;
  const levelAfter = levelForXp(xp);
  const levelUp = levelUpRewards(levelBefore, levelAfter);
  const shardsGained = base.shards + levelUp.shards;

  const streak = result === "win" ? s.streak + 1 : 0;
  const stats = {
    ...s,
    played: s.played + 1,
    [key]: s[key] + 1,
    streak,
    bestStreak: Math.max(s.bestStreak, streak),
    shardsEarned: s.shardsEarned + shardsGained,
    byOpponent: {
      ...s.byOpponent,
      [opponentId]: { ...record, played: record.played + 1, [key]: record[key] + 1 },
    },
  };
  const entry = {
    date: new Date().toISOString(),
    result,
    opponentId,
    rounds,
    deckName,
    shards: base.shards,
    xp: xpGained,
    forfeit,
  };

  return {
    profile: {
      ...profile,
      xp,
      shards: profile.shards + shardsGained,
      freePacks: profile.freePacks + levelUp.packs,
      stats,
      history: [entry, ...profile.history].slice(0, HISTORY_LENGTH),
    },
    reward: { shards: base.shards, xp: xpGained, firstWin, levelBefore, levelAfter, levelUp },
  };
}
