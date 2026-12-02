// Traits: lasting powers a side brings into a duel. Foe modifiers (endless
// journey, Rift) and the player's Rift boons are both expressed as traits,
// which the engine applies at the start of the match, at the start of each
// of that side's turns, and when its cards resolve (rules.js).
//
// Every modifier and boon stacks: its traits scale with the number of stacks,
// so difficulty (and power) can grow without limit.

export const EMPTY_TRAITS = Object.freeze({
  maxHp: 0, // extra max HP (flat)
  maxHpPct: 0, // extra max HP (% of base)
  startShield: 0, // shield when the match begins
  startAura: 0, // aura when the match begins
  turnShield: 0, // shield at the start of each own turn
  turnAura: 0, // extra aura at the start of each own turn
  turnRegen: 0, // HP restored at the start of each own turn
  turnThorns: 0, // thorns at the start of each own turn
  turnBlock: 0, // block (next hit) at the start of each own turn
  turnBuff: 0, // +damage on the next attack, renewed each own turn
  burnFoe: 0, // HP the opponent loses at the start of their turns
  attackBonus: 0, // +damage on every attack card
  defendBonus: 0, // +shield on every defend card
  healBonus: 0, // +healing on every heal card
});

/** Adds trait objects together (missing keys count as 0). */
export function mergeTraits(...list) {
  const out = { ...EMPTY_TRAITS };
  for (const t of list) for (const [k, v] of Object.entries(t ?? {})) if (k in out) out[k] += v;
  return out;
}

// ---------------------------------------------------------------- foe modifiers

export const MODIFIERS = {
  armored: {
    name: "Armoured",
    icon: "shield",
    traits: (n) => ({ turnShield: 3 * n }),
    describe: (n) => `Gains ${3 * n} shield at the start of each of its turns.`,
  },
  vigorous: {
    name: "Vigorous",
    icon: "heart",
    traits: (n) => ({ maxHpPct: 12 * n }),
    describe: (n) => `+${12 * n}% max HP.`,
  },
  ferocious: {
    name: "Ferocious",
    icon: "sword",
    traits: (n) => ({ attackBonus: 2 * n }),
    describe: (n) => `Its attacks deal +${2 * n} damage.`,
  },
  arcane: {
    name: "Arcane",
    icon: "aura",
    traits: (n) => ({ turnAura: Math.ceil(n / 2), startAura: n }),
    describe: (n) => `Starts with ${n} aura and gains +${Math.ceil(n / 2)} more each turn.`,
  },
  searing: {
    name: "Searing",
    icon: "burn",
    traits: (n) => ({ burnFoe: 2 * n }),
    describe: (n) => `You lose ${2 * n} HP at the start of each of your turns.`,
  },
  regenerating: {
    name: "Regenerating",
    icon: "heart",
    traits: (n) => ({ turnRegen: 3 * n }),
    describe: (n) => `Heals ${3 * n} HP at the start of each of its turns.`,
  },
  thorned: {
    name: "Thorned",
    icon: "reflect",
    traits: (n) => ({ turnThorns: 3 * n }),
    describe: (n) => `The first attack against it each turn takes ${3 * n} damage back.`,
  },
  warded: {
    name: "Warded",
    icon: "shield",
    traits: (n) => ({ turnBlock: 4 * n }),
    describe: (n) => `Blocks ${4 * n} damage of the first hit it takes each turn.`,
  },
};
export const MODIFIER_IDS = Object.keys(MODIFIERS);

/** Traits from a list of modifiers [{ id, stacks }]. */
export function modifierTraits(modifiers = []) {
  return mergeTraits(...modifiers.map((m) => MODIFIERS[m.id]?.traits(m.stacks) ?? {}));
}

/** Total stacks across modifiers (how dangerous a foe is beyond its base). */
export const modifierWeight = (modifiers = []) => modifiers.reduce((sum, m) => sum + m.stacks, 0);

/**
 * Spreads `count` modifier stacks over a few modifier kinds, picked with the
 * seeded `random` from `pool` (favoured kinds first). At most `kinds`
 * different modifiers, so a foe has a clear identity rather than a soup.
 */
export function rollModifiers(count, random, pool = MODIFIER_IDS, kinds = 3) {
  if (count <= 0) return [];
  const shuffled = [...pool].sort(() => random() - 0.5);
  const chosen = shuffled.slice(0, Math.min(kinds, 1 + Math.floor(count / 3)));
  const stacks = Object.fromEntries(chosen.map((id) => [id, 0]));
  for (let i = 0; i < count; i++) stacks[chosen[Math.floor(random() * chosen.length)]] += 1;
  return chosen.filter((id) => stacks[id] > 0).map((id) => ({ id, stacks: stacks[id] }));
}

// ---------------------------------------------------------------- player boons (Rift)

// heal: instant HP when chosen. maxHp boons also heal by the same amount.
// essence: +% Essence earned for the rest of the run.
export const BOONS = {
  fury: { name: "Fury", icon: "sword", traits: (n) => ({ attackBonus: 2 * n }), describe: () => "Your attacks deal +2 damage." },
  bulwark: { name: "Bulwark", icon: "shield", traits: (n) => ({ startShield: 10 * n }), describe: () => "Start each duel with 10 shield." },
  stoneskin: { name: "Stoneskin", icon: "shield", traits: (n) => ({ defendBonus: 3 * n }), describe: () => "Your Defend cards give +3 shield." },
  mending: { name: "Mending", icon: "heart", traits: (n) => ({ healBonus: 3 * n }), describe: () => "Your Heal cards restore +3 HP." },
  secondWind: { name: "Second Wind", icon: "heart", traits: (n) => ({ turnRegen: 2 * n }), describe: () => "Heal 2 HP at the start of each of your turns." },
  focus: { name: "Focus", icon: "aura", traits: (n) => ({ startAura: 2 * n }), describe: () => "Start each duel with 2 extra aura." },
  spikes: { name: "Spiked Armour", icon: "reflect", traits: (n) => ({ turnThorns: 3 * n }), describe: () => "Thorns 3 at the start of each of your turns." },
  vitality: { name: "Vitality", icon: "heart", maxHp: 12, traits: (n) => ({ maxHp: 12 * n }), describe: () => "+12 max HP (and heal 12)." },
  respite: { name: "Respite", icon: "heart", heal: 30, traits: () => ({}), describe: () => "Heal 30 HP now." },
  greed: { name: "Greed", icon: "shard", essence: 25, traits: () => ({}), describe: () => "+25% Essence for the rest of this run." },
};
export const BOON_IDS = Object.keys(BOONS);

/** Traits from a run's boons ({ id: stacks }). */
export function boonTraits(boons = {}) {
  return mergeTraits(...Object.entries(boons).map(([id, n]) => BOONS[id]?.traits(n) ?? {}));
}
