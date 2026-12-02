// Filtering, sorting and completion stats for the card collection.
// Pure functions over registry definitions + the player's profile.

import { effectiveCard, getProgress } from "../../cards/progression/cardProgression";
import { copyLimitFor } from "../../cards/core/registry";
import { isDuelReady } from "../../cards/core/legacy";
import { ELEMENT_IDS } from "../../cards/elements/elements";
import { RARITY_IDS, rarityOrder } from "../../cards/rarities/rarities";
import { FAMILY_IDS } from "../../cards/types/families";
import { cardPower } from "../../cards/validation/validateCard";

export const EMPTY_COLLECTION_FILTERS = {
  search: "",
  element: "",
  family: "",
  subtype: "",
  rarity: "",
  minLevel: 0,
  ownership: "all", // all | owned | missing | favourites | duel
  sort: "collection",
};

export const OWNERSHIP_OPTIONS = {
  all: "All",
  owned: "Owned",
  missing: "Missing",
  favourites: "Favourites",
  duel: "Duel-ready",
};

export const SORTS = {
  collection: "Collection no.",
  power: "Power",
  rarity: "Rarity",
  name: "Name",
  level: "Level",
  element: "Element",
};

function searchable(def) {
  const abilityText = (def.abilities ?? []).map((a) => `${a.name ?? a.ref ?? ""}`).join(" ");
  return `${def.name} ${def.family} ${def.subtype} ${def.element} ${def.rarity} ${def.faction} ${(def.tags ?? []).join(" ")} ${abilityText}`.toLowerCase();
}

/**
 * Returns rows { def, card (effective), progress, owned, limit, favourite }
 * matching the filters, sorted.
 */
export function queryCollection(defs, profile, filters = EMPTY_COLLECTION_FILTERS) {
  const needle = filters.search.trim().toLowerCase();
  const favs = new Set(profile.favourites ?? []);
  const rows = [];
  for (const def of defs) {
    if (def.origin === "custom") continue; // workshop designs live in the workshop
    const owned = profile.collection?.[def.id] || 0;
    const progress = getProgress(profile, def.id);
    if (filters.element && def.element !== filters.element) continue;
    if (filters.family && def.family !== filters.family) continue;
    if (filters.subtype && def.subtype !== filters.subtype) continue;
    if (filters.rarity && def.rarity !== filters.rarity) continue;
    if (filters.minLevel && (!owned || progress.level < filters.minLevel)) continue;
    if (filters.ownership === "owned" && !owned) continue;
    if (filters.ownership === "missing" && owned) continue;
    if (filters.ownership === "favourites" && !favs.has(def.id)) continue;
    if (filters.ownership === "duel" && !isDuelReady(def)) continue;
    if (needle && !searchable(def).includes(needle)) continue;
    rows.push({
      def,
      card: owned ? effectiveCard(def, progress) : def,
      progress,
      owned,
      limit: copyLimitFor(def),
      favourite: favs.has(def.id),
    });
  }
  const by = {
    collection: (a, b) => (a.def.collectionNumber ?? 9999) - (b.def.collectionNumber ?? 9999) || a.def.name.localeCompare(b.def.name),
    power: (a, b) => cardPower(b.card) - cardPower(a.card) || a.def.name.localeCompare(b.def.name),
    rarity: (a, b) => rarityOrder(b.def.rarity) - rarityOrder(a.def.rarity) || a.def.name.localeCompare(b.def.name),
    name: (a, b) => a.def.name.localeCompare(b.def.name),
    level: (a, b) => (b.owned ? b.progress.level : 0) - (a.owned ? a.progress.level : 0) || a.def.name.localeCompare(b.def.name),
    element: (a, b) => ELEMENT_IDS.indexOf(a.def.element) - ELEMENT_IDS.indexOf(b.def.element) || FAMILY_IDS.indexOf(a.def.family) - FAMILY_IDS.indexOf(b.def.family),
  };
  return rows.sort(by[filters.sort] ?? by.collection);
}

/** Completion: overall, by rarity and by family (unique cards owned / total). */
export function completionStats(defs, profile) {
  const collectible = defs.filter((d) => d.origin !== "custom" && d.origin !== "fusion");
  const owned = (d) => (profile.collection?.[d.id] || 0) > 0;
  const tally = (list) => ({ have: list.filter(owned).length, total: list.length });
  return {
    overall: tally(collectible),
    byRarity: RARITY_IDS.map((r) => ({ id: r, ...tally(collectible.filter((d) => d.rarity === r)) })).filter((x) => x.total > 0),
    byFamily: FAMILY_IDS.map((f) => ({ id: f, ...tally(collectible.filter((d) => d.family === f)) })),
    copies: Object.values(profile.collection ?? {}).reduce((a, b) => a + b, 0),
    duplicates: Object.entries(profile.collection ?? {}).filter(([, n]) => n > 1).length,
  };
}
