// Bridge between the original flat card format (src/cards.json, used by the
// duel engine) and schema v2 definitions. The engine is untouched: duel-ready
// definitions keep their original record in `battle`, and toBattleCard()
// returns exactly that shape.

import { FACTION_FOR_ELEMENT } from "../data/factions";
import { CARD_SCHEMA_VERSION, defaultVisual } from "./schema";

const SUBTYPE_FOR_TYPE = { Attack: "Attack", Defend: "Utility", Heal: "Healing" };
const PRIMARY_FOR_TYPE = { Attack: "damage", Defend: "shield", Heal: "healingPower" };
const EFFECT_TYPE_FOR_TYPE = { Attack: "damage", Defend: "shield", Heal: "healing" };
const TARGET_FOR_TYPE = { Attack: "enemy", Defend: "self", Heal: "self" };

export const primaryStatFor = (battleType) => PRIMARY_FOR_TYPE[battleType];

/** The legacy special as a modular ability (same numbers the engine uses). */
export function specialToAbility(special, cost, cardId) {
  if (!special) return null;
  const base = {
    id: `${cardId}:special`,
    name: special.name,
    trigger: "manual",
    conditions: [],
    modifiers: {},
    auraCost: cost,
    cooldown: 0,
    engine: true, // resolved by the duel engine
  };
  switch (special.type) {
    case "damage-over-time": {
      const duration = Math.max(1, special.duration || 1);
      const perTick = Math.ceil(special.value / duration);
      return { ...base, icon: "burn", target: "enemy", effects: [{ type: "burn", value: perTick, duration }], description: `Burn the foe for ${special.value} damage over ${duration} round${duration > 1 ? "s" : ""}.` };
    }
    case "heal":
      return { ...base, icon: "heart", target: "self", effects: [{ type: "healing", value: special.value }], description: `Heal ${special.value} more HP.` };
    case "block":
      return { ...base, icon: "shield", target: "self", effects: [{ type: "shield", value: special.value }], description: `Block ${special.value} damage from the next hit.` };
    case "buff":
      return { ...base, icon: "buff", target: "self", effects: [{ type: "buff", value: special.value }], description: `Your next attack deals +${special.value}.` };
    case "debuff":
      return { ...base, icon: "debuff", target: "enemy", effects: [{ type: "debuff", value: special.value }], description: `Foe's next attack deals −${special.value}.` };
    default:
      return { ...base, icon: "sparkle", target: "self", effects: [], description: special.name };
  }
}

const MAIN_SENTENCE = {
  Attack: (v) => `Deal ${v} damage.`,
  Defend: (v) => `Gain ${v} shield.`,
  Heal: (v) => `Restore ${v} HP.`,
};

/**
 * Original card → schema v2 definition. `extra` (optional) supplies fields to
 * keep from an existing definition (visual, description, collection number).
 */
export function fromLegacy(card, extra = {}) {
  const primary = PRIMARY_FOR_TYPE[card.type];
  const stats = {
    auraCost: card.cost,
    target: TARGET_FOR_TYPE[card.type],
    effectType: EFFECT_TYPE_FOR_TYPE[card.type],
    [primary]: card.value,
  };
  const special = specialToAbility(card.special, card.cost, card.id);
  const def = {
    schemaVersion: CARD_SCHEMA_VERSION,
    id: card.id,
    name: card.name,
    description: MAIN_SENTENCE[card.type]?.(card.value) ?? "",
    family: "Spell",
    subtype: SUBTYPE_FOR_TYPE[card.type] ?? "Utility",
    element: card.element,
    rarity: card.rarity,
    faction: FACTION_FOR_ELEMENT[card.element] ?? "Unaligned",
    tags: [card.type.toLowerCase(), card.special?.type].filter(Boolean),
    origin: "legacy",
    stats,
    abilities: special ? [special] : [],
    battle: {
      id: card.id,
      name: card.name,
      element: card.element,
      type: card.type,
      rarity: card.rarity,
      value: card.value,
      cost: card.cost,
      ...(card.special ? { special: { ...card.special } } : {}),
    },
    ...extra,
  };
  if (!def.visual) def.visual = defaultVisual(def);
  return def;
}

export const isLegacyRecord = (raw) =>
  raw && typeof raw === "object" && !raw.schemaVersion && ["Attack", "Defend", "Heal"].includes(raw.type);

/** Duel engine card for a definition, or null if the engine can't play it. */
export function toBattleCard(def) {
  if (!def?.battle) return null;
  const b = def.battle;
  return { ...b, ...(b.special ? { special: { ...b.special } } : {}) };
}

export const isDuelReady = (def) => Boolean(def?.battle);
