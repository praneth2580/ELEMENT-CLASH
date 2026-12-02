// Central attribute registry. Every statistic a card can carry is defined
// once here: its group, value kind, limits, display label and how much of a
// card's stat budget one point costs. Card families (../types/families.js)
// pick which attributes they use; cards only store the ones that apply.
//
// kinds: "integer" | "percent" (0–100, stored as whole percent) | "decimal"
//        | "boolean" | "enum" | "list" (array of enum values)

import { ELEMENT_IDS } from "../elements/elements";

const int = (min, max, extra = {}) => ({ kind: "integer", min, max, step: 1, ...extra });
const pct = (min, max, extra = {}) => ({ kind: "percent", min, max, step: 1, ...extra });
const bool = (extra = {}) => ({ kind: "boolean", ...extra });
const enumOf = (options, extra = {}) => ({ kind: "enum", options, ...extra });

export const ATTRIBUTE_GROUPS = {
  core: "Core",
  offensive: "Offensive",
  defensive: "Defensive",
  additional: "Additional",
  family: "Card-specific",
};

export const TARGET_OPTIONS = ["self", "enemy", "allEnemies", "ally", "allAllies", "battlefield", "random"];
export const TRIGGER_CONDITION_OPTIONS = [
  "onPlay",
  "onTurnStart",
  "onTurnEnd",
  "onAttacked",
  "onDamage",
  "onHeal",
  "onLowHealth",
  "onEnemySpell",
  "onDeath",
];
export const EQUIPMENT_SLOTS = ["weapon", "armour", "helmet", "accessory", "artifact"];
export const EFFECT_TYPE_OPTIONS = ["damage", "healing", "shield", "buff", "debuff", "control", "summon", "counter", "utility"];
export const CHARACTER_CLASSES = ["Warrior", "Mage", "Assassin", "Guardian", "Healer", "Beast", "Dragon"];

