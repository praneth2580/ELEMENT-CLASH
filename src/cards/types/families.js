// The six card families. Each family declares its subtypes, which
// attributes it uses (required / optional, with defaults for new cards),
// its stat budget, how it grows with level and what can be upgraded.
// Summoning is a Spell subtype; summoned units use Character templates.

export const FAMILY_IDS = ["Character", "Spell", "Equipment", "Relic", "Field", "Trap"];

export const FAMILIES = {
  Character: {
    id: "Character",
    label: "Character",
    icon: "character",
    description: "Playable characters, creatures and warriors.",
    subtypes: ["Warrior", "Mage", "Assassin", "Guardian", "Healer", "Beast", "Dragon"],
    attributes: {
      required: { health: 60, attack: 12, defense: 8, speed: 10 },
      optional: {
        accuracy: 90,
        critChance: 10,
        critDamage: 150,
        evasion: 5,
        aura: 2,
        auraRegen: 1,
        physicalResistance: 10,
        magicalResistance: 10,
        elementalResistance: 10,
      },
    },
    // The attributes shown as big numbers on the card face.
    headline: ["health", "attack", "defense", "speed"],
    budget: 75,
    abilityBudget: 26,
    maxAbilities: 3,
    levelGrowth: { health: 4, attack: 1, defense: 1 },
    upgrades: [
      { key: "health", perPoint: 6, maxPoints: 5 },
      { key: "attack", perPoint: 2, maxPoints: 5 },
      { key: "defense", perPoint: 2, maxPoints: 5 },
      { key: "speed", perPoint: 2, maxPoints: 3 },
    ],
  },
  Spell: {
    id: "Spell",
    label: "Spell",
    icon: "spell",
    description: "Magical actions and effects.",
    subtypes: ["Attack", "Healing", "Buff", "Debuff", "Control", "Summoning", "Counter", "Utility"],
    attributes: {
      required: { auraCost: 2, target: "enemy", effectType: "damage" },
      optional: {
        damage: 18,
        healingPower: 14,
        shield: 14,
        targetCount: 1,
        range: 1,
        duration: 0,
        accuracy: 95,
        critChance: 5,
      },
    },
    headline: ["damage", "healingPower", "shield"],
    // Spells pay for their power with aura: every aura point raises the budget.
    budget: 20,
    budgetPerAura: 4,
    abilityBudget: 16,
    maxAbilities: 2,
    // Duel cards grow slowly (+1 every two levels) so upgraded decks stay
    // competitive with the AI's unupgraded ones rather than trivialising them.
    levelGrowth: { damage: 0.5, healingPower: 0.5, shield: 0.5 },
    upgrades: [
      { key: "damage", perPoint: 1, maxPoints: 4 },
      { key: "healingPower", perPoint: 1, maxPoints: 4 },
      { key: "shield", perPoint: 1, maxPoints: 4 },
      { key: "special", perPoint: 1, maxPoints: 3, label: "Special power" },
      { key: "auraCost", perPoint: -1, maxPoints: 1, label: "Aura efficiency" },
    ],
  },
  Equipment: {
    id: "Equipment",
    label: "Equipment",
    icon: "equipment",
    description: "Items equipped by characters.",
    subtypes: ["Weapon", "Armour", "Helmet", "Accessory", "Artifact"],
    attributes: {
      required: { equipmentSlot: "weapon", durability: 20 },
      optional: { attackModifier: 4, defenseModifier: 0, healthModifier: 0, speedModifier: 0, characterRestrictions: [] },
    },
    headline: ["attackModifier", "defenseModifier", "healthModifier", "speedModifier"],
    budget: 18,
    abilityBudget: 14,
    maxAbilities: 2,
    levelGrowth: { durability: 2 },
    upgrades: [
      { key: "attackModifier", perPoint: 1, maxPoints: 4 },
      { key: "defenseModifier", perPoint: 1, maxPoints: 4 },
      { key: "durability", perPoint: 5, maxPoints: 3 },
    ],
  },
  Relic: {
    id: "Relic",
    label: "Relic",
    icon: "relic",
    description: "Passive objects that influence the battle.",
    subtypes: ["Offensive", "Defensive", "Elemental", "Resource", "Utility"],
    attributes: {
      required: { triggerCondition: "onTurnStart", charges: 3 },
      optional: { duration: 0, auraModifier: 0, elementalSynergy: false, attackModifier: 0, defenseModifier: 0 },
    },
    headline: ["charges"],
    budget: 14,
    abilityBudget: 20,
    maxAbilities: 2,
    levelGrowth: {},
    upgrades: [
      { key: "charges", perPoint: 1, maxPoints: 2 },
      { key: "special", perPoint: 2, maxPoints: 3, label: "Passive power" },
    ],
  },
  Field: {
    id: "Field",
    label: "Field",
    icon: "field",
    description: "Environmental conditions that shape the whole battlefield.",
    subtypes: ["Weather", "Terrain", "Elemental Zone", "Hazard"],
    attributes: {
      required: { duration: 3, affectedTargets: "everyone" },
      optional: { elementalModifier: 20, affectedElement: "Fire", globalEffect: true, triggerCondition: "onTurnStart" },
    },
    headline: ["elementalModifier", "duration"],
    budget: 16,
    abilityBudget: 16,
    maxAbilities: 2,
    levelGrowth: {},
    upgrades: [
      { key: "duration", perPoint: 1, maxPoints: 2 },
      { key: "elementalModifier", perPoint: 5, maxPoints: 2 },
    ],
  },
  Trap: {
    id: "Trap",
    label: "Trap",
    icon: "trap",
    description: "Hidden effects that spring when their condition is met.",
    subtypes: ["Damage", "Counter", "Immobilize", "Debuff", "Defensive"],
    attributes: {
      required: { triggerCondition: "onAttacked", activationCost: 1 },
      optional: { damage: 12, duration: 1, charges: 1, target: "enemy" },
    },
    headline: ["damage", "charges"],
    budget: 18,
    budgetPerAura: 4,
    abilityBudget: 24,
    maxAbilities: 2,
    levelGrowth: { damage: 1 },
    upgrades: [
      { key: "damage", perPoint: 2, maxPoints: 4 },
      { key: "charges", perPoint: 1, maxPoints: 2 },
      { key: "activationCost", perPoint: -1, maxPoints: 1, label: "Cheaper trigger" },
    ],
  },
};

