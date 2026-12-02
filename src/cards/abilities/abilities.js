// Modular ability system. An ability is data — trigger + conditions + target
// + effects + modifiers + costs — composed from the registries below, so new
// abilities never need new code. describeAbility() turns one into rules
// text; scoreAbility() estimates its strength for the balance budget.

import { ELEMENT_IDS } from "../elements/elements";
import { FAMILY_IDS } from "../types/families";
import { STATUS_EFFECTS, STATUS_IDS } from "./statusEffects";

// ---- triggers ----------------------------------------------------------------
// frequency: how often it can fire, relative to "once when played" (1).

export const TRIGGERS = {
  manual: { label: "Manual activation", phrase: "On activation", frequency: 1 },
  onAttack: { label: "On attack", phrase: "When this attacks", frequency: 1.6 },
  onDamage: { label: "On damage", phrase: "When this takes damage", frequency: 1.4 },
  onTurnStart: { label: "On turn start", phrase: "At the start of your turn", frequency: 2 },
  onTurnEnd: { label: "On turn end", phrase: "At the end of your turn", frequency: 2 },
  onDeath: { label: "On death", phrase: "When this falls", frequency: 0.5 },
  onSummon: { label: "On summon", phrase: "When summoned", frequency: 1 },
  onHealing: { label: "On healing", phrase: "When healed", frequency: 1 },
  onCriticalHit: { label: "On critical hit", phrase: "On a critical hit", frequency: 0.6 },
  onStatusEffect: { label: "On status effect", phrase: "When a status is applied", frequency: 1 },
};

// ---- conditions --------------------------------------------------------------
// param: what the condition is configured with. weight: multiplies the
// ability score (harder conditions make the ability cheaper).

export const CONDITIONS = {
  healthBelow: { label: "Health below %", param: { kind: "percent", min: 1, max: 99, default: 50 }, weight: 0.75, describe: (v) => `if health is below ${v}%` },
  healthAbove: { label: "Health above %", param: { kind: "percent", min: 1, max: 99, default: 50 }, weight: 0.85, describe: (v) => `if health is above ${v}%` },
  auraAtLeast: { label: "Aura threshold", param: { kind: "integer", min: 1, max: 10, default: 3 }, weight: 0.9, describe: (v) => `if you have ${v}+ aura` },
  element: { label: "Specific element", param: { kind: "enum", options: ELEMENT_IDS, default: "Fire" }, weight: 0.8, describe: (v) => `if the target is ${v}` },
  cardType: { label: "Specific card type", param: { kind: "enum", options: FAMILY_IDS, default: "Spell" }, weight: 0.8, describe: (v) => `if a ${v} card was played` },
  enemyStatus: { label: "Enemy status", param: { kind: "enum", options: STATUS_IDS, default: "burn" }, weight: 0.7, describe: (v) => `if the enemy is ${STATUS_EFFECTS[v]?.name ?? v}` },
  allyStatus: { label: "Ally status", param: { kind: "enum", options: STATUS_IDS, default: "shielded" }, weight: 0.75, describe: (v) => `if an ally is ${STATUS_EFFECTS[v]?.name ?? v}` },
  turnNumber: { label: "Turn number", param: { kind: "integer", min: 1, max: 30, default: 5 }, weight: 0.8, describe: (v) => `from turn ${v}` },
  chance: { label: "Random chance", param: { kind: "percent", min: 1, max: 100, default: 50 }, weight: null, describe: (v) => `${v}% chance` },
};

// ---- targets -----------------------------------------------------------------

export const TARGETS = {
  self: { label: "Self", phrase: "yourself", multiplier: 1 },
  enemy: { label: "Single enemy", phrase: "an enemy", multiplier: 1 },
  allEnemies: { label: "All enemies", phrase: "all enemies", multiplier: 1.8 },
  ally: { label: "Single ally", phrase: "an ally", multiplier: 1 },
  allAllies: { label: "All allies", phrase: "all allies", multiplier: 1.7 },
  battlefield: { label: "Battlefield", phrase: "the battlefield", multiplier: 2 },
  random: { label: "Random target", phrase: "a random target", multiplier: 0.8 },
};

