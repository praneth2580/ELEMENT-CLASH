// Core rules of Element Clash. Everything here is plain JS with no React,
// so it can be unit-tested and reused by the AI to simulate moves.
//
// A turn: you get AURA_PER_TURN aura, then play as many cards as you can pay
// for (each card costs its aura cost), then end your turn and draw back up to
// HAND_SIZE. Cards of the same element played in one turn resonate; cards of
// two different elements set off a combo, which depends on how many cards of
// each element you've played this turn (see synergies.js).

import { comboFor } from "../cards/elements/synergies";

export const MAX_HP = 100;
// Aura: +AURA_PER_TURN at the start of your turn. Unspent aura carries over,
// up to MAX_AURA, so saving for a big turn is possible but capped.
export const AURA_PER_TURN = 3;
export const MAX_AURA = 6;
export const MAX_SHIELD = 30;
export const HAND_SIZE = 5;
// Every deck has the same mix of card types so matches stay aggressive.
export const DECK_COMPOSITION = { Attack: 10, Defend: 5, Heal: 5 };
export const MAX_ROUNDS = 20;

// Shield is short-lived: at the start of your turn you keep only this fraction.
export const SHIELD_RETAIN = 0.5;

// A second card of the same element in one turn gets this much extra value.
export const RESONANCE_BONUS = 3;

// Fatigue: from round FATIGUE_START on, both sides lose HP at the start of
// every round, FATIGUE_STEP more each round (round 7: 1, round 8: 2, …),
// ignoring block and shield. It ramps up gently instead of hitting a cliff.
export const FATIGUE_START = 7;
export const FATIGUE_STEP = 1;

export function fatigueDamage(round) {
  return round < FATIGUE_START ? 0 : (round - FATIGUE_START + 1) * FATIGUE_STEP;
}

export const ADVANTAGE_MULTIPLIER = 1.5;
export const DISADVANTAGE_MULTIPLIER = 0.5;

// Each element beats the next one in the cycle:
// Fire > Air > Earth > Water > Fire
export const ELEMENTS = ["Fire", "Air", "Earth", "Water"];
export const BEATS = { Fire: "Air", Air: "Earth", Earth: "Water", Water: "Fire" };

export const ELEMENT_ICONS = { Fire: "🔥", Water: "💧", Earth: "🌿", Air: "🌪️" };

/**
 * Damage multiplier for an attack of `attackElement` against a defender whose
 * stance (element of the last card they played) is `defenderElement`.
 */
export function elementMultiplier(attackElement, defenderElement) {
  if (!attackElement || !defenderElement) return 1;
  if (BEATS[attackElement] === defenderElement) return ADVANTAGE_MULTIPLIER;
  if (BEATS[defenderElement] === attackElement) return DISADVANTAGE_MULTIPLIER;
  return 1;
}

export function matchupLabel(multiplier) {
  if (multiplier > 1) return "strong";
  if (multiplier < 1) return "weak";
  return "neutral";
}

/** The stance that takes reduced damage from `attackElement`. */
export function resistingStance(attackElement) {
  return Object.keys(BEATS).find((el) => BEATS[el] === attackElement) ?? null;
}

export function sumEffects(effects, type) {
  return effects.filter((e) => e.type === type).reduce((sum, e) => sum + (e.value || 0), 0);
}

/** Whether `entity` has enough aura to play `card`. */
export function canAfford(card, entity) {
  return Boolean(card) && entity.aura >= (card.cost ?? 0);
}

/** Elements already played by `entity` this turn. */
const turnElements = (entity) => entity.turnPlays ?? [];

/** Extra value from playing a second card of the same element this turn. */
export function resonanceBonus(card, attacker) {
  return turnElements(attacker).includes(card.element) ? RESONANCE_BONUS : 0;
}

/** How many cards of each element `entity` has played this turn. */
export function elementIntensity(entity) {
  const counts = {};
  for (const element of turnElements(entity)) counts[element] = (counts[element] ?? 0) + 1;
  return counts;
}

/**
 * Combos `card` would set off if `attacker` played it now (not yet used this
 * turn): for every other element already in the chain, the combo the two form
 * at their intensities — counting this card.
 */
export function pendingSynergies(card, attacker) {
  const used = attacker.turnSynergies ?? [];
  const counts = elementIntensity(attacker);
  const mine = (counts[card.element] ?? 0) + 1;
  const found = [];
  for (const [element, count] of Object.entries(counts)) {
    if (element === card.element) continue;
    const combo = comboFor(element, count, card.element, mine);
    if (combo && !used.includes(combo.id) && !found.includes(combo)) found.push(combo);
  }
  return found;
}

