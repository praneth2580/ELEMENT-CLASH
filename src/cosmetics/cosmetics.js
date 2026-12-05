// Card backs and deck covers. Every design comes as both: a card back (the
// face-down side, seen on the opponent's hand and your draw pile) and a deck
// cover (the deck box shown in the deck list and match setup). Each deck picks
// its own back and cover from the designs the player has unlocked.
//
// Designs are earned, never bought, and are worked out from progress the save
// already keeps (story chapters, rival wins, level, the Rift, the collection),
// so nothing new is stored except the choice on each deck.
//
//   classic — every duelist starts with it
//   kingdom — one per faction: Emberforged, Tidebound, Root Covenant, Skyborne, Iron Concord
//   special — earned by feats: the Rift, a win streak, the collection, the top level
//   legend  — Nyx and the Elemental Sovereign: beat them to take their colours

import { levelForXp } from "../scripts/journey";

// Palette keys, used by the art (see art.jsx):
//   body  — the dark body under the pattern      lattice — the pattern's two tones
//   frame — the inner frame line                  pip     — corner pips and trim
//   gem   — the medallion's face (and its lighter top)    rays — the cover's sunburst
//   emblem — the emblem drawn on the medallion    pattern — the back's texture
export const COSMETICS = [
  {
    id: "classic",
    name: "Classic",
    group: "classic",
    tagline: "The four elements, turning as one.",
    emblem: "pinwheel",
    pattern: "diamond",
    palette: { body: "#0b1b45", lattice: ["#15306a", "#1a3876"], frame: "#0b1b45", pip: "#fac602", gem: ["#0b58c2", "#1f86ff"], rays: "#1f86ff" },
    unlock: { text: "Every duelist starts with it." },
  },

  // ---- the kingdoms (factions in cards' lore) -------------------------------------
  {
    id: "ember",
    name: "Emberforged",
    group: "kingdom",
    element: "Fire",
    tagline: "What burns, endures.",
    emblem: "flame",
    pattern: "diamond",
    palette: { body: "#4a0d06", lattice: ["#7a1a0b", "#8f230f"], frame: "#2a0603", pip: "#fac602", gem: ["#c2370b", "#ff6a1a"], rays: "#ff8a2a" },
    unlock: { text: "Finish chapter 1 of the story, Sparks (the Ember Court).", chapter: "fire" },
  },
  {
    id: "tide",
    name: "Tidebound",
    group: "kingdom",
    element: "Water",
    tagline: "Every shore is reached in time.",
    emblem: "wave",
    pattern: "scales",
    palette: { body: "#06204d", lattice: ["#0b3a7a", "#0f4a94"], frame: "#03122e", pip: "#7fe3ff", gem: ["#0b58c2", "#1e88ff"], rays: "#3db0ff" },
    unlock: { text: "Finish chapter 2 of the story, Tides (the Drowned Coast).", chapter: "water" },
  },
  {
    id: "root",
    name: "Root Covenant",
    group: "kingdom",
    element: "Earth",
    tagline: "Stand. Hold. Grow.",
    emblem: "mountain",
    pattern: "hex",
    palette: { body: "#173307", lattice: ["#24520c", "#2c6210"], frame: "#0c1d03", pip: "#fac602", gem: ["#2f9a06", "#53ce17"], rays: "#8fe04f" },
    unlock: { text: "Finish chapter 3 of the story, Stone (the High Pass).", chapter: "earth" },
  },
  {
    id: "sky",
    name: "Skyborne",
    group: "kingdom",
    element: "Air",
    tagline: "Never where the blow lands.",
    emblem: "wind",
    pattern: "chevron",
    palette: { body: "#0a3550", lattice: ["#11577a", "#156a91"], frame: "#052033", pip: "#ffffff", gem: ["#109ec4", "#3dd8f5"], rays: "#9cefff" },
    unlock: { text: "Finish chapter 4 of the story, Storm (the Summit).", chapter: "air" },
  },
  {
    id: "iron",
    name: "Iron Concord",
    group: "kingdom",
    element: "Neutral",
    tagline: "Balance before glory.",
    emblem: "scales",
    pattern: "rivets",
    palette: { body: "#2b2a33", lattice: ["#45434f", "#514e5c"], frame: "#17161c", pip: "#e2c46c", gem: ["#8a7f6c", "#c3b8a5"], rays: "#d9cfbd" },
    unlock: { text: "Reach level 5.", level: 5 },
  },

  // ---- earned by feats ------------------------------------------------------------
  {
    id: "rift",
    name: "Riftwalker",
    group: "special",
    tagline: "What climbs out of the dark, climbs back in.",
    emblem: "rift",
    pattern: "cracks",
    palette: { body: "#14061f", lattice: ["#2a0f42", "#331452"], frame: "#08020e", pip: "#5ef2ff", gem: ["#6d28d9", "#a855f7"], rays: "#5ef2ff" },
    unlock: { text: "Clear depth 10 of the Rift.", riftDepth: 10 },
  },
  {
    id: "streak",
    name: "Thunderstreak",
    group: "special",
    tagline: "Five wins. No breath between.",
    emblem: "bolt",
    pattern: "chevron",
    palette: { body: "#3a2400", lattice: ["#5c3a00", "#6e4600"], frame: "#1f1300", pip: "#ffffff", gem: ["#d48a00", "#fac602"], rays: "#ffe066" },
    unlock: { text: "Win 5 duels in a row.", streak: 5 },
  },
  {
    id: "collector",
    name: "Gemkeeper",
    group: "special",
    tagline: "One of everything, and a spare.",
    emblem: "gem",
    pattern: "diamond",
    palette: { body: "#3d0a2c", lattice: ["#5e1245", "#701753"], frame: "#20051a", pip: "#7fe3ff", gem: ["#c0267f", "#ff4fae"], rays: "#ff9ad1" },
    unlock: { text: "Own 80 different cards.", owned: 80 },
  },
  {
    id: "champion",
    name: "Champion",
    group: "special",
    tagline: "The top of the road. For now.",
    emblem: "star",
    pattern: "sunburst",
    palette: { body: "#0b1b45", lattice: ["#14306e", "#1a3a80"], frame: "#050d24", pip: "#fac602", gem: ["#d48a00", "#fac602"], rays: "#ffe066" },
    unlock: { text: "Reach level 15.", level: 15 },
  },

  // ---- the legends ----------------------------------------------------------------
  {
    id: "nyx",
    name: "Void of Nyx",
    group: "legend",
    tagline: "She has already seen your hand.",
    emblem: "eye",
    pattern: "stars",
    palette: { body: "#0b0716", lattice: ["#140c26", "#1b1033"], frame: "#050309", pip: "#c084fc", gem: ["#4c1d95", "#7c3aed"], rays: "#c084fc" },
    unlock: { text: "Defeat Nyx, the Void Archmage.", beat: "nyx" },
  },
  {
    id: "sovereign",
    name: "Sovereign's Crown",
    group: "legend",
    tagline: "Fire. Water. Earth. Air. All of them.",
    emblem: "crown",
    pattern: "filigree",
    palette: { body: "#0c0d12", lattice: ["#1a1b22", "#22232c"], frame: "#050507", pip: "#fde68a", gem: ["#a8862e", "#e2c46c"], rays: "#fde68a" },
    unlock: { text: "Defeat the Elemental Sovereign.", beat: "sovereign" },
  },
];

