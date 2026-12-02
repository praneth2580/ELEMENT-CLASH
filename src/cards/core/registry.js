// Card registry: the 100 original duel cards (migrated from cards.json, ids
// unchanged) plus the predefined cards of the new families. Base definitions
// are deep-frozen; player designs and fusions live in the profile and are
// merged in per lookup with withCustom().

import legacyCards from "../../cards.json";
import { PREDEFINED_CARDS } from "../data/predefined";
import { RARITY_IDS, RARITIES } from "../rarities/rarities";
import { fromLegacy } from "./legacy";
import { migrateCard } from "./migrate";
import { defaultVisual, deepFreeze } from "./schema";

function numbered(list) {
  return list.map((def, i) => ({
    ...def,
    collectionNumber: i + 1,
    visual: def.visual ?? defaultVisual(def),
  }));
}

export const BASE_CARDS = deepFreeze(numbered([...legacyCards.map((c) => fromLegacy(c)), ...PREDEFINED_CARDS.map(migrateCard)]));
export const BASE_TOTAL = BASE_CARDS.length;
const BASE_BY_ID = Object.fromEntries(BASE_CARDS.map((c) => [c.id, c]));

export function getBaseCard(id) {
  return BASE_BY_ID[id] ?? null;
}

/** Lookup across base cards and a profile's custom cards. */
export function withCustom(customCards = []) {
  const custom = Object.fromEntries(customCards.map((c) => [c.id, c]));
  return {
    get: (id) => BASE_BY_ID[id] ?? custom[id] ?? null,
    all: () => [...BASE_CARDS, ...customCards],
    base: () => BASE_CARDS,
    custom: () => customCards,
  };
}

/** "EC 012/130" for base cards, "CU-XXXX" for custom ones. */
export function collectionCode(def) {
  if (!def) return "";
  if (def.collectionNumber) return `EC ${String(def.collectionNumber).padStart(3, "0")}/${BASE_TOTAL}`;
  const tail = def.id.replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase();
  return `${def.origin === "fusion" ? "FU" : "CU"}-${tail}`;
}

export const copyLimitFor = (def) => RARITIES[def?.rarity]?.copyLimit ?? 1;
export { RARITY_IDS };