/** Flat bonus a side's traits add to its cards of this type (boons, foe modifiers). */
export function traitBonus(card, attacker) {
  const t = attacker.traits;
  if (!t) return 0;
  return card.type === "Attack" ? t.attackBonus : card.type === "Defend" ? t.defendBonus : card.type === "Heal" ? t.healBonus : 0;
}

/** Main value (shield / healing) of a non-attack card, with resonance and traits. */
export function mainValue(card, attacker) {
  return card.value + resonanceBonus(card, attacker) + traitBonus(card, attacker);
}

/**
 * Damage an attack card would deal right now (before block and shield),
 * without consuming any effects. Works with entities or getStats() objects.
 */
export function previewAttackDamage(card, attacker, defender) {
  return attackBreakdown(card, attacker, defender).damage;
}

function attackBreakdown(card, attacker, defender) {
  const multiplier = elementMultiplier(card.element, defender.stance);
  const boost = sumEffects(attacker.effects, "buff");
  const weaken = sumEffects(attacker.effects, "debuff");
  const resonance = resonanceBonus(card, attacker);
  const keyword = card.keyword?.type;
  const chain = keyword === "chain" ? (card.keyword.value ?? 0) * turnElements(attacker).length : 0;
  let base = Math.max(0, card.value + resonance + chain + traitBonus(card, attacker) + boost - weaken);
  const finisher = keyword === "finisher" && defender.HP <= defender.maxHP / 2;
  if (finisher) base *= 1.5;
  return { damage: Math.round(base * multiplier), multiplier, boost, weaken, resonance, chain, finisher };
}

/**
 * Plays `card` from `attacker` against `defender`, mutating both: pays its
 * aura cost, resolves the main effect, the special, the keyword, then any
 * resonance / synergy with cards played earlier this turn.
 *
 * Returns { lines, synergies, resonance } where lines describe what happened.
 */
export function resolveCard(card, attacker, defender) {
  const lines = [];
  const who = attacker.label;
  const icon = ELEMENT_ICONS[card.element] || "";
  const type = card.type.toLowerCase();
  const keyword = card.keyword?.type;
  const synergies = pendingSynergies(card, attacker);
  const resonance = resonanceBonus(card, attacker);

  attacker.spendAura(card.cost ?? 0);

  if (type === "attack") {
    const a = attackBreakdown(card, attacker, defender);
    attacker.consumeEffects("buff");
    attacker.consumeEffects("debuff");
    const hit = defender.takeDamage(a.damage, { pierce: keyword === "pierce" });

    let text = `${who}'s ${icon} ${card.name} hits for ${a.damage}`;
    const notes = [];
    if (a.multiplier > 1) notes.push("super effective!");
    if (a.multiplier < 1) notes.push("not very effective");
    if (a.resonance) notes.push(`+${a.resonance} resonance`);
    if (a.chain) notes.push(`+${a.chain} chain`);
    if (a.finisher) notes.push("finisher");
    if (a.boost) notes.push(`+${a.boost} boost`);
    if (a.weaken) notes.push(`-${a.weaken} weakened`);
    if (keyword === "pierce") notes.push("pierces shield");
    if (hit.blocked) notes.push(`${hit.blocked} blocked`);
    if (hit.absorbed) notes.push(`${hit.absorbed} absorbed by shield`);
    if (notes.length) text += ` (${notes.join(", ")})`;
    lines.push(`${text}.`);

    const thorns = defender.consumeEffects("thorns");
    if (thorns) {
      const back = attacker.loseHP(thorns);
      lines.push(`🌵 Thorns! ${who} takes ${back} damage back.`);
    }
    if (keyword === "drain" && hit.dealt > 0) {
      const healed = attacker.heal(Math.floor(hit.dealt / 2));
      if (healed) lines.push(`🩸 ${who} drains ${healed} HP.`);
    }
  } else if (type === "defend") {
    const gained = attacker.addShield(mainValue(card, attacker));
    lines.push(`${who}'s ${icon} ${card.name} raises ${gained} shield${resonance ? " (resonance)" : ""}.`);
  } else if (type === "heal") {
    const amount = mainValue(card, attacker);
    const healed = attacker.heal(amount);
    lines.push(`${who}'s ${icon} ${card.name} restores ${healed} HP${resonance ? " (resonance)" : ""}.`);
    if (keyword === "overflow" && amount > healed) {
      const gained = attacker.addShield(amount - healed);
      if (gained) lines.push(`💧 Overflow: ${who} gains ${gained} shield.`);
    }
  }

  if (card.special) lines.push(applySpecial(card.special, attacker, defender));
  const keywordLine = applyKeyword(card, attacker);
  if (keywordLine) lines.push(keywordLine);

  for (const synergy of synergies) {
    attacker.turnSynergies = [...(attacker.turnSynergies ?? []), synergy.id];
    lines.push(applySynergy(synergy, attacker, defender));
  }

  attacker.turnPlays = [...turnElements(attacker), card.element];
  attacker.stance = card.element;
  return {
    lines,
    synergies: synergies.map((s) => s.name),
    combos: synergies.map((s) => ({ id: s.id, name: s.name, elements: s.elements, tier: s.tier, lean: s.lean })),
    resonance,
  };
}

