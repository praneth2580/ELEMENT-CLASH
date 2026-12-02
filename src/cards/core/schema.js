// Card definition schema (version 2). A definition has four independent
// layers — identity, gameplay, visual, and (kept OUTSIDE the definition, per
// player) progression:
//
// {
//   schemaVersion: 2,
//   // identity
//   id, name, description, family, subtype, element, rarity, faction, tags,
//   origin: "legacy" | "base" | "custom" | "fusion",
//   // gameplay
//   stats: { [attributeKey]: value },   // only attributes the family uses
//   abilities: [ability | { ref }],
//   battle?: { ...legacy duel card }     // present only on duel-ready cards
//   // visual (never affects gameplay)
//   visual: { art: { scene, emblem, seed }, artPosition: { x, y, scale },
//             frame, background, variant, finish },
//   // optional
//   evolution?: { awakenedAbility },
//   meta?: { status, createdAt, updatedAt, fusion }
// }

import { FACTION_FOR_ELEMENT } from "../data/factions";
import { FAMILIES, defaultStats } from "../types/families";

export const CARD_SCHEMA_VERSION = 2;

export const FRAME_STYLES = ["element", "gilded", "obsidian", "silver", "bronze"];
export const BACKGROUND_STYLES = ["element", "night", "dawn", "abyss", "parchment"];
export const VISUAL_VARIANTS = ["standard", "full-art", "alternate"];
export const FINISH_OVERRIDES = ["auto", "matte", "metallic", "foil", "prismatic"];
export const ART_SCENES = ["Fire", "Water", "Earth", "Air", "Neutral"];

export function defaultVisual(card) {
  return {
    art: { scene: card.element ?? "Neutral", emblem: "auto", seed: card.id ?? "card" },
    artPosition: { x: 0, y: 0, scale: 1 },
    frame: "element",
    background: "element",
    variant: "standard",
    finish: "auto",
  };
}

const slug = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 48);

let counter = 0;
/** Stable, unique id for a new custom card. */
export function newCardId(name = "card") {
  return `custom-${slug(name) || "card"}-${Date.now().toString(36)}${(counter++).toString(36)}`;
}

/** A fresh custom card with sensible defaults for its family. */
export function createCard({ family = "Spell", subtype, element = "Fire", rarity = "Common", name = "Untitled Card" } = {}) {
  const fam = FAMILIES[family] ?? FAMILIES.Spell;
  const sub = subtype && fam.subtypes.includes(subtype) ? subtype : fam.subtypes[0];
  const id = newCardId(name);
  const card = {
    schemaVersion: CARD_SCHEMA_VERSION,
    id,
    name,
    description: "",
    family: fam.id,
    subtype: sub,
    element,
    rarity,
    faction: FACTION_FOR_ELEMENT[element] ?? "Unaligned",
    tags: [],
    origin: "custom",
    stats: defaultStats(fam.id, sub),
    abilities: [],
  };
  card.visual = defaultVisual(card);
  return card;
}

/** Deep freeze, so base definitions can never be mutated by player data. */
export function deepFreeze(obj) {
  if (obj && typeof obj === "object" && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const value of Object.values(obj)) deepFreeze(value);
  }
  return obj;
}

export const cloneCard = (card) => JSON.parse(JSON.stringify(card));
