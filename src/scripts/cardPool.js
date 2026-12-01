import cards from "../cards.json";

export const CARDS = cards;
export const CARD_BY_ID = Object.fromEntries(cards.map((card) => [card.id, card]));

export const RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
export const TYPE_ORDER = ["Attack", "Defend", "Heal"];
export const ELEMENT_ORDER = ["Fire", "Water", "Earth", "Air"];

// Max copies of one card in a deck (and in a collection).
export const COPY_LIMITS = { Common: 3, Uncommon: 3, Rare: 2, Epic: 2, Legendary: 1 };

export const RARITY_COLORS = {
  Common: "#9ca3af",
  Uncommon: "#4ade80",
  Rare: "#60a5fa",
  Epic: "#c084fc",
  Legendary: "#facc15",
};

export function getCard(id) {
  return CARD_BY_ID[id] ?? null;
}

export function copyLimit(card) {
  return COPY_LIMITS[card.rarity] ?? 1;
}

const SORTERS = {
  element: (a, b) =>
    ELEMENT_ORDER.indexOf(a.element) - ELEMENT_ORDER.indexOf(b.element) ||
    TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type) ||
    a.cost - b.cost,
  cost: (a, b) => a.cost - b.cost || b.value - a.value,
  rarity: (a, b) =>
    RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity) || a.cost - b.cost,
  value: (a, b) => b.value - a.value,
  name: (a, b) => a.name.localeCompare(b.name),
};

export const SORT_OPTIONS = Object.keys(SORTERS);

/**
 * Filters and sorts cards.
 * filters: { search, element, type, rarity, sort } — empty values mean "any".
 */
export function queryCards(list, { search = "", element = "", type = "", rarity = "", sort = "element" } = {}) {
  const needle = search.trim().toLowerCase();
  return list
    .filter(
      (card) =>
        (!element || card.element === element) &&
        (!type || card.type === type) &&
        (!rarity || card.rarity === rarity) &&
        (!needle ||
          card.name.toLowerCase().includes(needle) ||
          card.special?.type.includes(needle))
    )
    .sort(SORTERS[sort] ?? SORTERS.element);
}