export const COSMETIC_BY_ID = Object.fromEntries(COSMETICS.map((c) => [c.id, c]));
export const DEFAULT_COSMETIC = "classic";

export const COSMETIC_GROUPS = [
  { id: "classic", label: "Classic" },
  { id: "kingdom", label: "Kingdoms" },
  { id: "special", label: "Feats" },
  { id: "legend", label: "Legends" },
];

export const isCosmeticId = (id) => typeof id === "string" && Object.hasOwn(COSMETIC_BY_ID, id);

/** The design for an id, or Classic for anything unknown. */
export const getCosmetic = (id) => COSMETIC_BY_ID[id] ?? COSMETIC_BY_ID[DEFAULT_COSMETIC];

const distinctOwned = (profile) => Object.values(profile.collection ?? {}).filter((n) => n > 0).length;

/**
 * How far the player is towards a design: { have, need } for designs with a
 * number to reach (level, Rift depth, streak, collection), or { done } for the rest.
 */
export function cosmeticProgress(profile, id) {
  const u = getCosmetic(id).unlock;
  if (u.level) return { have: Math.min(levelForXp(profile.xp ?? 0), u.level), need: u.level };
  if (u.riftDepth) return { have: Math.min(profile.rift?.best ?? 0, u.riftDepth), need: u.riftDepth };
  if (u.streak) return { have: Math.min(profile.stats?.bestStreak ?? 0, u.streak), need: u.streak };
  if (u.owned) return { have: Math.min(distinctOwned(profile), u.owned), need: u.owned };
  if (u.chapter) return { done: Boolean(profile.story?.completed?.includes(u.chapter)) };
  if (u.beat) return { done: (profile.stats?.byOpponent?.[u.beat]?.wins ?? 0) > 0 };
  return { done: true };
}

export function isCosmeticUnlocked(profile, id) {
  const p = cosmeticProgress(profile, id);
  return "done" in p ? p.done : p.have >= p.need;
}

/** Ids of every design the player has unlocked, in catalogue order. */
export function unlockedCosmetics(profile) {
  return COSMETICS.filter((c) => isCosmeticUnlocked(profile, c.id)).map((c) => c.id);
}

/** A deck's card back and cover (Classic unless it picked another). */
export const deckBack = (deck) => getCosmetic(deck?.back);
export const deckCover = (deck) => getCosmetic(deck?.cover);

/** Stored deck fields for a back / cover choice: only real, non-default picks are kept. */
export function sanitizeDeckLook(deck) {
  return {
    ...(isCosmeticId(deck?.back) && deck.back !== DEFAULT_COSMETIC ? { back: deck.back } : {}),
    ...(isCosmeticId(deck?.cover) && deck.cover !== DEFAULT_COSMETIC ? { cover: deck.cover } : {}),
  };
}

const KINGDOM_FOR_ELEMENT = { Fire: "ember", Water: "tide", Earth: "root", Air: "sky", Neutral: "iron" };

/**
 * The card back an opponent plays with: Nyx and the Sovereign bring their own,
 * Rift foes play the Rift's, everyone else their first element's kingdom.
 */
export function backForOpponent(opponent, { rift = false } = {}) {
  if (opponent && isCosmeticId(opponent.cardBack)) return opponent.cardBack;
  if (opponent?.id === "nyx" || opponent?.id === "sovereign") return opponent.id;
  if (rift) return "rift";
  return KINGDOM_FOR_ELEMENT[opponent?.elements?.[0]] ?? DEFAULT_COSMETIC;
}