/** cost: stat-budget points per unit of value (0 = free / not budgeted). */
export const ATTRIBUTES = {
  // ---- core ----
  health: { label: "Health", short: "HP", group: "core", icon: "heart", cost: 0.2, ...int(1, 400) },
  attack: { label: "Attack", short: "ATK", group: "core", icon: "sword", cost: 1, ...int(0, 99) },
  defense: { label: "Defense", short: "DEF", group: "core", icon: "shield", cost: 1, ...int(0, 99) },
  speed: { label: "Speed", short: "SPD", group: "core", icon: "speed", cost: 0.6, ...int(0, 99) },
  accuracy: { label: "Accuracy", short: "ACC", group: "core", icon: "target", cost: 0.05, ...pct(0, 100) },
  critChance: { label: "Critical Chance", short: "CRIT", group: "core", icon: "bolt", cost: 0.4, ...pct(0, 75) },
  critDamage: { label: "Critical Damage", short: "CDMG", group: "core", icon: "bolt", cost: 0.06, ...pct(100, 300) },
  evasion: { label: "Evasion", short: "EVA", group: "core", icon: "air", cost: 0.5, ...pct(0, 60) },
  aura: { label: "Aura", short: "AUR", group: "core", icon: "aura", cost: 0.8, ...int(0, 10) },
  auraRegen: { label: "Aura Regeneration", short: "REG", group: "core", icon: "aura", cost: 2, ...int(0, 5) },

  // ---- offensive ----
  physicalDamage: { label: "Physical Damage", short: "PHY", group: "offensive", icon: "sword", cost: 1, ...int(0, 99) },
  magicalDamage: { label: "Magical Damage", short: "MAG", group: "offensive", icon: "spell", cost: 1, ...int(0, 99) },
  piercing: { label: "Piercing", short: "PRC", group: "offensive", icon: "target", cost: 0.3, ...pct(0, 100) },
  lifesteal: { label: "Lifesteal", short: "LS", group: "offensive", icon: "lifesteal", cost: 0.4, ...pct(0, 100) },
  splashDamage: { label: "Splash Damage", short: "SPL", group: "offensive", icon: "fire", cost: 1.2, ...int(0, 50) },
  chainDamage: { label: "Chain Damage", short: "CHN", group: "offensive", icon: "bolt", cost: 1.2, ...int(0, 50) },
  damageOverTime: { label: "Damage Over Time", short: "DOT", group: "offensive", icon: "burn", cost: 0.8, ...int(0, 60) },
  armorBreak: { label: "Armor Break", short: "ABK", group: "offensive", icon: "shield", cost: 0.3, ...pct(0, 100) },
  execution: { label: "Execution", short: "EXE", group: "offensive", icon: "skull", cost: 0.5, ...pct(0, 50) },
  counterDamage: { label: "Counter Damage", short: "CTR", group: "offensive", icon: "reflect", cost: 0.9, ...int(0, 50) },

  // ---- defensive ----
  physicalResistance: { label: "Physical Resistance", short: "PRES", group: "defensive", icon: "shield", cost: 0.3, ...pct(0, 80) },
  magicalResistance: { label: "Magical Resistance", short: "MRES", group: "defensive", icon: "shield", cost: 0.3, ...pct(0, 80) },
  elementalResistance: { label: "Elemental Resistance", short: "ERES", group: "defensive", icon: "shield", cost: 0.3, ...pct(0, 80) },
  shield: { label: "Shield", short: "SHD", group: "defensive", icon: "shield", cost: 0.9, ...int(0, 99) },
  regeneration: { label: "Regeneration", short: "RGN", group: "defensive", icon: "heart", cost: 1.5, ...int(0, 30) },
  damageReflection: { label: "Damage Reflection", short: "RFL", group: "defensive", icon: "reflect", cost: 0.4, ...pct(0, 60) },
  fortification: { label: "Fortification", short: "FRT", group: "defensive", icon: "earth", cost: 1, ...int(0, 50) },
  debuffResistance: { label: "Debuff Resistance", short: "DRES", group: "defensive", icon: "cleanse", cost: 0.2, ...pct(0, 100) },
  cleanse: { label: "Cleanse", short: "CLN", group: "defensive", icon: "cleanse", cost: 4, ...bool() },
  revival: { label: "Revival", short: "REV", group: "defensive", icon: "revive", cost: 10, ...bool() },

  // ---- additional ----
  duration: { label: "Duration", short: "DUR", group: "additional", icon: "hourglass", cost: 0, unit: "turns", ...int(0, 10) },
  range: { label: "Range", short: "RNG", group: "additional", icon: "target", cost: 0.5, ...int(1, 5) },
  charges: { label: "Charges", short: "CHG", group: "additional", icon: "bolt", cost: 2, ...int(1, 9) },
  durability: { label: "Durability", short: "DUR", group: "additional", icon: "anvil", cost: 0.1, ...int(1, 99) },
  auraCost: { label: "Aura Cost", short: "AURA", group: "additional", icon: "aura", cost: 0, ...int(0, 10) },
  targetCount: { label: "Target Count", short: "TGT", group: "additional", icon: "target", cost: 0, ...int(1, 6) },
  effectStrength: { label: "Effect Strength", short: "STR", group: "additional", icon: "sparkle", cost: 0.15, ...pct(0, 200) },
  cooldown: { label: "Cooldown", short: "CD", group: "additional", icon: "hourglass", cost: 0, unit: "turns", ...int(0, 10) },

  // ---- family-specific ----
  damage: { label: "Damage", short: "DMG", group: "family", icon: "damage", cost: 1, ...int(0, 99) },
  healingPower: { label: "Healing Power", short: "HEAL", group: "family", icon: "heart", cost: 1.25, ...int(0, 99) },
  target: { label: "Target", group: "family", icon: "target", cost: 0, ...enumOf(TARGET_OPTIONS) },
  effectType: { label: "Effect Type", group: "family", icon: "sparkle", cost: 0, ...enumOf(EFFECT_TYPE_OPTIONS) },
  equipmentSlot: { label: "Equipment Slot", group: "family", icon: "equipment", cost: 0, ...enumOf(EQUIPMENT_SLOTS) },
  attackModifier: { label: "Attack Modifier", short: "ATK", group: "family", icon: "sword", cost: 1.2, signed: true, ...int(-30, 30) },
  defenseModifier: { label: "Defense Modifier", short: "DEF", group: "family", icon: "shield", cost: 1.2, signed: true, ...int(-30, 30) },
  healthModifier: { label: "Health Modifier", short: "HP", group: "family", icon: "heart", cost: 0.25, signed: true, ...int(-100, 100) },
  speedModifier: { label: "Speed Modifier", short: "SPD", group: "family", icon: "speed", cost: 0.8, signed: true, ...int(-20, 20) },
  characterRestrictions: { label: "Character Restrictions", group: "family", icon: "lock", cost: 0, kind: "list", options: CHARACTER_CLASSES },
  triggerCondition: { label: "Trigger Condition", group: "family", icon: "bolt", cost: 0, ...enumOf(TRIGGER_CONDITION_OPTIONS) },
  activationCost: { label: "Activation Cost", short: "COST", group: "family", icon: "aura", cost: 0, ...int(0, 10) },
  auraModifier: { label: "Aura Modifier", short: "AURA", group: "family", icon: "aura", cost: 3, signed: true, ...int(-3, 3) },
  elementalSynergy: { label: "Elemental Synergy", group: "family", icon: "fusion", cost: 2, ...bool() },
  elementalModifier: { label: "Elemental Modifier", short: "ELEM", group: "family", icon: "sparkle", cost: 0.3, signed: true, ...pct(-50, 50) },
  globalEffect: { label: "Global Effect", group: "family", icon: "field", cost: 3, ...bool() },
  affectedTargets: { label: "Affected Targets", group: "family", icon: "target", cost: 0, ...enumOf(["everyone", "allies", "enemies", "element"]) },
  affectedElement: { label: "Affected Element", group: "family", icon: "sparkle", cost: 0, ...enumOf(ELEMENT_IDS) },
};

