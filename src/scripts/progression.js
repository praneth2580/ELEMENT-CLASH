// Player progression: XP and levels, collection, decks, shards (currency),
// packs, crafting and match stats. Every function is pure: it takes a profile
// and returns a new one, so the React layer only has to store and persist it.

import { CARDS, RARITY_ORDER, copyLimit, getCard } from "./cardPool";
import { DECK_SIZE, MAX_DECKS, validateDeck } from "./deckRules";
import { FIRST_WIN_XP, deckSlots, isUnlocked, levelForXp, levelUpRewards } from "./journey";
import { OPPONENTS, getOpponent, isOpponentId, opponentsUpTo } from "./opponents";
import { sanitizeCard } from "../cards/core/migrate";
import { copyLimitFor, withCustom } from "../cards/core/registry";
import { RARITY_ECONOMY } from "../cards/rarities/rarities";
import { STAGES, emptyProgress } from "../cards/progression/cardProgression";
import { emptyRift, sanitizeRift } from "./rift";
import { addEssence, emptyTrack, essenceForMatch, sanitizeTrack } from "./rewards";
import { emptyStory, sanitizeStory } from "./story";
import { sanitizeDeckLook } from "../cosmetics/cosmetics";

// Version 3 adds per-card progression, custom (workshop / fusion) cards,
// favourites and fusion history. Versions 1 and 2 load without loss.
// Version 4 adds the Rift (endless runs), the reward track (Essence, chests,
// titles) and card stars. Version 5 adds the story (chapters, choices, rivals met).
// Version 6 makes the board families playable (and hands out the starter board cards).
export const PROFILE_VERSION = 6;
export const MAX_CUSTOM_CARDS = 60;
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

// Board cards every player starts with, on top of the Commons: a Guard and a healer.
const STARTER_UNITS = ["char-stonewarden", "char-sister-lumen"];

/** Every Common card, two copies each, plus the starter units. */
export function starterCollection() {
  return {
    ...Object.fromEntries(CARDS.filter((card) => card.rarity === "Common").map((card) => [card.id, 2])),
    ...Object.fromEntries(STARTER_UNITS.map((id) => [id, 1])),
  };
}

// ---- settings --------------------------------------------------------------------

/** Settings for a new player: sound on, the battle tutorial still to come. */
export const defaultSettings = () => ({
  aiSpeed: "normal",
  lastOpponentId: "pip",
  sfxVolume: 0.7,
  musicVolume: 0.35,
  voiceVolume: 0.8,
  voiceMode: "spoken", // "spoken" (recorded voices) | "babble" (character voices) | "off"
  muted: false,
  haptics: true, // vibration on phones that allow it
  tutorialDone: false,
  tipsSeen: [],
});

const volume = (v, fallback) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback);

function sanitizeSettings(raw = {}, stats) {
  const d = defaultSettings();
  return {
    aiSpeed: ["fast", "normal", "slow"].includes(raw.aiSpeed) ? raw.aiSpeed : d.aiSpeed,
    lastOpponentId: isOpponentId(raw.lastOpponentId) ? raw.lastOpponentId : d.lastOpponentId,
    sfxVolume: volume(raw.sfxVolume, d.sfxVolume),
    musicVolume: volume(raw.musicVolume, d.musicVolume),
    voiceVolume: volume(raw.voiceVolume, d.voiceVolume),
    voiceMode: ["spoken", "babble", "off"].includes(raw.voiceMode) ? raw.voiceMode : d.voiceMode,
    muted: raw.muted === true,
    haptics: raw.haptics !== false,
    // Saves from before the tutorial existed: anyone who has played already knows the ropes.
    tutorialDone: typeof raw.tutorialDone === "boolean" ? raw.tutorialDone : stats.played > 0,
    tipsSeen: Array.isArray(raw.tipsSeen) ? [...new Set(raw.tipsSeen.filter((t) => typeof t === "string"))].slice(0, 100) : [],
  };
}

/**
 * Two ready-to-play decks built only from the starter collection, each with
 * a real aura curve (1, 2 and 3-cost cards) and some board cards:
 * 10 attacks, 2 shields, 2 heals and 6 units / gear / traps.
 */
