// Factions are identity only (lore, filtering). They carry no gameplay.
export const FACTIONS = {
  Emberforged: { id: "Emberforged", element: "Fire", motto: "What burns, endures." },
  Tidebound: { id: "Tidebound", element: "Water", motto: "Every shore is reached in time." },
  "Root Covenant": { id: "Root Covenant", element: "Earth", motto: "Stand. Hold. Grow." },
  Skyborne: { id: "Skyborne", element: "Air", motto: "Never where the blow lands." },
  "Iron Concord": { id: "Iron Concord", element: "Neutral", motto: "Balance before glory." },
  Unaligned: { id: "Unaligned", element: null, motto: "Bound to no banner." },
};

export const FACTION_IDS = Object.keys(FACTIONS);

/** Default faction for an element (used for migrated cards that had none). */
export const FACTION_FOR_ELEMENT = {
  Fire: "Emberforged",
  Water: "Tidebound",
  Earth: "Root Covenant",
  Air: "Skyborne",
  Neutral: "Iron Concord",
};