// ---- effects -----------------------------------------------------------------
// weight: budget points per point of value. status: registry id it applies.

export const EFFECTS = {
  damage: { label: "Damage", icon: "damage", weight: 1, verb: (v) => `deal ${v} damage to` },
  healing: { label: "Healing", icon: "heart", weight: 1.2, verb: (v) => `restore ${v} health to` },
  shield: { label: "Shield", icon: "shield", weight: 0.9, verb: (v) => `grant ${v} shield to` },
  buff: { label: "Buff", icon: "buff", weight: 1, status: "empowered", verb: (v) => `give +${v} attack to` },
  debuff: { label: "Debuff", icon: "debuff", weight: 1, status: "weakened", verb: (v) => `give −${v} attack to` },
  burn: { label: "Burn", icon: "burn", weight: 0.8, status: "burn", verb: (v) => `inflict ${v} burn per turn on` },
  poison: { label: "Poison", icon: "poison", weight: 0.9, status: "poison", verb: (v) => `inflict ${v} poison per turn on` },
  freeze: { label: "Freeze", icon: "freeze", weight: 6, flat: true, status: "freeze", verb: () => "freeze" },
  stun: { label: "Stun", icon: "stun", weight: 8, flat: true, status: "stun", verb: () => "stun" },
  silence: { label: "Silence", icon: "silence", weight: 5, flat: true, status: "silence", verb: () => "silence" },
  root: { label: "Root", icon: "root", weight: 4, flat: true, status: "root", verb: () => "root" },
  lifesteal: { label: "Lifesteal", icon: "lifesteal", weight: 1.3, verb: (v) => `drain ${v} health from` },
  reflect: { label: "Reflect", icon: "reflect", weight: 0.5, status: "reflecting", verb: (v) => `reflect ${v}% of damage for` },
  summon: { label: "Summon", icon: "summon", weight: 0.6, verb: (v) => `summon a ${v}-power ally onto` },
  cleanse: { label: "Cleanse", icon: "cleanse", weight: 4, flat: true, verb: () => "remove negative effects from" },
  revive: { label: "Revive", icon: "revive", weight: 1, verb: (v) => `revive with ${v}% health` },
};

// Effects whose phrase already names the target.
const NO_TARGET_PHRASE = new Set(["revive"]);

export const MODIFIER_KEYS = {
  percentage: { label: "Percentage", kind: "percent", min: 0, max: 200 },
  multiplier: { label: "Multiplier", kind: "decimal", min: 0.1, max: 5, step: 0.1 },
  duration: { label: "Duration", kind: "integer", min: 0, max: 10 },
  stacking: { label: "Stacks", kind: "boolean" },
  effectStrength: { label: "Effect strength", kind: "percent", min: 0, max: 200 },
  critScaling: { label: "Critical scaling", kind: "decimal", min: 0, max: 3, step: 0.1 },
  elementalScaling: { label: "Elemental scaling", kind: "decimal", min: 0, max: 3, step: 0.1 },
};

// ---- reusable ability library -----------------------------------------------
// Cards can reference these by id ({ ref: "ember-burst" }) or define their own.

