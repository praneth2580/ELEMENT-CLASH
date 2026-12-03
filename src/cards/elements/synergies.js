// Configurable elemental combos. Pure data: add or edit entries here.
//
// Every pair of elements has a base synergy and three stronger forms. Which
// one a play sets off depends on the elements' *intensity* — how many cards of
// each you've played this turn, counting the card being played — never on luck:
//
//   one of each              → the base synergy          (Fire + Air: Firestorm)
//   two or more of one       → the form leaning that way (Fire ×2 + Air: Wildfire)
//   two or more of each      → the pair's fusion         (Inferno Cyclone)
//
// Each combo fires at most once per turn, so a long chain of two elements can
// set off several in a row (e.g. Fire, Air, Air, Fire → Firestorm, Ember Gust,
// Inferno Cyclone).
//
// `duel` is what a combo does in a duel: one effect or a list of them.
// kind: burn | root | chill | blast | shatter | veil | ward | mend | drain | surge
// (see applySynergy in scripts/rules.js). `effect` is the card-design meaning
// used by fusion cards and the card details page.

const PAIRS = [
  {
    id: "firestorm",
    name: "Firestorm",
    elements: ["Fire", "Air"],
    description: "Wind fans the flames: burn effects spread to every enemy.",
    duel: { kind: "burn", value: 4, duration: 3 },
    effect: { type: "burn", target: "allEnemies", strengthBonus: 0.25 },
    forms: {
      Fire: { id: "wildfire", name: "Wildfire", description: "More fire than wind: the flames take hold and spread.", duel: { kind: "burn", value: 6, duration: 3 } },
      Air: {
        id: "ember-gust",
        name: "Ember Gust",
        description: "More wind than fire: a searing blast that leaves you charged.",
        duel: [{ kind: "blast", value: 6 }, { kind: "surge", value: 1 }],
      },
      fusion: {
        id: "inferno-cyclone",
        name: "Inferno Cyclone",
        description: "A pillar of burning wind.",
        duel: [{ kind: "blast", value: 8 }, { kind: "burn", value: 5, duration: 3 }],
      },
    },
  },
  {
    id: "mudslide",
    name: "Mudslide",
    elements: ["Water", "Earth"],
    description: "Saturated ground gives way: enemies are rooted for a turn.",
    duel: { kind: "root", value: 1 },
    effect: { type: "root", target: "allEnemies", duration: 1 },
    forms: {
      Water: { id: "quagmire", name: "Quagmire", description: "A sucking bog that also soothes your wounds.", duel: [{ kind: "root", value: 1 }, { kind: "mend", value: 6 }] },
      Earth: { id: "landslide", name: "Landslide", description: "The hillside comes down on them.", duel: { kind: "shatter", value: 8 } },
      fusion: {
        id: "primordial-flood",
        name: "Primordial Flood",
        description: "Earth and sea rise together.",
        duel: [{ kind: "root", value: 2 }, { kind: "shatter", value: 6 }],
      },
    },
  },
  {
    id: "frost-cyclone",
    name: "Frost Cyclone",
    elements: ["Water", "Air"],
    description: "A freezing gale: chance to freeze and slow the target.",
    duel: { kind: "chill", value: 6 },
    effect: { type: "freeze", target: "enemy", chance: 0.35 },
    forms: {
      Water: { id: "hailstorm", name: "Hailstorm", description: "Ice falls like stones.", duel: [{ kind: "blast", value: 6 }, { kind: "chill", value: 4 }] },
      Air: { id: "blizzard", name: "Blizzard", description: "A white-out that numbs every limb.", duel: { kind: "chill", value: 10 } },
      fusion: {
        id: "absolute-zero",
        name: "Absolute Zero",
        description: "Everything stops.",
        duel: [{ kind: "blast", value: 6 }, { kind: "chill", value: 8 }, { kind: "root", value: 1 }],
      },
    },
  },
  {
    id: "steam-explosion",
    name: "Steam Explosion",
    elements: ["Fire", "Water"],
    description: "Opposites collide: a burst of damage that ignores shields.",
    duel: { kind: "blast", value: 8 },
    effect: { type: "damage", target: "allEnemies", piercing: 1 },
    forms: {
      Fire: { id: "boiling-burst", name: "Boiling Burst", description: "Water flashes to scalding steam.", duel: [{ kind: "blast", value: 10 }, { kind: "burn", value: 2, duration: 2 }] },
      Water: { id: "steam-veil", name: "Steam Veil", description: "A warm cloud hides and heals you.", duel: [{ kind: "ward", value: 8 }, { kind: "mend", value: 4 }] },
      fusion: { id: "geyser", name: "Geyser", description: "The ground erupts in boiling water.", duel: { kind: "blast", value: 14 } },
    },
  },
  {
    id: "magma-surge",
    name: "Magma Surge",
    elements: ["Fire", "Earth"],
    description: "Molten rock: damage plus armour break.",
    duel: { kind: "shatter", value: 5 },
    effect: { type: "damage", target: "enemy", armorBreak: 0.2 },
    forms: {
      Fire: { id: "lava-flow", name: "Lava Flow", description: "Molten rock creeps forward and keeps burning.", duel: [{ kind: "shatter", value: 6 }, { kind: "burn", value: 3, duration: 2 }] },
      Earth: { id: "obsidian-wall", name: "Obsidian Wall", description: "Cooling lava hardens into armour.", duel: { kind: "ward", value: 10 } },
      fusion: {
        id: "volcanic-eruption",
        name: "Volcanic Eruption",
        description: "The mountain opens.",
        duel: [{ kind: "shatter", value: 10 }, { kind: "burn", value: 3, duration: 3 }],
      },
    },
  },
  {
    id: "sandstorm",
    name: "Sandstorm",
    elements: ["Earth", "Air"],
    description: "Blinding grit: enemies lose accuracy.",
    duel: { kind: "veil", value: 6 },
    effect: { type: "debuff", target: "allEnemies", stat: "accuracy", amount: 0.15 },
    forms: {
      Earth: { id: "dust-bulwark", name: "Dust Bulwark", description: "A wall of packed sand.", duel: { kind: "veil", value: 9 } },
      Air: { id: "razor-winds", name: "Razor Winds", description: "Sand-laden wind that flays and feeds you.", duel: { kind: "drain", value: 7 } },
      fusion: {
        id: "desert-tempest",
        name: "Desert Tempest",
        description: "The desert itself takes to the sky.",
        duel: [{ kind: "veil", value: 6 }, { kind: "chill", value: 6 }, { kind: "blast", value: 6 }],
      },
    },
  },
];

