// Rarity is COSMETIC and COLLECTIBLE. It controls frames, finishes,
// animation eligibility and how many copies you may own — never a card's
// statistics. Balance is handled by ../validation/balance.js instead.
//
// The five original rarities keep the copy limits the deck rules already use
// (scripts/cardPool.js COPY_LIMITS); Mythic is new and collection-only.

export const RARITY_IDS = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"];

export const RARITIES = {
  Common: { id: "Common", order: 0, code: "C", copyLimit: 3, animated: false, collectibility: "Standard" },
  Uncommon: { id: "Uncommon", order: 1, code: "U", copyLimit: 3, animated: false, collectibility: "Standard" },
  Rare: { id: "Rare", order: 2, code: "R", copyLimit: 2, animated: false, collectibility: "Sought-after" },
  Epic: { id: "Epic", order: 3, code: "E", copyLimit: 2, animated: true, collectibility: "Prized" },
  Legendary: { id: "Legendary", order: 4, code: "L", copyLimit: 1, animated: true, collectibility: "Unique" },
  Mythic: { id: "Mythic", order: 5, code: "M", copyLimit: 1, animated: true, collectibility: "One of a kind" },
};

/** Shards to craft a copy, and refunded for a salvaged copy (collection economy, not power). */
export const RARITY_ECONOMY = {
  Common: { craft: 30, salvage: 5 },
  Uncommon: { craft: 60, salvage: 10 },
  Rare: { craft: 120, salvage: 25 },
  Epic: { craft: 240, salvage: 50 },
  Legendary: { craft: 480, salvage: 100 },
  Mythic: { craft: 960, salvage: 200 },
};

export const isRarity = (r) => RARITY_IDS.includes(r);
export const rarityOrder = (r) => RARITIES[r]?.order ?? -1;
export const nextRarity = (r) => RARITY_IDS[Math.min(RARITY_IDS.length - 1, rarityOrder(r) + 1)];