export const ABILITY_LIBRARY = {
  "ember-burst": {
    id: "ember-burst",
    name: "Ember Burst",
    icon: "burn",
    trigger: "onAttack",
    conditions: [],
    target: "enemy",
    effects: [{ type: "burn", value: 4, duration: 2 }],
    modifiers: { stacking: true },
    auraCost: 0,
    cooldown: 1,
  },
  "tidal-mend": {
    id: "tidal-mend",
    name: "Tidal Mend",
    icon: "heart",
    trigger: "onTurnStart",
    conditions: [{ type: "healthBelow", value: 50 }],
    target: "self",
    effects: [{ type: "healing", value: 8 }],
    modifiers: {},
    auraCost: 1,
    cooldown: 2,
  },
  "stone-skin": {
    id: "stone-skin",
    name: "Stone Skin",
    icon: "shield",
    trigger: "onDamage",
    conditions: [],
    target: "self",
    effects: [{ type: "shield", value: 6 }],
    modifiers: {},
    auraCost: 0,
    cooldown: 2,
  },
  tailwind: {
    id: "tailwind",
    name: "Tailwind",
    icon: "air",
    trigger: "onTurnStart",
    conditions: [],
    target: "allAllies",
    effects: [{ type: "buff", value: 2, duration: 1 }],
    modifiers: {},
    auraCost: 1,
    cooldown: 3,
  },
  "glacial-bind": {
    id: "glacial-bind",
    name: "Glacial Bind",
    icon: "freeze",
    trigger: "manual",
    conditions: [{ type: "chance", value: 40 }],
    target: "enemy",
    effects: [{ type: "freeze", value: 1, duration: 1 }],
    modifiers: {},
    auraCost: 2,
    cooldown: 3,
  },
  "purifying-light": {
    id: "purifying-light",
    name: "Purifying Light",
    icon: "cleanse",
    trigger: "manual",
    conditions: [],
    target: "allAllies",
    effects: [{ type: "cleanse", value: 1 }],
    modifiers: {},
    auraCost: 2,
    cooldown: 3,
  },
};

const clone = (x) => JSON.parse(JSON.stringify(x));

/** A blank ability to start editing from. */
export function newAbility(index = 0) {
  return {
    id: `ability-${Date.now().toString(36)}-${index}`,
    name: "New Ability",
    icon: "sparkle",
    trigger: "manual",
    conditions: [],
    target: "enemy",
    effects: [{ type: "damage", value: 6 }],
    modifiers: {},
    auraCost: 1,
    cooldown: 0,
    duration: 0,
  };
}

/** Resolves a card's ability entries (inline objects or { ref } into the library). */
export function resolveAbilities(entries = []) {
  return entries
    .map((entry) => (entry && entry.ref ? (ABILITY_LIBRARY[entry.ref] ? { ...clone(ABILITY_LIBRARY[entry.ref]), ...entry, ref: entry.ref } : null) : entry))
    .filter(Boolean);
}

function describeEffect(effect, target) {
  const def = EFFECTS[effect.type];
  if (!def) return effect.type;
  const tgt = TARGETS[target]?.phrase ?? "a target";
  let text = def.verb(effect.value);
  if (!NO_TARGET_PHRASE.has(effect.type)) text += ` ${tgt}`;
  if (effect.duration) text += ` for ${effect.duration} turn${effect.duration > 1 ? "s" : ""}`;
  return text;
}

/** Rules text, e.g. "When this attacks, if health is below 50%: deal 8 damage to an enemy." */
export function describeAbility(ability) {
  if (!ability) return "";
  if (ability.description) return ability.description;
  const trig = TRIGGERS[ability.trigger]?.phrase ?? "On activation";
  const conds = (ability.conditions ?? []).map((c) => CONDITIONS[c.type]?.describe(c.value)).filter(Boolean);
  const effects = (ability.effects ?? []).map((e) => describeEffect(e, ability.target));
  let text = trig;
  if (conds.length) text += `, ${conds.join(" and ")}`;
  text += `: ${effects.join(", then ") || "no effect"}.`;
  const m = ability.modifiers ?? {};
  const extras = [];
  if (m.multiplier && m.multiplier !== 1) extras.push(`×${m.multiplier}`);
  if (m.percentage) extras.push(`${m.percentage}% scaling`);
  if (m.effectStrength) extras.push(`${m.effectStrength}% strength`);
  if (m.critScaling) extras.push(`crit ×${m.critScaling}`);
  if (m.elementalScaling) extras.push(`elemental ×${m.elementalScaling}`);
  if (m.stacking) extras.push("stacks");
  if (extras.length) text += ` (${extras.join(", ")})`;
  return text;
}

