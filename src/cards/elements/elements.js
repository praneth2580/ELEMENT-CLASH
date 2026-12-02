// Elemental GAMEPLAY definitions: identities, strengths, weaknesses,
// resistances and ability associations. Colours, textures and art live in
// ../themes/elementThemes.js — nothing here is visual.

import { BEATS } from "../../scripts/rules";

export const ELEMENT_IDS = ["Fire", "Water", "Earth", "Air", "Neutral"];

/** The four elements the duel engine resolves (Neutral has no advantage either way). */
export const BATTLE_ELEMENTS = ["Fire", "Water", "Earth", "Air"];

const strongAgainst = (el) => (BEATS[el] ? [BEATS[el]] : []);
const weakAgainst = (el) => Object.keys(BEATS).filter((k) => BEATS[k] === el);

export const ELEMENTS = {
  Fire: {
    id: "Fire",
    name: "Fire",
    identity: "Aggression, burn, explosions, destruction and damage amplification.",
    keywords: ["Aggression", "Burn", "Explosion", "Amplify"],
    abilityAssociations: ["damage", "burn", "buff"],
  },
  Water: {
    id: "Water",
    name: "Water",
    identity: "Adaptation, healing, freezing, cleansing and control.",
    keywords: ["Adapt", "Heal", "Freeze", "Cleanse"],
    abilityAssociations: ["healing", "freeze", "cleanse"],
  },
  Earth: {
    id: "Earth",
    name: "Earth",
    identity: "Endurance, armour, fortification, protection and stability.",
    keywords: ["Endure", "Armour", "Fortify", "Protect"],
    abilityAssociations: ["shield", "root", "reflect"],
  },
  Air: {
    id: "Air",
    name: "Air",
    identity: "Agility, speed, evasion, displacement and chain attacks.",
    keywords: ["Agility", "Evasion", "Displace", "Chain"],
    abilityAssociations: ["damage", "stun", "debuff"],
  },
  Neutral: {
    id: "Neutral",
    name: "Neutral",
    identity: "Universal abilities, balanced attributes and non-elemental effects.",
    keywords: ["Balance", "Universal"],
    abilityAssociations: ["shield", "healing", "cleanse"],
  },
};

for (const el of ELEMENT_IDS) {
  ELEMENTS[el].strongAgainst = strongAgainst(el);
  ELEMENTS[el].weakAgainst = weakAgainst(el);
}

/**
 * Resistance modifiers (fraction of incoming elemental damage removed;
 * negative = extra damage taken). Derived from the strength cycle so the
 * two can never disagree: +20% vs own element, −25% vs the element that
 * beats it, +10% vs the element it beats.
 */
export const RESISTANCE_RULES = { same: 0.2, weakTo: -0.25, strongVs: 0.1 };

export function resistanceModifiers(element) {
  const out = {};
  for (const other of BATTLE_ELEMENTS) {
    if (element === "Neutral") out[other] = 0;
    else if (other === element) out[other] = RESISTANCE_RULES.same;
    else if (ELEMENTS[element].weakAgainst.includes(other)) out[other] = RESISTANCE_RULES.weakTo;
    else if (ELEMENTS[element].strongAgainst.includes(other)) out[other] = RESISTANCE_RULES.strongVs;
    else out[other] = 0;
  }
  return out;
}

export const isElement = (el) => ELEMENT_IDS.includes(el);
