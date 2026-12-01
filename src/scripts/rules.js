// Core rules of Element Clash. Everything here is plain JS with no React,
// so it can be unit-tested and reused by the AI to simulate moves.

export const MAX_HP = 100;
export const MAX_AURA = 10;
export const AURA_PER_ROUND = 2;
export const MAX_SHIELD = 50;
export const HAND_SIZE = 3;
// Every deck has the same mix of card types so matches stay aggressive.
export const DECK_COMPOSITION = { Attack: 10, Defend: 5, Heal: 5 };
export const MAX_ROUNDS = 30;

// Shield is short-lived: at the start of your turn you keep only this fraction.
export const SHIELD_RETAIN = 0.5;

// Fatigue: from this round on, both sides lose FATIGUE_STEP more HP each round
// (round FATIGUE_START: 2, next round: 4, ...), ignoring block and shield.
export const FATIGUE_START = 15;
export const FATIGUE_STEP = 2;

export function fatigueDamage(round) {
  return round < FATIGUE_START ? 0 : (round - FATIGUE_START + 1) * FATIGUE_STEP;
}

export const ADVANTAGE_MULTIPLIER = 1.5;
export const DISADVANTAGE_MULTIPLIER = 0.75;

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

export function sumEffects(effects, type) {
  return effects.filter((e) => e.type === type).reduce((sum, e) => sum + (e.value || 0), 0);
}

/**
 * Damage an attack card would deal right now, without consuming any effects.
 * Works with entities or with the plain stats objects from getStats().
 */
export function previewAttackDamage(card, attacker, defender) {
  const base = Math.max(
    0,
    card.value + sumEffects(attacker.effects, "buff") - sumEffects(attacker.effects, "debuff")
  );
  return Math.round(base * elementMultiplier(card.element, defender.stance));
}

/**
 * Plays `card` from `attacker` against `defender`, mutating both.
 * The card's main effect always resolves. Its special effect only triggers
 * if the attacker has at least `card.cost` aura, which is then spent.
 *
 * Returns { lines, specialTriggered } where lines describe what happened.
 */
export function resolveCard(card, attacker, defender) {
  const lines = [];
  const who = attacker.label;
  const icon = ELEMENT_ICONS[card.element] || "";
  const type = card.type.toLowerCase();

  const specialTriggered = Boolean(card.special) && attacker.aura >= card.cost;
  if (specialTriggered) attacker.spendAura(card.cost);

  if (type === "attack") {
    const multiplier = elementMultiplier(card.element, defender.stance);
    const boost = attacker.consumeEffects("buff");
    const weaken = attacker.consumeEffects("debuff");
    const damage = Math.round(Math.max(0, card.value + boost - weaken) * multiplier);
    const hit = defender.takeDamage(damage);

    let text = `${who}'s ${icon} ${card.name} hits for ${damage}`;
    const notes = [];
    if (multiplier > 1) notes.push("super effective!");
    if (multiplier < 1) notes.push("not very effective");
    if (boost) notes.push(`+${boost} boost`);
    if (weaken) notes.push(`-${weaken} weakened`);
    if (hit.blocked) notes.push(`${hit.blocked} blocked`);
    if (hit.absorbed) notes.push(`${hit.absorbed} absorbed by shield`);
    if (notes.length) text += ` (${notes.join(", ")})`;
    lines.push(`${text}.`);
  } else if (type === "defend") {
    const gained = attacker.addShield(card.value);
    lines.push(`${who}'s ${icon} ${card.name} raises ${gained} shield.`);
  } else if (type === "heal") {
    const healed = attacker.heal(card.value);
    lines.push(`${who}'s ${icon} ${card.name} restores ${healed} HP.`);
  }

  if (specialTriggered) {
    lines.push(applySpecial(card.special, attacker, defender));
  } else if (card.special) {
    lines.push(
      `${who} lacked aura (${attacker.aura}/${card.cost}) to trigger ${card.special.name}.`
    );
  }

  attacker.stance = card.element;
  return { lines, specialTriggered };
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
      return `✨ ${defender.label} will take ${perTick} damage for ${duration} round${
        duration > 1 ? "s" : ""
      }.`;
    }
    default:
      return `✨ ${special.name} had no effect.`;
  }
}
