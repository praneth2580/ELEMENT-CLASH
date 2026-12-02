// Card keywords: the extra rule that gives an Uncommon-or-better card its own
// identity (Common cards stay simple). Pure data + text; the duel engine
// resolves them in rules.js.
//
// value: the keyword's number on the card (damage per card for Chain, damage
// returned for Thorns, …); keywords without a number leave it out.
// effects: the closest generic ability effects, so the card workshop's
// balance meter and validator can price the keyword (display only).

export const KEYWORDS = {
  pierce: {
    name: "Pierce",
    icon: "target",
    types: ["Attack"],
    effects: () => [{ type: "damage", value: 4 }],
    describe: () => "Ignores shield.",
  },
  drain: {
    name: "Drain",
    icon: "lifesteal",
    types: ["Attack"],
    effects: () => [{ type: "lifesteal", value: 4 }],
    describe: () => "Heal for half the damage dealt to HP.",
  },
  chain: {
    name: "Chain",
    icon: "bolt",
    types: ["Attack"],
    effects: (v) => [{ type: "buff", value: v ?? 3 }],
    describe: (v) => `+${v} damage for each card you already played this turn.`,
  },
  finisher: {
    name: "Finisher",
    icon: "skull",
    types: ["Attack"],
    effects: () => [{ type: "damage", value: 4 }],
    describe: () => "+50% damage if the foe is at half HP or less.",
  },
  swift: {
    name: "Swift",
    icon: "forward",
    types: ["Attack", "Defend", "Heal"],
    effects: () => [{ type: "buff", value: 3 }],
    describe: () => "Draw a card.",
  },
  thorns: {
    name: "Thorns",
    icon: "reflect",
    types: ["Defend"],
    effects: (v) => [{ type: "damage", value: v ?? 5 }],
    describe: (v) => `The next attack against you before your next turn takes ${v} damage back.`,
  },
  fortify: {
    name: "Fortify",
    icon: "shield",
    types: ["Defend"],
    effects: () => [{ type: "shield", value: 5 }],
    describe: () => "Your shield doesn't wear off at the start of your next turn.",
  },
  energize: {
    name: "Energize",
    icon: "aura",
    types: ["Defend", "Heal"],
    effects: () => [{ type: "buff", value: 3 }],
    describe: () => "+1 aura next turn.",
  },
  cleanse: {
    name: "Cleanse",
    icon: "cleanse",
    types: ["Heal"],
    effects: () => [{ type: "cleanse" }],
    describe: () => "Remove your burns and weakness.",
  },
  overflow: {
    name: "Overflow",
    icon: "heart",
    types: ["Heal"],
    effects: () => [{ type: "shield", value: 4 }],
    describe: () => "Healing above max HP becomes shield.",
  },
};

export const KEYWORD_IDS = Object.keys(KEYWORDS);

/** Keyword ids a card of `type` can have. */
export const keywordsFor = (type) => KEYWORD_IDS.filter((id) => KEYWORDS[id].types.includes(type));

/** Rules text for a card's keyword ({ type, value }). */
export function describeKeyword(keyword) {
  const def = keyword && KEYWORDS[keyword.type];
  return def ? def.describe(keyword.value) : "";
}
