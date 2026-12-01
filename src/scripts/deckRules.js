import { CARDS, copyLimit, getCard } from "./cardPool";
import { BEATS, DECK_COMPOSITION } from "./rules";

export const DECK_SIZE = 20;
export const MIN_ATTACKS = 6;
export const MAX_DECKS = 12;

/** { cardId: count } for a list of card ids. */
export function countCopies(ids) {
  const counts = {};
  for (const id of ids) counts[id] = (counts[id] || 0) + 1;
  return counts;
}

/**
 * Checks a deck (list of card ids) against the deck-building rules.
 * If a collection ({ cardId: owned }) is given, also checks ownership.
 */
export function validateDeck(ids, collection) {
  const errors = [];
  const counts = countCopies(ids);

  if (ids.length !== DECK_SIZE) {
    errors.push(
      ids.length < DECK_SIZE
        ? `Add ${DECK_SIZE - ids.length} more card${DECK_SIZE - ids.length === 1 ? "" : "s"} (${ids.length}/${DECK_SIZE}).`
        : `Remove ${ids.length - DECK_SIZE} card${ids.length - DECK_SIZE === 1 ? "" : "s"} (${ids.length}/${DECK_SIZE}).`
    );
  }

  const attacks = ids.filter((id) => getCard(id)?.type === "Attack").length;
  if (attacks < MIN_ATTACKS) {
    errors.push(`Needs at least ${MIN_ATTACKS} Attack cards (has ${attacks}).`);
  }

  for (const [id, count] of Object.entries(counts)) {
    const card = getCard(id);
    if (!card) {
      errors.push(`Unknown card "${id}".`);
      continue;
    }
    if (count > copyLimit(card)) {
      errors.push(`${card.name}: max ${copyLimit(card)} cop${copyLimit(card) === 1 ? "y" : "ies"} (${card.rarity}).`);
    }
    if (collection && count > (collection[id] || 0)) {
      errors.push(`${card.name}: you only own ${collection[id] || 0}.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

/** Whether one more copy of `card` can go into the deck. */
export function canAddCard(ids, card, collection) {
  const inDeck = ids.filter((id) => id === card.id).length;
  if (ids.length >= DECK_SIZE) return { ok: false, reason: "Deck is full" };
  if (inDeck >= copyLimit(card)) return { ok: false, reason: `Max ${copyLimit(card)} per deck` };
  if (collection && inDeck >= (collection[card.id] || 0)) {
    return { ok: false, reason: (collection[card.id] || 0) === 0 ? "Not owned" : "No more copies owned" };
  }
  return { ok: true, reason: "" };
}

/** Counts by type and element, average aura cost, and the most common elements. */
export function deckSummary(ids) {
  const cards = ids.map(getCard).filter(Boolean);
  const types = { Attack: 0, Defend: 0, Heal: 0 };
  const elements = { Fire: 0, Water: 0, Earth: 0, Air: 0 };
  let cost = 0;
  for (const card of cards) {
    types[card.type] += 1;
    elements[card.element] += 1;
    cost += card.cost;
  }
  const mainElements = Object.entries(elements)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([el]) => el);
  return {
    size: cards.length,
    types,
    elements,
    avgCost: cards.length ? cost / cards.length : 0,
    mainElements,
  };
}

/** The element whose attacks are strong against `element`. */
export function counterElement(element) {
  return Object.keys(BEATS).find((el) => BEATS[el] === element);
}

/**
 * Builds a valid deck (list of ids) with DECK_COMPOSITION, favouring
 * `elements`, using only cards from `pool` and respecting copy limits
 * (and the collection, if given). `rarityWeights` ({ Rare: 4, ... }) makes
 * some rarities more likely.
 */
export function buildThemedDeck({
  elements = [],
  pool = CARDS,
  collection,
  composition = DECK_COMPOSITION,
  rarityWeights,
  random = Math.random,
} = {}) {
  const deck = [];
  const counts = {};
  const available = (card) =>
    Math.min(copyLimit(card), collection ? collection[card.id] || 0 : Infinity) - (counts[card.id] || 0);

  for (const [type, wanted] of Object.entries(composition)) {
    for (let i = 0; i < wanted; i++) {
      const options = pool.filter((card) => card.type === type && available(card) > 0);
      if (options.length === 0) break;
      const weights = options.map(
        (card) => (elements.includes(card.element) ? 6 : 1) * (rarityWeights?.[card.rarity] ?? 1)
      );
      let roll = random() * weights.reduce((a, b) => a + b, 0);
      let index = 0;
      while (roll >= weights[index]) roll -= weights[index++];
      const card = options[Math.min(index, options.length - 1)];
      deck.push(card.id);
      counts[card.id] = (counts[card.id] || 0) + 1;
    }
  }
  return deck;
}

/**
 * Fills a partial deck up to DECK_SIZE from the collection, keeping roughly
 * the standard type mix and favouring the deck's existing elements.
 */
export function autoFillDeck(ids, collection, random = Math.random) {
  let remaining = DECK_SIZE - ids.length;
  if (remaining <= 0) return ids;

  const summary = deckSummary(ids);
  const attackTarget = Math.max(MIN_ATTACKS, DECK_COMPOSITION.Attack);
  const attacks = Math.min(remaining, Math.max(0, attackTarget - summary.types.Attack));
  remaining -= attacks;
  const composition = {
    Attack: attacks,
    Defend: Math.ceil(remaining / 2),
    Heal: Math.floor(remaining / 2),
  };

  // Copies still free to add: owned (within the copy limit) minus those already in the deck.
  const inDeck = countCopies(ids);
  const spare = {};
  for (const card of CARDS) {
    const owned = Math.min(collection[card.id] || 0, copyLimit(card));
    spare[card.id] = Math.max(0, owned - (inDeck[card.id] || 0));
  }

  const extra = buildThemedDeck({
    elements: summary.mainElements.slice(0, 2),
    collection: spare,
    composition,
    random,
  });
  for (const id of extra) spare[id] -= 1;

  // Not enough of some type owned? Fill the rest with anything available.
  const result = [...ids, ...extra];
  for (const card of CARDS) {
    while (result.length < DECK_SIZE && spare[card.id] > 0) {
      result.push(card.id);
      spare[card.id] -= 1;
    }
  }
  return result;
}
