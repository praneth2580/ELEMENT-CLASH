// Deterministic card-pool generator. The same seed always produces the same
// pool, so src/cards.json can be regenerated (see the #/gen page).
//
// Design:
//  - 25 cards per element: 9 Attack, 8 Defend, 8 Heal.
//  - Every card costs 1–3 aura to play (you get 3 a turn). Value follows the
//    cost; rarity adds a little power on top and a higher cost. The Commons
//    of each element and type cost 1, 2 and 3 (see spreadCommonCosts).
//  - Common cards are simple: main effect + special. Uncommon and better also
//    get a keyword (Pierce, Thorns, …) that gives them their own identity.
//  - Names and ids never change with balance tweaks: the main random stream
//    makes exactly the same calls as the original generator, and keywords
//    use a second stream.

import { KEYWORDS, keywordsFor } from "./keywords";

export const ELEMENTS = ["Fire", "Water", "Earth", "Air"];
export const TYPES = ["Attack", "Defend", "Heal"];
export const RARITIES = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
export const SPECIAL_TYPES = ["damage-over-time", "heal", "block", "buff", "debuff"];

// How many cards of each rarity exist per element and type.
const RARITY_SLOTS = {
  Attack: { Common: 3, Uncommon: 2, Rare: 2, Epic: 1, Legendary: 1 },
  Defend: { Common: 3, Uncommon: 3, Rare: 1, Epic: 1 },
  Heal: { Common: 3, Uncommon: 2, Rare: 2, Epic: 1 },
};

// Per rarity: aura cost range, special strength range, and a flat bonus on
// the main value. Main value = VALUE_BASE + VALUE_PER_AURA × cost + bonus + 0–2.
const POWER = {
  Common: { cost: [1, 1], special: [3, 4], bonus: 0 },
  Uncommon: { cost: [1, 2], special: [3, 5], bonus: 1 },
  Rare: { cost: [2, 2], special: [4, 6], bonus: 2 },
  Epic: { cost: [2, 3], special: [5, 7], bonus: 3 },
  Legendary: { cost: [3, 3], special: [6, 8], bonus: 4 },
};
const VALUE_BASE = 3;
const VALUE_PER_AURA = 5;
// Specials grow with the card's cost too.
const SPECIAL_PER_EXTRA_AURA = 2;

// Healing is scaled down so attacks win races and games end.
const TYPE_VALUE_SCALE = { Attack: 1, Defend: 1.05, Heal: 0.7 };

// Keyword numbers (only some keywords have one).
const KEYWORD_VALUES = { chain: [3, 4], thorns: [4, 7] };

const SPECIAL_NAMES = {
  "damage-over-time": "Damage-over-time",
  heal: "Heal",
  block: "Block",
  buff: "Buff",
  debuff: "Debuff",
};

const PREFIXES = {
  "damage-over-time": ["Burning", "Venomous", "Lingering", "Searing"],
  heal: ["Restoring", "Healing", "Mending", "Renewing"],
  block: ["Shielded", "Guarded", "Fortified", "Warded"],
  buff: ["Empowered", "Energized", "Blessed", "Rallying"],
  debuff: ["Cursed", "Weakening", "Corrupting", "Draining"],
};

const BASE_NAMES = {
  Fire: {
    Attack: ["Flame Strike", "Inferno Slash", "Blazing Jab", "Ember Volley", "Magma Fist"],
    Defend: ["Ember Wall", "Flare Guard", "Ashen Shield", "Cinder Ward", "Heat Veil"],
    Heal: ["Smoldering Spirit", "Ash Revival", "Flame Mender", "Phoenix Breath", "Hearth Glow"],
  },
  Water: {
    Attack: ["Wave Crash", "Tide Jab", "Frosted Strike", "Riptide Lash", "Hail Barrage"],
    Defend: ["Tide Barrier", "Ice Shell", "Mist Guard", "Glacier Wall", "Coral Shield"],
    Heal: ["Soothing Stream", "Rainfall Blessing", "Aqua Recovery", "Spring Water", "Dew Embrace"],
  },
  Earth: {
    Attack: ["Stone Slam", "Boulder Bash", "Terra Punch", "Quake Stomp", "Thorn Lance"],
    Defend: ["Rock Shield", "Earth Wall", "Granite Guard", "Bark Skin", "Iron Root"],
    Heal: ["Earthen Embrace", "Nature's Touch", "Soil Healing", "Moss Poultice", "Bloom Ritual"],
  },
  Air: {
    Attack: ["Gale Slash", "Wind Cutter", "Cyclone Shot", "Thunder Clap", "Squall Dart"],
    Defend: ["Wind Cloak", "Breeze Barrier", "Feather Guard", "Cloud Veil", "Vortex Ward"],
    Heal: ["Breath of Life", "Sky Restoration", "Airborne Heal", "Zephyr Mend", "Fresh Breeze"],
  },
};