/** Plain-language text for one duel effect. */
export function describeDuelEffect(d) {
  switch (d.kind) {
    case "burn":
      return `burn the foe for ${d.value} a turn for ${d.duration} turns`;
    case "root":
      return `the foe gets ${d.value} less aura next turn`;
    case "chill":
      return `the foe's next attack deals −${d.value}`;
    case "blast":
      return `${d.value} damage that ignores shield`;
    case "shatter":
      return `break half the foe's shield, then ${d.value} damage`;
    case "veil":
      return `block ${d.value} of the next hit and draw a card`;
    case "ward":
      return `gain ${d.value} shield`;
    case "mend":
      return `restore ${d.value} HP`;
    case "drain":
      return `${d.value} damage, healing you for half`;
    case "surge":
      return `+${d.value} aura next turn`;
    default:
      return d.kind;
  }
}

const describe = (duel) => {
  const text = [].concat(duel).map(describeDuelEffect).join(", then ");
  return text[0].toUpperCase() + text.slice(1) + ".";
};

const withText = (combo) => ({ ...combo, duel: { ...[].concat(combo.duel)[0] }, effects: [].concat(combo.duel), text: describe(combo.duel) });

/** The six base synergies (one per pair). Each has `forms` with the stronger versions. */
export const SYNERGIES = PAIRS.map((pair) => {
  const base = withText(pair);
  const forms = Object.fromEntries(
    Object.entries(pair.forms).map(([lean, form]) => [
      lean,
      withText({ ...form, elements: pair.elements, effect: pair.effect, tier: lean === "fusion" ? 3 : 2, lean: lean === "fusion" ? null : lean, base: pair.id }),
    ])
  );
  return { ...base, tier: 1, lean: null, base: pair.id, forms };
});

/** Every combo, base and stronger forms (24). */
export const COMBOS = SYNERGIES.flatMap((s) => [s, ...Object.values(s.forms)]);

const key = (a, b) => [a, b].sort().join("+");
const BY_PAIR = Object.fromEntries(SYNERGIES.map((s) => [key(...s.elements), s]));

/** The base synergy formed by two elements, or null. Order doesn't matter. */
export function findSynergy(a, b) {
  if (!a || !b || a === b) return null;
  return BY_PAIR[key(a, b)] ?? null;
}

/**
 * The combo two elements form at the given intensities (cards of each played
 * this turn, counting the one being played): base, leaning or fusion.
 */
export function comboFor(a, aCount, b, bCount) {
  const base = findSynergy(a, b);
  if (!base || aCount < 1 || bCount < 1) return null;
  const heavyA = aCount >= 2;
  const heavyB = bCount >= 2;
  if (heavyA && heavyB) return base.forms.fusion;
  if (heavyA) return base.forms[a];
  if (heavyB) return base.forms[b];
  return base;
}

/** Every base synergy an element takes part in. */
export function synergiesFor(element) {
  return SYNERGIES.filter((s) => s.elements.includes(element));
}