/** Short costs line: "2 aura · cooldown 1". */
export function abilityCostLine(ability) {
  const parts = [];
  if (ability.auraCost) parts.push(`${ability.auraCost} aura`);
  if (ability.cooldown) parts.push(`cooldown ${ability.cooldown}`);
  if (ability.duration) parts.push(`${ability.duration} turns`);
  return parts.join(" · ");
}

/**
 * Estimated strength of an ability in budget points, from its effects,
 * duration, trigger frequency, targets, aura cost, cooldown and conditions.
 */
export function scoreAbility(ability) {
  if (!ability) return 0;
  let raw = 0;
  for (const effect of ability.effects ?? []) {
    const def = EFFECTS[effect.type];
    if (!def) continue;
    const amount = def.flat ? def.weight : (Number(effect.value) || 0) * def.weight;
    const turns = Math.max(1, Number(effect.duration) || 1);
    raw += amount * (def.flat ? Math.sqrt(turns) : turns ** 0.85);
  }
  const m = ability.modifiers ?? {};
  if (m.multiplier) raw *= m.multiplier;
  if (m.effectStrength) raw *= 1 + m.effectStrength / 200;
  if (m.critScaling) raw *= 1 + m.critScaling * 0.1;
  if (m.elementalScaling) raw *= 1 + m.elementalScaling * 0.1;
  if (m.stacking) raw *= 1.15;

  raw *= TRIGGERS[ability.trigger]?.frequency ?? 1;
  raw *= TARGETS[ability.target]?.multiplier ?? 1;
  for (const c of ability.conditions ?? []) {
    const def = CONDITIONS[c.type];
    if (!def) continue;
    raw *= def.weight ?? Math.max(0.1, (Number(c.value) || 0) / 100);
  }
  raw /= 1 + (Number(ability.auraCost) || 0) * 0.18;
  raw /= 1 + (Number(ability.cooldown) || 0) * 0.25;
  return Math.round(raw * 10) / 10;
}

/** Structural checks. Returns a list of error messages (empty = valid). */
export function validateAbility(ability, index = 0) {
  const errors = [];
  const name = ability?.name || `Ability ${index + 1}`;
  if (!ability || typeof ability !== "object") return [`Ability ${index + 1} is malformed.`];
  if (!ability.name || !String(ability.name).trim()) errors.push(`Ability ${index + 1} needs a name.`);
  if (!TRIGGERS[ability.trigger]) errors.push(`${name}: choose a trigger.`);
  if (!TARGETS[ability.target]) errors.push(`${name}: choose a target.`);
  if (!Array.isArray(ability.effects) || ability.effects.length === 0) errors.push(`${name}: add at least one effect.`);
  for (const effect of ability.effects ?? []) {
    if (!EFFECTS[effect.type]) errors.push(`${name}: unknown effect "${effect.type}".`);
    else if (!EFFECTS[effect.type].flat && !(Number.isFinite(effect.value) && effect.value > 0 && effect.value <= 99)) {
      errors.push(`${name}: ${EFFECTS[effect.type].label} needs a value from 1 to 99.`);
    }
    if (effect.duration !== undefined && !(Number.isInteger(effect.duration) && effect.duration >= 0 && effect.duration <= 10)) {
      errors.push(`${name}: effect duration must be 0–10 turns.`);
    }
  }
  for (const c of ability.conditions ?? []) {
    const def = CONDITIONS[c.type];
    if (!def) errors.push(`${name}: unknown condition "${c.type}".`);
    else if (def.param.kind === "enum" ? !def.param.options.includes(c.value) : !(Number.isFinite(c.value) && c.value >= def.param.min && c.value <= def.param.max)) {
      errors.push(`${name}: "${def.label}" has an invalid value.`);
    }
  }
  for (const key of ["auraCost", "cooldown", "duration"]) {
    const v = ability[key];
    if (v !== undefined && !(Number.isInteger(v) && v >= 0 && v <= 10)) errors.push(`${name}: ${key} must be 0–10.`);
  }
  return errors;
}
