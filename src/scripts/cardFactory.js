// Deterministic card-pool generator. The same seed always produces the same
// pool, so src/cards.json can be regenerated (see the #/gen page).
//
// Design:
//  - 25 cards per element: 9 Attack, 8 Defend, 8 Heal.
//  - Rarity sets power: higher rarity = bigger value, stronger special,
//    higher aura cost. Deck rules limit copies of rare cards.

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

// [min, max] ranges per rarity.
const POWER = {
  Common: { value: [15, 20], special: [6, 9], cost: [1, 2] },
  Uncommon: { value: [17, 22], special: [8, 11], cost: [2, 3] },
  Rare: { value: [19, 24], special: [10, 13], cost: [3, 4] },
  Epic: { value: [21, 26], special: [12, 15], cost: [4, 5] },
  Legendary: { value: [24, 29], special: [15, 18], cost: [5, 6] },
};

// Healing and shielding are scaled down so attacks win races and games end.
const TYPE_VALUE_SCALE = { Attack: 1, Defend: 0.85, Heal: 0.75 };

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
  const between = ([min, max]) => min + Math.floor(random() * (max - min + 1));
  const pick = (list) => list[Math.floor(random() * list.length)];

  const cards = [];
  const usedNames = new Set();

  for (const element of ELEMENTS) {
    for (const type of TYPES) {
      // Cycle through special types so every element/type gets variety.
      const specials = [...SPECIAL_TYPES].sort(() => random() - 0.5);
      let specialIndex = 0;

      for (const [rarity, count] of Object.entries(RARITY_SLOTS[type])) {
        for (let i = 0; i < count; i++) {
          const specialType = specials[specialIndex++ % specials.length];
          const power = POWER[rarity];

          let name;
          do {
            name = `${pick(PREFIXES[specialType])} ${pick(BASE_NAMES[element][type])}`;
          } while (usedNames.has(name));
          usedNames.add(name);

          const special = {
            name: SPECIAL_NAMES[specialType],
            type: specialType,
            value: between(power.special),
          };
          if (specialType === "damage-over-time") {
            special.value = Math.round(special.value * 1.4); // spread over several rounds
            special.duration = between([2, 4]);
          }

          cards.push({
            id: slug(name),
            name,
            element,
            type,
            rarity,
            value: Math.round(between(power.value) * TYPE_VALUE_SCALE[type]),
            cost: between(power.cost),
            special,
          });
        }
      }
    }
  }
  return cards;
}