export function starterDecks() {
  const commons = CARDS.filter((card) => card.rarity === "Common" && !card.board);
  // The Common of this element and type that costs `cost`.
  const one = (element, type, cost) => commons.find((c) => c.element === element && c.type === type && c.cost === cost)?.id;
  const build = (name, [a, b], board) => {
    const cards = [
      ...[a, b].flatMap((el) => [one(el, "Attack", 1), one(el, "Attack", 1), one(el, "Attack", 2), one(el, "Attack", 2), one(el, "Attack", 3)]),
      one(a, "Defend", 1),
      one(b, "Defend", 2),
      one(a, "Heal", 1),
      one(b, "Heal", 2),
      ...board,
    ].filter(Boolean);
    return { id: newDeckId(), name, cards: cards.slice(0, DECK_SIZE) };
  };
  return [
    build("Ember & Gale", ["Fire", "Air"], ["spell-tempest-rally", "spell-tempest-rally", "equip-iron-signet", "trap-spike-pit", "char-stonewarden", "char-sister-lumen"]),
    build("Tide & Stone", ["Water", "Earth"], ["char-thornback", "char-thornback", "field-ashfall", "relic-wanderers-compass", "char-stonewarden", "trap-spike-pit"]),
  ];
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
    settings: defaultSettings(),
    cardProgress: {},
    customCards: [],
    favourites: [],
    fusionHistory: [],
    rift: emptyRift(),
    track: emptyTrack(),
    story: emptyStory(),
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
  if (!raw || typeof raw !== "object" || ![1, 2, 3, 4, 5, PROFILE_VERSION].includes(raw.version)) return fresh;

  // Custom cards are player data: re-sanitise them on every load.
  const seen = new Set();
  const customCards = (Array.isArray(raw.customCards) ? raw.customCards : [])
    .map((c) => sanitizeCard(c, { origin: c?.origin === "fusion" ? "fusion" : "custom" }).card)
    .filter((c) => c.id.startsWith("custom-") && !seen.has(c.id) && seen.add(c.id))
    .slice(0, MAX_CUSTOM_CARDS);
  const registry = withCustom(customCards);

  const collection = {};
  for (const [id, count] of Object.entries(raw.collection ?? {})) {
    const card = registry.get(id);
    if (card && Number.isInteger(count) && count > 0) collection[id] = Math.min(count, copyLimitFor(card));
  }

  const cardProgress = {};
  for (const [id, p] of Object.entries(raw.cardProgress ?? {})) {
    if (!registry.get(id) || !p || typeof p !== "object") continue;
    const stage = [0, 1, 2].includes(p.stage) ? p.stage : 0;
    const level = Number.isInteger(p.level) ? Math.min(Math.max(1, p.level), STAGES[stage].maxLevel) : 1;
    const upgrades = {};
    for (const [k, v] of Object.entries(p.upgrades ?? {})) if (isCount(v) && v > 0 && v <= 10) upgrades[k] = v;
    const spent = Object.values(upgrades).reduce((a, b) => a + b, 0);
    cardProgress[id] = {
      ...emptyProgress(),
      level,
      stage,
      xp: isCount(p.xp) ? p.xp : 0,
      upgrades: spent <= level - 1 + stage ? upgrades : {},
      stars: stage === 2 && isCount(p.stars) ? p.stars : 0,
      mastery: { uses: isCount(p.mastery?.uses) ? p.mastery.uses : 0, wins: isCount(p.mastery?.wins) ? p.mastery.wins : 0 },
      history: Array.isArray(p.history) ? p.history.filter((h) => h && typeof h.type === "string").slice(0, 12) : [],
    };
  }

  const decks = Array.isArray(raw.decks)
    ? raw.decks
        .filter((deck) => deck && typeof deck.id === "string" && Array.isArray(deck.cards))
        .map((deck) => ({
          id: deck.id,
          name: String(deck.name || "Untitled deck").slice(0, 40),
          cards: deck.cards.filter((id) => getCard(id)),
          ...sanitizeDeckLook(deck),
        }))
        .slice(0, MAX_DECKS)
    : fresh.decks;

  const rawStats = raw.stats ?? {};
  const stats = { ...emptyStats() };
  for (const key of ["played", "wins", "losses", "draws", "streak", "bestStreak", "shardsEarned"]) {
    if (isCount(rawStats[key])) stats[key] = rawStats[key];
  }
  // Story rivals and generated encounters ("wild-37") alike.
  for (const [id, r] of Object.entries(rawStats.byOpponent ?? {})) {
    if (isOpponentId(id) && r && ["played", "wins", "losses", "draws"].every((k) => isCount(r[k]))) stats.byOpponent[id] = { ...r };
  }

  const migratedXp = raw.version === 1 ? stats.wins * 60 + (stats.losses + stats.draws) * 20 : 0;
  const xp = isCount(raw.xp) ? raw.xp : migratedXp;

  return {
    version: PROFILE_VERSION,
    playerName: String(raw.playerName || DEFAULT_PLAYER_NAME).slice(0, 24),
    xp,
    shards: Number.isFinite(raw.shards) ? Math.max(0, Math.floor(raw.shards)) : fresh.shards,
    freePacks: isCount(raw.freePacks) ? raw.freePacks : 0,
    // Version 6 made board cards playable: older saves get the starter ones.
    collection: !Object.keys(collection).length ? fresh.collection : raw.version < 6 ? withStarterBoard(collection) : collection,
    decks,
    activeDeckId: decks.some((d) => d.id === raw.activeDeckId) ? raw.activeDeckId : decks[0]?.id ?? null,
    stats,
    history: Array.isArray(raw.history) ? raw.history.filter((h) => h && h.opponentId).slice(0, HISTORY_LENGTH) : [],
    settings: sanitizeSettings(raw.settings && typeof raw.settings === "object" ? raw.settings : {}, stats),
    cardProgress,
    customCards,
    favourites: Array.isArray(raw.favourites) ? [...new Set(raw.favourites.filter((id) => registry.get(id)))] : [],
    fusionHistory: Array.isArray(raw.fusionHistory)
      ? raw.fusionHistory.filter((f) => f && typeof f.id === "string" && Array.isArray(f.parents)).slice(0, 50)
      : [],
    rift: sanitizeRift(raw.rift, decks.map((d) => d.id)),
    track: sanitizeTrack(raw.track),
    // Saves from before the story keep the rivals their level had unlocked.
    story: sanitizeStory(raw.story, raw.story ? 0 : levelForXp(xp)),
  };
}