export const ATTRIBUTE_KEYS = Object.keys(ATTRIBUTES);

// Readable labels for enum values.
export const ENUM_LABELS = {
  self: "Self",
  enemy: "Single enemy",
  allEnemies: "All enemies",
  ally: "Single ally",
  allAllies: "All allies",
  battlefield: "Battlefield",
  random: "Random target",
  onPlay: "When played",
  onTurnStart: "At turn start",
  onTurnEnd: "At turn end",
  onAttacked: "When attacked",
  onDamage: "When damaged",
  onHeal: "When healed",
  onLowHealth: "At low health",
  onEnemySpell: "When the enemy casts a spell",
  onDeath: "When a character falls",
  weapon: "Weapon",
  armour: "Armour",
  helmet: "Helmet",
  accessory: "Accessory",
  artifact: "Artifact",
  everyone: "Everyone",
  allies: "Allies",
  enemies: "Enemies",
  element: "Cards of one element",
  damage: "Damage",
  healing: "Healing",
  shield: "Shield",
  buff: "Buff",
  debuff: "Debuff",
  control: "Control",
  summon: "Summon",
  counter: "Counter",
  utility: "Utility",
};

export const enumLabel = (value) => ENUM_LABELS[value] ?? String(value);

/** Checks one value against its attribute definition. Returns an error string or null. */
export function validateAttribute(key, value) {
  const def = ATTRIBUTES[key];
  if (!def) return `Unknown attribute "${key}".`;
  switch (def.kind) {
    case "integer":
    case "percent":
      if (!Number.isInteger(value)) return `${def.label} must be a whole number.`;
      if (value < def.min || value > def.max) return `${def.label} must be between ${def.min} and ${def.max}.`;
      return null;
    case "decimal":
      if (typeof value !== "number" || !Number.isFinite(value)) return `${def.label} must be a number.`;
      if (value < def.min || value > def.max) return `${def.label} must be between ${def.min} and ${def.max}.`;
      return null;
    case "boolean":
      return typeof value === "boolean" ? null : `${def.label} must be on or off.`;
    case "enum":
      return def.options.includes(value) ? null : `${def.label} has an invalid value.`;
    case "list":
      return Array.isArray(value) && value.every((v) => def.options.includes(v))
        ? null
        : `${def.label} has an invalid value.`;
    default:
      return null;
  }
}

/** Clamps / coerces an untrusted value into range (used when importing). Returns undefined if unusable. */
export function coerceAttribute(key, value) {
  const def = ATTRIBUTES[key];
  if (!def) return undefined;
  switch (def.kind) {
    case "integer":
    case "percent": {
      const n = Math.round(Number(value));
      return Number.isFinite(n) ? Math.min(def.max, Math.max(def.min, n)) : undefined;
    }
    case "decimal": {
      const n = Number(value);
      return Number.isFinite(n) ? Math.min(def.max, Math.max(def.min, n)) : undefined;
    }
    case "boolean":
      return typeof value === "boolean" ? value : undefined;
    case "enum":
      return def.options.includes(value) ? value : undefined;
    case "list":
      return Array.isArray(value) ? value.filter((v) => def.options.includes(v)) : undefined;
    default:
      return undefined;
  }
}

/** "12", "35%", "+4", "On", "Weapon", "Warrior, Mage". */
export function formatAttribute(key, value) {
  const def = ATTRIBUTES[key];
  if (!def || value === undefined || value === null) return "—";
  switch (def.kind) {
    case "percent":
      return `${def.signed && value > 0 ? "+" : ""}${value}%`;
    case "boolean":
      return value ? "Yes" : "No";
    case "enum":
      return enumLabel(value);
    case "list":
      return value.length ? value.join(", ") : "Any";
    default:
      return `${def.signed && value > 0 ? "+" : ""}${value}${def.unit ? ` ${def.unit}` : ""}`;
  }
}

/** Budget points used by a set of attributes. Negative modifiers refund points. */
export function attributeBudget(stats) {
  let total = 0;
  for (const [key, value] of Object.entries(stats ?? {})) {
    const def = ATTRIBUTES[key];
    if (!def || !def.cost) continue;
    if (def.kind === "boolean") total += value ? def.cost : 0;
    else if (typeof value === "number") total += value * def.cost;
  }
  return Math.round(total * 10) / 10;
}
