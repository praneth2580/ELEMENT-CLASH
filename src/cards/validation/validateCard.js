// Card validation and balance.
//
// States:
//   valid        — structurally valid (and, for custom cards, within budget)
//   experimental — custom card up to 30% over its budget: playable in casual
//                  modes once the game supports custom cards, but unbalanced
//   restricted   — custom card more than 30% over budget: never allowed in
//                  competitive modes
//   invalid      — missing required fields or impossible values
//
// Budgets are per family (and per aura point for cards that pay aura) and
// never depend on rarity: rarity is cosmetic.

import { resolveAbilities, scoreAbility, validateAbility } from "../abilities/abilities";
import { ATTRIBUTES, attributeBudget, validateAttribute } from "../attributes/registry";
import { isElement } from "../elements/elements";
import { isRarity } from "../rarities/rarities";
import { FAMILIES, SLOT_FOR_SUBTYPE, familyAttributeKeys, isFamily } from "../types/families";

export const VALIDATION_STATES = {
  valid: { label: "Valid", tone: "good", description: "Structurally valid and within its balance budget." },
  experimental: { label: "Experimental", tone: "warn", description: "Custom configuration that has not been sufficiently balanced." },
  restricted: { label: "Restricted", tone: "bad", description: "Too far over budget — not allowed in competitive modes." },
  invalid: { label: "Invalid", tone: "bad", description: "Missing required fields or impossible values." },
};

export const EXPERIMENTAL_LIMIT = 1.3;

/** Budget usage for a card: stat points, ability points and their limits. */
export function computeBudget(card) {
  const fam = FAMILIES[card.family];
  if (!fam) return null;
  const stats = card.stats ?? {};
  const paid = (stats.auraCost ?? stats.activationCost ?? 0) * (fam.budgetPerAura ?? 0);
  const statPoints = attributeBudget(stats);
  const abilityPoints = Math.round(resolveAbilities(card.abilities).reduce((sum, a) => sum + scoreAbility(a), 0) * 10) / 10;
  const statLimit = Math.round((fam.budget + paid) * 10) / 10;
  const abilityLimit = fam.abilityBudget;
  const total = Math.round((statPoints + abilityPoints) * 10) / 10;
  const limit = statLimit + abilityLimit;
  return { statPoints, statLimit, abilityPoints, abilityLimit, total, limit, ratio: limit ? total / limit : 0 };
}

const HAS_EFFECT_STAT = { Spell: ["damage", "healingPower", "shield"], Trap: ["damage"] };

export function validateCard(card) {
  const errors = [];
  const warnings = [];
  if (!card || typeof card !== "object") {
    return { state: "invalid", errors: ["Not a card."], warnings, budget: null };
  }

  if (!card.id || typeof card.id !== "string") errors.push("Missing card id.");
  if (!card.name || !String(card.name).trim()) errors.push("Give the card a name.");
  else if (card.name.length > 40) errors.push("Name is too long (max 40 characters).");
  if (card.description && card.description.length > 280) errors.push("Description is too long (max 280 characters).");
  if (!isFamily(card.family)) errors.push("Choose a card type.");
  if (!isElement(card.element)) errors.push("Choose an element.");
  if (!isRarity(card.rarity)) errors.push("Choose a rarity.");

  const fam = FAMILIES[card.family];
  if (fam) {
    if (!fam.subtypes.includes(card.subtype)) errors.push(`Choose a ${fam.label} subtype.`);

    const stats = card.stats ?? {};
    const allowed = new Set(familyAttributeKeys(card.family));
    for (const key of Object.keys(fam.attributes.required)) {
      if (stats[key] === undefined || stats[key] === null || stats[key] === "") {
        errors.push(`${ATTRIBUTES[key]?.label ?? key} is required for ${fam.label} cards.`);
      }
    }
    for (const [key, value] of Object.entries(stats)) {
      if (!allowed.has(key)) {
        errors.push(`${ATTRIBUTES[key]?.label ?? key} doesn't apply to ${fam.label} cards.`);
        continue;
      }
      const problem = validateAttribute(key, value);
      if (problem) errors.push(problem);
    }

    if (card.family === "Equipment" && SLOT_FOR_SUBTYPE[card.subtype] && stats.equipmentSlot && stats.equipmentSlot !== SLOT_FOR_SUBTYPE[card.subtype]) {
      errors.push(`${card.subtype} cards go in the ${SLOT_FOR_SUBTYPE[card.subtype]} slot.`);
    }

    const abilities = resolveAbilities(card.abilities);
    if ((card.abilities ?? []).length > fam.maxAbilities) {
      errors.push(`${fam.label} cards can have at most ${fam.maxAbilities} abilities.`);
    }
    if ((card.abilities ?? []).length !== abilities.length) errors.push("An ability refers to something that doesn't exist.");
    abilities.forEach((a, i) => errors.push(...validateAbility(a, i)));

    const effectStats = HAS_EFFECT_STAT[card.family];
    if (effectStats && !effectStats.some((k) => stats[k] > 0) && abilities.length === 0) {
      errors.push(`This ${fam.label.toLowerCase()} has no effect — set ${effectStats.map((k) => ATTRIBUTES[k].label.toLowerCase()).join(" or ")}, or add an ability.`);
    }
    if (["Relic", "Field"].includes(card.family) && abilities.length === 0) {
      errors.push(`${fam.label} cards need at least one ${card.family === "Relic" ? "passive" : "environment"} ability.`);
    }
    if (card.family === "Character" && stats.health !== undefined && stats.health < 10) {
      warnings.push("Very low health: this character will fall to almost anything.");
    }
  }

  const budget = fam ? computeBudget(card) : null;
  let state = errors.length ? "invalid" : "valid";
  const custom = card.origin === "custom" || card.origin === "fusion";
  if (budget && !errors.length) {
    if (budget.statPoints > budget.statLimit) warnings.push(`Attributes use ${budget.statPoints} of ${budget.statLimit} budget points.`);
    if (budget.abilityPoints > budget.abilityLimit) warnings.push(`Abilities use ${budget.abilityPoints} of ${budget.abilityLimit} budget points.`);
    if (custom && budget.ratio > EXPERIMENTAL_LIMIT) state = "restricted";
    else if (custom && budget.ratio > 1) state = "experimental";
  }
  return { state, errors, warnings, budget };
}

/** One-number power estimate used for sorting ("Sort by power"). */
export function cardPower(card) {
  const b = computeBudget(card);
  return b ? b.total : 0;
}
