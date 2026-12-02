// Quick card generator for the workshop's simple mode: from a handful of
// choices (type, element, role, rarity) it builds a complete custom card —
// name, subtype, attributes, abilities, description and look — sized to the
// family's balance budget so it always validates as "Valid".
//
// Pure: the same options + seed always give the same card (apart from the id).

import { EFFECTS, resolveAbilities, scoreAbility } from "../../cards/abilities/abilities";
import { ATTRIBUTES, attributeBudget } from "../../cards/attributes/registry";
import { createCard } from "../../cards/core/schema";
import { FAMILIES } from "../../cards/types/families";
import { computeBudget } from "../../cards/validation/validateCard";
import { seededRandom } from "../../scripts/cardFactory";

/** The four roles offered in quick mode. */
export const ROLES = {
  offense: { label: "Offense", icon: "sword", hint: "Deals damage" },
  defense: { label: "Defense", icon: "shield", hint: "Protects and endures" },
  support: { label: "Support", icon: "heart", hint: "Heals and empowers" },
  trickery: { label: "Trickery", icon: "debuff", hint: "Weakens and disrupts" },
};
export const ROLE_IDS = Object.keys(ROLES);

// Share of each budget the generator spends: close to the limit, never over.
const STAT_FILL = 0.92;
const ABILITY_FILL = 0.9;

// Which subtype each role becomes, per card type (one is picked at random).
const SUBTYPES = {
  Character: { offense: ["Warrior", "Assassin", "Dragon", "Beast"], defense: ["Guardian"], support: ["Healer"], trickery: ["Mage"] },
  Spell: { offense: ["Attack"], defense: ["Utility"], support: ["Healing", "Buff"], trickery: ["Debuff", "Control"] },
  Equipment: { offense: ["Weapon"], defense: ["Armour", "Helmet"], support: ["Accessory"], trickery: ["Artifact"] },
  Relic: { offense: ["Offensive"], defense: ["Defensive"], support: ["Resource"], trickery: ["Elemental", "Utility"] },
  Field: { offense: ["Hazard"], defense: ["Terrain"], support: ["Weather"], trickery: ["Elemental Zone"] },
  Trap: { offense: ["Damage"], defense: ["Defensive"], support: ["Counter"], trickery: ["Immobilize", "Debuff"] },
};

// The attributes a card's stat budget is spread over, with relative weights, per type and role.
const STAT_FOCUS = {
  Character: {
    offense: { health: 1, attack: 3, defense: 1, speed: 2, critChance: 1 },
    defense: { health: 3, attack: 1, defense: 3, speed: 1 },
    support: { health: 2, attack: 1, defense: 2, speed: 1, auraRegen: 1 },
    trickery: { health: 1.5, attack: 2, defense: 1, speed: 2, evasion: 1 },
  },
  Spell: {
    offense: { damage: 1 },
    defense: { shield: 1 },
    support: { healingPower: 1 },
    trickery: { damage: 1 },
  },
  Equipment: {
    offense: { attackModifier: 3, speedModifier: 1, durability: 1 },
    defense: { defenseModifier: 3, healthModifier: 1, durability: 1 },
    support: { healthModifier: 2, speedModifier: 1, durability: 1 },
    trickery: { attackModifier: 1, speedModifier: 2, durability: 1 },
  },
  Relic: {
    offense: { attackModifier: 1, charges: 1 },
    defense: { defenseModifier: 1, charges: 1 },
    support: { charges: 1 },
    trickery: { charges: 1 },
  },
  Field: {
    offense: { elementalModifier: 1 },
    defense: { elementalModifier: 1 },
    support: { elementalModifier: 1 },
    trickery: { elementalModifier: 1 },
  },
  Trap: {
    offense: { damage: 2, charges: 1 },
    defense: { charges: 1, damage: 1 },
    support: { damage: 1, charges: 1 },
    trickery: { damage: 1, charges: 1 },
  },
};

// Ability effect per role, flavoured by element where it makes sense.
const ROLE_EFFECTS = {
  offense: { Fire: "burn", Water: "damage", Earth: "damage", Air: "damage", Neutral: "damage" },
  defense: { Fire: "shield", Water: "shield", Earth: "shield", Air: "reflect", Neutral: "shield" },
  support: { Fire: "buff", Water: "healing", Earth: "healing", Air: "buff", Neutral: "healing" },
  trickery: { Fire: "debuff", Water: "freeze", Earth: "root", Air: "debuff", Neutral: "silence" },
};
// A second ability (rarer cards) adds a different flavour.
const SECOND_EFFECTS = {
  offense: { Fire: "damage", Water: "freeze", Earth: "stun", Air: "lifesteal", Neutral: "lifesteal" },
  defense: { Fire: "healing", Water: "healing", Earth: "cleanse", Air: "shield", Neutral: "cleanse" },
  support: { Fire: "healing", Water: "cleanse", Earth: "shield", Air: "healing", Neutral: "buff" },
  trickery: { Fire: "burn", Water: "debuff", Earth: "debuff", Air: "stun", Neutral: "poison" },
};
const SELF_EFFECTS = new Set(["shield", "healing", "buff", "reflect", "cleanse"]);

