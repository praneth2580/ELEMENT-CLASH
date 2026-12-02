// Configurable elemental synergies. Pure data: add or edit entries here.
// Nothing in the renderer knows about specific combinations — it only shows
// whatever findSynergy() returns.

export const SYNERGIES = [
  {
    id: "firestorm",
    name: "Firestorm",
    elements: ["Fire", "Air"],
    description: "Wind fans the flames: burn effects spread to every enemy.",
    effect: { type: "burn", target: "allEnemies", strengthBonus: 0.25 },
  },
  {
    id: "mudslide",
    name: "Mudslide",
    elements: ["Water", "Earth"],
    description: "Saturated ground gives way: enemies are rooted for a turn.",
    effect: { type: "root", target: "allEnemies", duration: 1 },
  },
  {
    id: "frost-cyclone",
    name: "Frost Cyclone",
    elements: ["Water", "Air"],
    description: "A freezing gale: chance to freeze and slow the target.",
    effect: { type: "freeze", target: "enemy", chance: 0.35 },
  },
  {
    id: "steam-explosion",
    name: "Steam Explosion",
    elements: ["Fire", "Water"],
    description: "Opposites collide: a burst of damage that ignores shields.",
    effect: { type: "damage", target: "allEnemies", piercing: 1 },
  },
  {
    id: "magma-surge",
    name: "Magma Surge",
    elements: ["Fire", "Earth"],
    description: "Molten rock: damage plus armour break.",
    effect: { type: "damage", target: "enemy", armorBreak: 0.2 },
  },
  {
    id: "sandstorm",
    name: "Sandstorm",
    elements: ["Earth", "Air"],
    description: "Blinding grit: enemies lose accuracy.",
    effect: { type: "debuff", target: "allEnemies", stat: "accuracy", amount: 0.15 },
  },
];

const key = (a, b) => [a, b].sort().join("+");
const BY_PAIR = Object.fromEntries(SYNERGIES.map((s) => [key(...s.elements), s]));

/** The synergy formed by two elements, or null. Order doesn't matter. */
export function findSynergy(a, b) {
  if (!a || !b || a === b) return null;
  return BY_PAIR[key(a, b)] ?? null;
}

/** Every synergy an element takes part in. */
export function synergiesFor(element) {
  return SYNERGIES.filter((s) => s.elements.includes(element));
}
