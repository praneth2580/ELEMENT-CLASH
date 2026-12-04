import cards from "../cards.json";
import { DUEL_TYPES } from "../cards/data/duelSpecs";
import { PREDEFINED_CARDS } from "../cards/data/predefined";

/**
 * The duel record of a board card (a unit, equipment, relic, field, trap or
 * one of the newer spells): the flat shape the engine plays, built from its
 * duel spec. Spells that deal damage play as attacks, shields as defends.
 */
export function battleFromDef(def) {
  const spec = def?.duel;
  if (!spec) return null;
  let type = DUEL_TYPES[spec.kind];
  let value = spec.attack ?? spec.damage ?? spec.shield ?? 0;
  if (spec.kind === "spell" && spec.damage) type = "Attack";
  else if (spec.kind === "spell" && spec.shield) type = "Defend";
  if (spec.kind === "unit") value = spec.attack;
  return { id: def.id, name: def.name, element: def.element, rarity: def.rarity, type, cost: spec.cost, value, text: spec.text, board: spec };
}

export const BOARD_CARDS = PREDEFINED_CARDS.map(battleFromDef).filter(Boolean);
export const CARDS = [...cards, ...BOARD_CARDS];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((card) => [card.id, card]));

export const RARITY_ORDER = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
export const TYPE_ORDER = ["Attack", "Defend", "Heal", "Unit", "Spell", "Equipment", "Relic", "Field", "Trap"];
/** Cards that stay in play (or lie in wait) instead of resolving once. */
export const BOARD_TYPES = ["Unit", "Equipment", "Relic", "Field", "Trap"];
export const ELEMENT_ORDER = ["Fire", "Water", "Earth", "Air"];

// Max copies of one card in a deck (and in a collection).
export const COPY_LIMITS = { Common: 3, Uncommon: 3, Rare: 2, Epic: 2, Legendary: 1, Mythic: 1 };

export const RARITY_COLORS = {
  Common: "#9ca3af",
  Uncommon: "#4ade80",
  Rare: "#60a5fa",
  Epic: "#c084fc",
  Legendary: "#facc15",
  Mythic: "#fb7185",
  Ascendant: "#f0abfc", // above Mythic: a card ascended in a duel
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