function applySpecial(special, attacker, defender) {
  const { type, value } = special;
  switch (type) {
    case "heal": {
      const healed = attacker.heal(value);
      return healed > 0
        ? `✨ ${attacker.label} is healed for ${healed} more HP.`
        : `✨ ${attacker.label} is already at full HP.`;
    }
    case "block":
      attacker.addEffect({ type, value });
      return `✨ ${attacker.label} will block ${value} damage from the next hit.`;
    case "buff":
      attacker.addEffect({ type, value });
      return `✨ ${attacker.label}'s next attack deals +${value} damage.`;
    case "debuff":
      defender.addEffect({ type, value });
      return `✨ ${defender.label}'s next attack deals -${value} damage.`;
    case "damage-over-time": {
      const duration = Math.max(1, special.duration || 1);
      const perTick = Math.ceil(value / duration);
      defender.addEffect({ type, value: perTick, remaining: duration });
      return `✨ ${defender.label} will take ${perTick} damage for ${duration} turn${duration > 1 ? "s" : ""}.`;
    }
    default:
      return `✨ ${special.name} had no effect.`;
  }
}

/** Keywords that act after the main effect (attack keywords resolve during the hit). */
function applyKeyword(card, attacker) {
  const keyword = card.keyword;
  switch (keyword?.type) {
    case "swift":
      return attacker.drawCard() ? `💨 Swift: ${attacker.label} draws a card.` : null;
    case "thorns":
      attacker.addEffect({ type: "thorns", value: keyword.value ?? 5 });
      return `🌵 ${attacker.label} grows thorns (${keyword.value ?? 5}).`;
    case "fortify":
      attacker.addEffect({ type: "fortify", value: 1 });
      return `🏰 ${attacker.label}'s shield is fortified until their next turn.`;
    case "energize":
      attacker.addEffect({ type: "energize", value: 1 });
      return `⚡ ${attacker.label} will gain 1 extra aura next turn.`;
    case "cleanse": {
      const before = attacker.effects.length;
      attacker.effects = attacker.effects.filter((e) => e.type !== "damage-over-time" && e.type !== "debuff");
      return before !== attacker.effects.length ? `🫧 ${attacker.label} is cleansed.` : null;
    }
    default:
      return null;
  }
}

function applySynergy(synergy, attacker, defender) {
  const parts = synergy.effects.map((d) => applyComboEffect(d, attacker, defender)).filter(Boolean);
  return `🌀 ${synergy.name}! ${parts.join(" ")}`.trim();
}

/** One effect of a combo (see synergies.js for the kinds). Returns a log sentence. */
function applyComboEffect(d, attacker, defender) {
  switch (d.kind) {
    case "burn":
      defender.addEffect({ type: "damage-over-time", value: d.value, remaining: d.duration });
      return `${defender.label} burns for ${d.value} a turn for ${d.duration} turns.`;
    case "root":
      defender.addEffect({ type: "root", value: d.value });
      return `${defender.label} gets ${d.value} less aura next turn.`;
    case "chill":
      defender.addEffect({ type: "debuff", value: d.value });
      return `${defender.label}'s next attack deals -${d.value}.`;
    case "blast": {
      const hit = defender.takeDamage(d.value, { pierce: true });
      return `${hit.dealt} damage straight through the shield.`;
    }
    case "shatter": {
      const broken = Math.ceil(defender.shield / 2);
      defender.shield -= broken;
      const hit = defender.takeDamage(d.value);
      return `${broken ? `${broken} shield shattered, ` : ""}${hit.dealt} damage.`;
    }
    case "veil": {
      attacker.addEffect({ type: "block", value: d.value });
      const drew = attacker.drawCard();
      return `${attacker.label} will block ${d.value}${drew ? " and draws a card" : ""}.`;
    }
    case "ward":
      return `${attacker.label} gains ${attacker.addShield(d.value)} shield.`;
    case "mend":
      return `${attacker.label} restores ${attacker.heal(d.value)} HP.`;
    case "drain": {
      const hit = defender.takeDamage(d.value);
      const healed = attacker.heal(Math.floor(hit.dealt / 2));
      return `${hit.dealt} damage${healed ? `, and ${attacker.label} heals ${healed}` : ""}.`;
    }
    case "surge":
      attacker.addEffect({ type: "energize", value: d.value });
      return `${attacker.label} gets +${d.value} aura next turn.`;
    default:
      return "";
  }
}
