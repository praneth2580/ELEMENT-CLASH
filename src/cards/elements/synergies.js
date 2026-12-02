// Configurable elemental synergies. Pure data: add or edit entries here.
// Nothing in the renderer knows about specific combinations — it only shows
// whatever findSynergy() returns.
//
// `duel` is what the synergy does in a duel: it triggers when you play cards
// of both elements in the same turn (see resolveCard in scripts/rules.js).
// kind: burn | root | chill | blast | shatter | veil.

export const SYNERGIES = [
  {
    id: "firestorm",
    name: "Firestorm",
    elements: ["Fire", "Air"],
    description: "Wind fans the flames: burn effects spread to every enemy.",
    duel: { kind: "burn", value: 4, duration: 3, text: "Burn the foe for 4 a turn for 3 turns." },
    effect: { type: "burn", target: "allEnemies", strengthBonus: 0.25 },
  },
  {
    id: "mudslide",
    name: "Mudslide",
    elements: ["Water", "Earth"],
    description: "Saturated ground gives way: enemies are rooted for a turn.",
    duel: { kind: "root", value: 1, text: "Root: the foe gets 1 less aura next turn." },
    effect: { type: "root", target: "allEnemies", duration: 1 },
  },
  {
    id: "frost-cyclone",
    name: "Frost Cyclone",
    elements: ["Water", "Air"],
    description: "A freezing gale: chance to freeze and slow the target.",
    duel: { kind: "chill", value: 6, text: "Chill: the foe's next attack deals −6." },
    effect: { type: "freeze", target: "enemy", chance: 0.35 },
  },
  {
    id: "steam-explosion",
    name: "Steam Explosion",
    elements: ["Fire", "Water"],
    description: "Opposites collide: a burst of damage that ignores shields.",
    duel: { kind: "blast", value: 8, text: "Deal 8 damage that ignores shield." },
    effect: { type: "damage", target: "allEnemies", piercing: 1 },
  },
  {
    id: "magma-surge",
    name: "Magma Surge",
    elements: ["Fire", "Earth"],
    description: "Molten rock: damage plus armour break.",
    duel: { kind: "shatter", value: 5, text: "Break half the foe's shield, then deal 5 damage." },
    effect: { type: "damage", target: "enemy", armorBreak: 0.2 },
  },
  {
    id: "sandstorm",
    name: "Sandstorm",
    elements: ["Earth", "Air"],
    description: "Blinding grit: enemies lose accuracy.",
    duel: { kind: "veil", value: 6, text: "Block 6 damage from the next hit and draw a card." },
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