// When abilities fire, per card type.
const TRIGGERS = {
  Character: { offense: "onAttack", defense: "onDamage", support: "onTurnStart", trickery: "onAttack" },
  Spell: { offense: "manual", defense: "manual", support: "manual", trickery: "manual" },
  Equipment: { offense: "onAttack", defense: "onDamage", support: "onTurnStart", trickery: "onAttack" },
  Relic: { offense: "onTurnStart", defense: "onDamage", support: "onTurnStart", trickery: "onTurnStart" },
  Field: { offense: "onTurnStart", defense: "onTurnStart", support: "onTurnStart", trickery: "onTurnStart" },
  Trap: { offense: "onDamage", defense: "onDamage", support: "onDamage", trickery: "onDamage" },
};

// Number of abilities by rarity (capped by the card type's maximum).
const ABILITY_COUNT = { Common: 1, Uncommon: 1, Rare: 2, Epic: 2, Legendary: 2, Mythic: 2 };

// ---- names ---------------------------------------------------------------------

const ELEMENT_WORDS = {
  Fire: ["Ember", "Cinder", "Blaze", "Ashen", "Flame", "Scorch"],
  Water: ["Tide", "Frost", "Mist", "Coral", "Rain", "Glacier"],
  Earth: ["Stone", "Moss", "Iron", "Thorn", "Granite", "Root"],
  Air: ["Gale", "Storm", "Feather", "Sky", "Zephyr", "Thunder"],
  Neutral: ["Silver", "Echo", "Hollow", "Grey", "Twilight", "Wander"],
};
const SUBTYPE_WORDS = {
  Warrior: ["Champion", "Blade", "Vanguard"],
  Mage: ["Sorcerer", "Seer", "Weaver"],
  Assassin: ["Shade", "Stalker", "Fang"],
  Guardian: ["Warden", "Sentinel", "Bulwark"],
  Healer: ["Mender", "Priestess", "Caretaker"],
  Beast: ["Wolf", "Stag", "Hound"],
  Dragon: ["Wyrm", "Drake", "Wyvern"],
  Attack: ["Strike", "Lance", "Barrage"],
  Healing: ["Mending", "Blessing", "Renewal"],
  Buff: ["Rally", "Anthem", "Surge"],
  Debuff: ["Curse", "Hex", "Blight"],
  Control: ["Bind", "Snare", "Grip"],
  Summoning: ["Calling", "Summons", "Rite"],
  Counter: ["Riposte", "Rebuke", "Retort"],
  Utility: ["Ward", "Veil", "Barrier"],
  Weapon: ["Blade", "Spear", "Axe"],
  Armour: ["Mail", "Plate", "Cuirass"],
  Helmet: ["Helm", "Crown", "Visor"],
  Accessory: ["Charm", "Ring", "Amulet"],
  Artifact: ["Orb", "Idol", "Sigil"],
  Offensive: ["Brand", "Totem", "Fang"],
  Defensive: ["Aegis", "Ward", "Shell"],
  Elemental: ["Prism", "Core", "Heart"],
  Resource: ["Font", "Well", "Chalice"],
  Weather: ["Squall", "Downpour", "Haze"],
  Terrain: ["Highlands", "Marsh", "Grove"],
  "Elemental Zone": ["Nexus", "Rift", "Sanctum"],
  Hazard: ["Wastes", "Maelstrom", "Pit"],
  Damage: ["Snare", "Spikes", "Mine"],
  Immobilize: ["Net", "Trap", "Shackles"],
};

const pick = (random, list) => list[Math.floor(random() * list.length)];

/** A two-word name like "Ember Warden" for a card of this element and subtype. */
export function generateName(element, subtype, random = Math.random) {
  return `${pick(random, ELEMENT_WORDS[element] ?? ELEMENT_WORDS.Neutral)} ${pick(random, SUBTYPE_WORDS[subtype] ?? ["Card"])}`;
}

const ROLE_FLAVOUR = {
  offense: "strikes first and asks questions never",
  defense: "stands where others fall",
  support: "keeps its allies in the fight",
  trickery: "turns a foe's strength against them",
};

// ---- stats ---------------------------------------------------------------------

function clampAttr(key, value) {
  const def = ATTRIBUTES[key];
  if (!def) return value;
  const min = def.min ?? 0;
  const max = def.max ?? 99;
  return Math.max(min, Math.min(max, Math.round(value)));
}