function withStarterBoard(collection) {
  const out = { ...collection };
  for (const [id, n] of Object.entries(starterCollection())) if (getCard(id)?.board) out[id] = Math.max(out[id] ?? 0, n);
  return out;
}

/**
 * Opponents the player can challenge in free Duel: story rivals they have
 * met in the story, and the generated road foes their level has reached.
 */
export function unlockedOpponents(profile) {
  const met = new Set(profile.story?.met ?? []);
  const rivals = OPPONENTS.filter((o) => met.has(o.id));
  const roadFoes = opponentsUpTo(getLevel(profile)).filter((o) => o.generated);
  return [...rivals, ...roadFoes].sort((a, b) => a.unlockLevel - b.unlockLevel);
}

/** The first unlocked opponent the player hasn't beaten yet (or the toughest unlocked one). */
export function nextChallenge(profile) {
  const open = unlockedOpponents(profile);
  return open.find((o) => !profile.stats.byOpponent[o.id]?.wins) ?? open[open.length - 1] ?? null;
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
  return CRAFT_COST[card.rarity] ?? RARITY_ECONOMY[card.rarity]?.craft;
}

/** Works for duel cards and for every other card in the registry (not custom designs). */
export function canCraft(profile, card) {
  const limit = getCard(card.id) ? copyLimit(card) : copyLimitFor(card);
  return (
    isUnlocked("crafting", getLevel(profile)) &&
    !String(card.id).startsWith("custom-") &&
    (profile.collection[card.id] || 0) < limit &&
    profile.shards >= craftCost(card)
  );
}

export function craftCard(profile, id) {
  const card = getCard(id) ?? withCustom().get(id);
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
export function matchRewards(result, opponentId, { forfeit = false, opponent } = {}) {
  if (forfeit) return { shards: 0, xp: 0 };
  const { reward } = opponent ?? getOpponent(opponentId);
  const xp = { win: reward.xpWin, loss: reward.xpLoss, draw: Math.round((reward.xpWin + reward.xpLoss) / 2) }[result];
  return { shards: reward[result] ?? 0, xp };
}

/**
 * Records a finished match: stats, history, shards, XP and any level-ups.
 * Returns { profile, reward } where reward describes everything earned, for
 * the results screen: { shards, xp, firstWin, levelBefore, levelAfter, levelUp }.
 */
/**
 * `stakes` (1, 2 or 4): a Clash multiplies a win's shards and XP by the
 * stakes — and divides what a loss earns by them.
 */
export function recordMatch(profile, { result, opponentId, rounds, deckName, forfeit = false, opponent, stakes = 1 }) {
  // `opponent` (an object) is for foes outside the opponent registry, e.g. story road foes.
  const foe = opponent ?? getOpponent(opponentId);
  const s = profile.stats;
  const key = { win: "wins", loss: "losses", draw: "draws" }[result];
  const record = s.byOpponent[opponentId] ?? emptyRecord();
  const firstWin = result === "win" && !forfeit && record.wins === 0;

  const plain = matchRewards(result, opponentId, { forfeit, opponent: foe });
  const factor = stakes > 1 ? (result === "win" ? stakes : result === "loss" ? 1 / stakes : 1) : 1;
  const base = { ...plain, shards: Math.round(plain.shards * factor), xp: Math.round(plain.xp * factor) };
  const essence = essenceForMatch(result, foe, { forfeit });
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
    ...(stakes > 1 ? { stakes } : {}),
  };

  const next = {
    ...profile,
    xp,
    shards: profile.shards + shardsGained,
    freePacks: profile.freePacks + levelUp.packs,
    stats,
    history: [entry, ...profile.history].slice(0, HISTORY_LENGTH),
  };
  return {
    profile: addEssence(next, essence),
    reward: { shards: base.shards, xp: xpGained, essence, firstWin, levelBefore, levelAfter, levelUp, stakes },
  };
}