/** Equipment subtypes fill a matching slot. */
export const SLOT_FOR_SUBTYPE = {
  Weapon: "weapon",
  Armour: "armour",
  Helmet: "helmet",
  Accessory: "accessory",
  Artifact: "artifact",
};

export const isFamily = (f) => FAMILY_IDS.includes(f);
export const isSubtype = (family, subtype) => Boolean(FAMILIES[family]?.subtypes.includes(subtype));

/** All attribute keys a family may use. */
export function familyAttributeKeys(family) {
  const f = FAMILIES[family];
  return f ? [...Object.keys(f.attributes.required), ...Object.keys(f.attributes.optional)] : [];
}

/** Default stats for a brand-new card of this family (required attributes only, plus slot for equipment). */
export function defaultStats(family, subtype) {
  const f = FAMILIES[family];
  if (!f) return {};
  const stats = { ...f.attributes.required };
  if (family === "Equipment" && SLOT_FOR_SUBTYPE[subtype]) stats.equipmentSlot = SLOT_FOR_SUBTYPE[subtype];
  if (family === "Spell") {
    if (subtype === "Healing") Object.assign(stats, { target: "self", effectType: "healing", healingPower: 14 });
    else if (subtype === "Buff") Object.assign(stats, { target: "self", effectType: "buff" });
    else if (subtype === "Utility") Object.assign(stats, { target: "self", effectType: "shield", shield: 14 });
    else if (subtype === "Summoning") Object.assign(stats, { target: "battlefield", effectType: "summon" });
    else if (subtype === "Control") Object.assign(stats, { effectType: "control", duration: 1 });
    else if (subtype === "Counter") Object.assign(stats, { target: "self", effectType: "counter" });
    else if (subtype === "Debuff") Object.assign(stats, { effectType: "debuff" });
    else stats.damage = 18;
  }
  if (family === "Trap") stats.damage = 12;
  if (family === "Field") stats.elementalModifier = 20;
  return stats;
}