/** Scales the focus attributes so the stats use about STAT_FILL of the stat budget. */
function fillStats(card, focus) {
  const keys = Object.keys(focus);
  const stats = { ...card.stats };
  // Start every focus attribute at 1 × its weight, then scale them together.
  for (const key of keys) stats[key] = Math.max(ATTRIBUTES[key]?.min ?? 0, focus[key]);
  const target = computeBudget({ ...card, stats }).statLimit * STAT_FILL;
  const fixed = attributeBudget(Object.fromEntries(Object.entries(stats).filter(([k]) => !keys.includes(k))));
  const perUnit = keys.reduce((sum, k) => sum + focus[k] * (ATTRIBUTES[k]?.cost ?? 0), 0);
  const scale = perUnit > 0 ? Math.max(0, target - fixed) / perUnit : 0;
  for (const key of keys) stats[key] = clampAttr(key, focus[key] * scale);
  // Rounding can overshoot slightly: trim the most expensive attribute until within budget.
  for (let guard = 0; guard < 50 && attributeBudget(stats) > computeBudget({ ...card, stats }).statLimit; guard++) {
    const key = keys.reduce((a, b) => (stats[a] * (ATTRIBUTES[a]?.cost ?? 0) >= stats[b] * (ATTRIBUTES[b]?.cost ?? 0) ? a : b));
    stats[key] = clampAttr(key, stats[key] - 1);
  }
  return stats;
}

// ---- abilities -----------------------------------------------------------------

function makeAbility({ effect, trigger, element, index, points, random }) {
  const def = EFFECTS[effect];
  const target = SELF_EFFECTS.has(effect) ? "self" : "enemy";
  const lasting = ["burn", "poison", "buff", "debuff", "freeze", "root", "stun", "silence", "reflect"].includes(effect);
  const base = {
    id: `quick-${index}`,
    name: `${pick(random, ELEMENT_WORDS[element] ?? ELEMENT_WORDS.Neutral)} ${def.label}`,
    icon: def.icon,
    trigger,
    conditions: [],
    target,
    effects: [{ type: effect, value: 1, ...(lasting ? { duration: def.flat ? 1 : 2 } : {}) }],
    modifiers: {},
    auraCost: trigger === "manual" ? 1 : 0,
    cooldown: trigger === "manual" || trigger === "onAttack" ? 1 : 2,
  };
  if (!def.flat) {
    // Score is linear in the effect's value: find the largest value that fits.
    const perPoint = scoreAbility(base) || 1;
    base.effects[0].value = Math.max(1, Math.min(99, Math.floor(points / perPoint)));
  }
  // Flat effects (freeze, stun…) are expensive: lengthen the cooldown until they fit.
  while (scoreAbility(base) > points && base.cooldown < 10) base.cooldown += 1;
  return base;
}

/**
 * Builds a complete card from quick-mode choices.
 * options: { family, element, role, rarity, name?, seed? }
 */
export function generateQuickCard({ family = "Spell", element = "Fire", role = "offense", rarity = "Common", name, seed = 1 } = {}) {
  const random = seededRandom(seed);
  const fam = FAMILIES[family] ?? FAMILIES.Spell;
  const subtype = pick(random, SUBTYPES[fam.id]?.[role] ?? fam.subtypes);
  // Always draw the random name, so typing your own name doesn't change the rest of the card.
  const autoName = generateName(element, subtype, random);
  const cardName = (name && String(name).trim().slice(0, 40)) || autoName;
  const card = createCard({ family: fam.id, subtype, element, rarity, name: cardName });

  // Spells and traps pay with aura: pick a cost, which also raises their budget.
  if (fam.id === "Spell") {
    card.stats.auraCost = 1 + Math.floor(random() * 3);
    if (role === "trickery") Object.assign(card.stats, { target: "enemy", effectType: subtype === "Control" ? "control" : "debuff" });
  }
  if (fam.id === "Trap") card.stats.activationCost = 1 + Math.floor(random() * 2);
  if (fam.id === "Field") card.stats.affectedTargets = role === "support" || role === "defense" ? "allies" : "enemies";

  card.stats = fillStats(card, STAT_FOCUS[fam.id]?.[role] ?? {});

  // Abilities share what's left of the ability budget.
  const count = Math.min(fam.maxAbilities, ABILITY_COUNT[rarity] ?? 1);
  const budget = fam.abilityBudget * ABILITY_FILL;
  const trigger = TRIGGERS[fam.id]?.[role] ?? "manual";
  const effects = [ROLE_EFFECTS[role][element] ?? "damage", SECOND_EFFECTS[role][element] ?? "healing"];
  const shares = count === 1 ? [1] : [0.6, 0.4];
  card.abilities = shares.map((share, i) =>
    makeAbility({ effect: effects[i], trigger, element, index: i, points: budget * share, random })
  );
  // Never over the ability budget, even after rounding.
  while (resolveAbilities(card.abilities).reduce((s, a) => s + scoreAbility(a), 0) > fam.abilityBudget && card.abilities.length > 1) {
    card.abilities.pop();
  }

  card.description = `${cardName} ${ROLE_FLAVOUR[role]}.`;
  card.tags = [role, element.toLowerCase(), subtype.toLowerCase()];
  card.visual.art.seed = card.id;
  return card;
}
