// Battlefields: every duel is fought somewhere, and the place bends one rule
// (the idea of Marvel Snap's locations). A Field card played in a duel lays a
// second rule over the battlefield for a few rounds.
//
// A rule is a plain object; the duel reads the merged rules of the
// battlefield and the active Field card (see combineRules) wherever they
// apply:
//
//   elementBonus { Fire: 3 }  cards of that element are worth that much more (damage, shield, healing)
//   attackPct / healPct       all damage / healing changed by that percentage
//   healBonus                 flat extra healing
//   extraDraw                 cards drawn at the end of each turn on top of refilling the hand
//   shieldKeep                shield doesn't wear off between turns
//   firstCardDiscount         the first card each turn costs this much less
//   noStance                  elements are never strong or weak
//   turnAura / maxAura        extra aura each turn / a higher aura cap
//   fatigueStart              the round fatigue starts
//   burstRate                 multiplier on Ascension meter charge
//   noBleed                   the burst never bleeds
//   burnOpponent              (Field cards) the player's opponent takes this at the start of each of their turns

import { seededRandom } from "./cardFactory";

export const ARENAS = {
  caldera: {
    name: "Molten Caldera",
    element: "Fire",
    icon: "fire",
    text: "Fire cards are worth 3 more. Water cards are worth 2 less.",
    rule: { elementBonus: { Fire: 3, Water: -2 } },
  },
  grotto: {
    name: "Tidepool Grotto",
    element: "Water",
    icon: "water",
    text: "Everyone draws an extra card at the end of each turn.",
    rule: { extraDraw: 1 },
  },
  stonehold: {
    name: "Stonehold Pass",
    element: "Earth",
    icon: "earth",
    text: "Shields don't wear off between turns.",
    rule: { shieldKeep: true },
  },
  galespire: {
    name: "Galespire Heights",
    element: "Air",
    icon: "air",
    text: "The first card each turn costs 1 less.",
    rule: { firstCardDiscount: 1 },
  },
  grove: {
    name: "Still Grove",
    element: "Neutral",
    icon: "neutral",
    text: "No stances: elements are never strong or weak here.",
    rule: { noStance: true },
  },
  nexus: {
    name: "Ley Nexus",
    element: "Neutral",
    icon: "aura",
    text: "+1 aura every turn, and aura builds up to 8.",
    rule: { turnAura: 1, maxAura: 8 },
  },
  bloodmoon: {
    name: "Blood Moon",
    element: "Fire",
    icon: "skull",
    text: "Attacks deal 25% more. Healing is halved.",
    rule: { attackPct: 25, healPct: -50 },
  },
  scar: {
    name: "Rift Scar",
    element: "Neutral",
    icon: "warning",
    text: "Fatigue starts in round 4.",
    rule: { fatigueStart: 4 },
  },
  wellspring: {
    name: "Wellspring",
    element: "Water",
    icon: "sparkle",
    text: "Ascension meters charge twice as fast.",
    rule: { burstRate: 2 },
  },
  shrine: {
    name: "Moonlit Shrine",
    element: "Air",
    icon: "heart",
    text: "Healing restores 50% more, and Ascension meters never bleed.",
    rule: { healPct: 50, noBleed: true },
  },
};

export const ARENA_IDS = Object.keys(ARENAS);

/** A battlefield for a duel: random, or seeded (Rift depths, story beats) so it's the same every time. */
export function pickArena(seed) {
  const r = seed === undefined ? Math.random : seededRandom(seed);
  return ARENA_IDS[Math.floor(r() * ARENA_IDS.length)];
}

/** Several rules as one: numbers add up, flags combine, element bonuses merge. */
export function combineRules(...rules) {
  const out = { elementBonus: {} };
  for (const rule of rules) {
    if (!rule) continue;
    for (const [key, value] of Object.entries(rule)) {
      if (key === "elementBonus") {
        for (const [el, n] of Object.entries(value)) out.elementBonus[el] = (out.elementBonus[el] ?? 0) + n;
      } else if (key === "burstRate") out.burstRate = (out.burstRate ?? 1) * value;
      else if (key === "maxAura") out.maxAura = Math.max(out.maxAura ?? 0, value);
      else if (key === "fatigueStart") out.fatigueStart = Math.min(out.fatigueStart ?? Infinity, value);
      else if (typeof value === "number") out[key] = (out[key] ?? 0) + value;
      else out[key] = out[key] || value;
    }
  }
  return out;
}

export const NO_RULES = Object.freeze(combineRules());