/** Small, fast seeded PRNG (mulberry32). Returns a function like Math.random. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/'/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function generateCardPool(seed = 2580) {
  const random = seededRandom(seed);
  const inRange = ([min, max], roll) => min + Math.floor(roll * (max - min + 1));
  const pick = (list) => list[Math.floor(random() * list.length)];
  // Second stream for keywords, so the main stream (names, ids) is unchanged.
  const keywordRandom = seededRandom((seed ^ 0x9e3779b9) >>> 0);

  const cards = [];
  const usedNames = new Set();

  for (const element of ELEMENTS) {
    for (const type of TYPES) {
      // Cycle through special types so every element/type gets variety.
      const specials = [...SPECIAL_TYPES].sort(() => random() - 0.5);
      let specialIndex = 0;
      const keywords = keywordsFor(type).sort(() => keywordRandom() - 0.5);
      let keywordIndex = 0;

      for (const [rarity, count] of Object.entries(RARITY_SLOTS[type])) {
        for (let i = 0; i < count; i++) {
          const specialType = specials[specialIndex++ % specials.length];
          const power = POWER[rarity];

          let name;
          do {
            name = `${pick(PREFIXES[specialType])} ${pick(BASE_NAMES[element][type])}`;
          } while (usedNames.has(name));
          usedNames.add(name);

          // Same order and number of draws from `random` as the original generator.
          const specialRoll = random();
          const durationRoll = specialType === "damage-over-time" ? random() : null;
          const valueRoll = random();
          const cost = inRange(power.cost, random());

          const special = {
            name: SPECIAL_NAMES[specialType],
            type: specialType,
            value: inRange(power.special, specialRoll) + (cost - 1) * SPECIAL_PER_EXTRA_AURA,
          };
          if (specialType === "damage-over-time") {
            special.value = Math.round(special.value * 1.4); // spread over several rounds
            special.duration = inRange([2, 4], durationRoll);
          }

          const raw = VALUE_BASE + VALUE_PER_AURA * cost + power.bonus + Math.floor(valueRoll * 3);
          const card = {
            id: slug(name),
            name,
            element,
            type,
            rarity,
            value: Math.round(raw * TYPE_VALUE_SCALE[type]),
            cost,
            special,
          };
          if (rarity !== "Common") {
            const keywordType = keywords[keywordIndex++ % keywords.length];
            card.keyword = { type: keywordType, name: KEYWORDS[keywordType].name };
            const range = KEYWORD_VALUES[keywordType];
            if (range) card.keyword.value = inRange(range, keywordRandom());
          }
          cards.push(card);
        }
      }
    }
  }
  return spreadCommonCosts(cards);
}

// Commons used to all cost 1, so a starter deck was a pile of 1-aura cards.
// Now the three Commons of each element and type cost 1, 2 and 3 (the
// weakest the cheapest), and their numbers grow with the cost.
const COMMON_VALUE_SCALE = { 1: 1, 2: 1.75, 3: 2.2 };
const COMMON_SPECIAL_SCALE = { 1: 1, 2: 1.6, 3: 2 };
const MAX_COMMON_SHIELD = 28; // under the shield cap of 30

function spreadCommonCosts(cards) {
  const groups = new Map();
  for (const card of cards) {
    if (card.rarity !== "Common") continue;
    const key = `${card.element}/${card.type}`;
    groups.set(key, [...(groups.get(key) ?? []), card]);
  }
  for (const group of groups.values()) {
    [...group]
      .sort((a, b) => a.value - b.value)
      .forEach((card, i) => {
        const cost = i + 1;
        card.cost = cost;
        card.value = Math.round(card.value * COMMON_VALUE_SCALE[cost]);
        if (card.type === "Defend") card.value = Math.min(MAX_COMMON_SHIELD, card.value);
        card.special.value = Math.max(1, Math.round(card.special.value * COMMON_SPECIAL_SCALE[cost]));
      });
  }
  return cards;
}
