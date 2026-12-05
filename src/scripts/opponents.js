// The AI opponents. Story rivals are hand-written: a name, a kind (rogue
// human, monster or beast), a portrait, lines of dialogue, a favourite
// element, a deck style and a play style that changes how the AI scores its
// cards (see `style` in Ai.js). Every other level of the endless journey has a
// generated encounter (see encounters.js); getOpponent() resolves both.

import { CARDS } from "./cardPool";
import { buildThemedDeck, counterElement, deckSummary, withBoardSlots } from "./deckRules";
import { DECK_COMPOSITION, ELEMENTS } from "./rules";
import { generateEncounter, hasEncounter } from "./encounters";

const ALL_RARITIES = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];

export const OPPONENTS = [
  {
    id: "pip",
    kind: "human",
    species: "apprentice",
    shortName: "Pip",
    name: "Pip Emberwick",
    title: "The Eager Apprentice",
    unlockLevel: 1,
    tier: 1,
    elements: ["Fire", "Air"],
    personality: "Clumsy & cheerful",
    bio: "A first-year pyromancer who has read every book on dueling and remembered about half of each. Pip sets things on fire with great enthusiasm — occasionally the right things.",
    playStyle: "Plays Common cards and often picks the wrong one.",
    ai: { randomChance: 0.4, noise: 8 },
    deck: { rarities: ["Common"] },
    reward: { win: 30, draw: 15, loss: 10, xpWin: 60, xpLoss: 20 },
    portrait: { art: "pip", bg: ["#2a0c05", "#e8682a"], kind: "human", skin: "#e8c4a0", hair: "#a5451f", head: "messy", outfit: "robe", outfitColor: "#6a2a10", age: "young", mouth: "grin", freckles: true, accent: "#ff9a4a" },
    lines: {
      intro: ["Oh! A real duel! Okay, okay — fire is hot, fire is good. Let's go!", "I practised this one in the mirror!"],
      dealtBig: ["Did… did that actually work?!", "Ha! Take THAT! …Sorry. Are you okay?"],
      tookBig: ["Ow ow ow! That's in no book I've read!", "Hey! I wasn't ready!"],
      low: ["Is it too late to forfeit? Kidding! …Mostly.", "Okay, new plan. New plan!"],
      win: ["I WON? Wait till the Academy hears about this!"],
      lose: ["Good game! Can I see your deck? For… research."],
    },
  },
  {
    id: "mara",
    kind: "human",
    species: "healer",
    shortName: "Mara",
    name: "Mara Tidecaller",
    title: "Keeper of the Still Waters",
    unlockLevel: 2,
    tier: 2,
    elements: ["Water", "Earth"],
    personality: "Patient & defensive",
    bio: "A calm healer from the coastal shrines. Mara believes every fight is won by whoever stays standing longest, and she plans to stay standing.",
    playStyle: "Shields up, heals often, and waits for you to run out of steam.",
    ai: { randomChance: 0.12, noise: 3, style: { safety: 1.3, protection: 1.0, damage: 0.9 } },
    deck: { rarities: ["Common", "Uncommon"], composition: { Attack: 8, Defend: 6, Heal: 6 } },
    reward: { win: 40, draw: 20, loss: 12, xpWin: 80, xpLoss: 25 },
    portrait: { art: "mara", bg: ["#03111c", "#2aa3d6"], kind: "human", skin: "#b98260", hair: "#e8e2d4", head: "hood", outfit: "robe", outfitColor: "#0c3a48", age: "old", mouth: "calm", accent: "#7fdcff" },
    lines: {
      intro: ["The tide is patient. So am I.", "Breathe. Then strike — if you must."],
      dealtBig: ["Even still water can drown.", "The current turns."],
      tookBig: ["A wave breaks. The sea remains.", "Hm. You hit harder than you look."],
      low: ["The tide goes out… but it always returns.", "Not yet."],
      win: ["You fought well. Rest, and return stronger."],
      lose: ["The sea bows to you today. Well played."],
    },
  },
  {
    id: "brakk",
    kind: "monster",
    species: "troll",
    shortName: "Brakk",
    name: "Brakk Stonefist",
    title: "The Unmovable",
    unlockLevel: 4,
    tier: 3,
    elements: ["Earth", "Fire"],
    personality: "Loud & aggressive",
    bio: "A hill troll who has held the high pass for forty winters and eaten most of the people who argued about it. Brakk settles everything the same way: he hits first, then he hits again.",
    playStyle: "All-out attack. Almost never shields or heals.",
    ai: { randomChance: 0.08, noise: 2, style: { damage: 1.35, safety: 0.75, protection: 0.3 } },
    deck: { rarities: ["Common", "Uncommon"], composition: { Attack: 14, Defend: 3, Heal: 3 } },
    reward: { win: 50, draw: 25, loss: 15, xpWin: 100, xpLoss: 30 },
    portrait: { art: "brakk", bg: ["#1d180c", "#9a8a4a"], kind: "monster", species: "troll", skin: "#7a7f6a", accent: "#ffb347" },
    lines: {
      intro: ["BRAKK SMASH. Then Brakk talk. Mostly smash.", "Stand still. This hurts less."],
      dealtBig: ["HA! FELT THAT, DID YOU?", "Rocks don't miss!"],
      tookBig: ["Grr. Good hit. Brakk hits back harder.", "That tickled. Mostly."],
      low: ["Brakk… is not… done!", "Mountains crumble slow."],
      win: ["BRAKK WINS! Come back when you're made of stone."],
      lose: ["Hmph. You're tougher than granite. Respect."],
    },
  },
  {
    id: "zephyra",
    kind: "human",
    species: "rogue",
    shortName: "Zephyra",
    name: "Zephyra Galewhisper",
    title: "The Laughing Wind",
    unlockLevel: 6,
    tier: 4,
    elements: ["Air", "Water"],
    personality: "Tricky & playful",
    bio: "A sky-thief who robs airships for sport and duelists for practice. Zephyra fights dirty, laughs about it, and is gone before the wind changes.",
    playStyle: "Spends aura freely on debuffs and damage over time.",
    ai: { randomChance: 0.04, noise: 1.2, style: { dot: 1.4, buff: 0.8, aura: 0.25, protection: 0.7 } },
    deck: { rarities: ["Common", "Uncommon", "Rare"] },
    reward: { win: 60, draw: 30, loss: 18, xpWin: 120, xpLoss: 35 },
    portrait: { art: "zephyra", bg: ["#0c1320", "#b7dbe8"], kind: "human", skin: "#d9a77f", hair: "#1b1410", head: "bandana", mask: true, outfit: "leather", scar: true, mouth: "smirk", accent: "#a8e4f0" },
    lines: {
      intro: ["Ooh, a new playmate! Try to keep up~", "Did you feel that breeze? That was me, sizing you up."],
      dealtBig: ["Whoosh! Didn't see that coming, did you?", "Oops~ Was that your HP?"],
      tookBig: ["Rude! I was enjoying myself!", "Okay, that one stung."],
      low: ["The wind's changing… for one of us.", "Fine, fine, I'll stop playing around."],
      win: ["Blown away! Better luck next gust~"],
      lose: ["Ha! You caught the wind. I like you."],
    },
  },
  {
    id: "ignis",
    kind: "beast",
    species: "drake",
    shortName: "Ignis",
    name: "Ignis",
    title: "The Ember Lord",
    unlockLevel: 8,
    tier: 5,
    elements: ["Fire", "Earth"],
    personality: "Proud & relentless",
    bio: "An ancient ember drake, master of the Ember Court and Pip's long-suffering teacher. Ignis does not lose his temper. He breathes it.",
    playStyle: "Strong cards and relentless pressure.",
    ai: { randomChance: 0, noise: 0.5, style: { damage: 1.15 } },
    deck: {
      rarities: ["Common", "Uncommon", "Rare", "Epic"],
      composition: { Attack: 12, Defend: 4, Heal: 4 },
      rarityWeights: { Common: 0.5, Uncommon: 1.5, Rare: 4, Epic: 6 },
    },
    reward: { win: 80, draw: 40, loss: 20, xpWin: 150, xpLoss: 40 },
    portrait: { art: "ignis", bg: ["#2a0805", "#ff5a1f"], kind: "beast", species: "drake", skin: "#5a1a0e", accent: "#ff7a2f", crowned: true },
    lines: {
      intro: ["Pip speaks of you. Let us see if the praise is earned.", "Kneel to the flame — or burn standing."],
      dealtBig: ["Embers become infernos.", "Feel the heat of the Court."],
      tookBig: ["Interesting. Few have struck me so.", "You fan the flames. Unwise."],
      low: ["A fire is most dangerous when it's dying.", "You will not extinguish me."],
      win: ["Ash and ember. Train harder."],
      lose: ["…Well fought. The Court will remember your name."],
    },
  },
  {
    id: "nyx",
    kind: "monster",
    species: "lich",
    shortName: "Nyx",
    name: "Nyx",
    title: "The Void Archmage",
    unlockLevel: 10,
    tier: 6,
    elements: [],
    counterPicks: true,
    personality: "Cold & calculating",
    bio: "Nyx studied all four elements and found them wanting. When death came for her, she studied that too — and kept going. She reads your deck before the duel and brings exactly what beats it.",
    playStyle: "Builds a deck to counter your main element. Plays almost perfectly.",
    ai: { randomChance: 0, noise: 0 },
    deck: {
      rarities: ALL_RARITIES,
      composition: { Attack: 12, Defend: 4, Heal: 4 },
      rarityWeights: { Common: 1, Uncommon: 2, Rare: 4, Epic: 6, Legendary: 8 },
    },
    reward: { win: 100, draw: 50, loss: 25, xpWin: 180, xpLoss: 45 },
    portrait: { art: "nyx", bg: ["#0b0716", "#7c3aed"], kind: "monster", species: "lich", skin: "#c9c2ad", accent: "#c084fc" },
    lines: {
      intro: ["I have already seen your deck. I have already seen your defeat.", "Elements are tools. You are merely holding them wrong."],
      dealtBig: ["Predictable.", "As calculated."],
      tookBig: ["An anomaly. Noted.", "Hm. A variable I did not weigh."],
      low: ["Recalculating.", "This outcome was… improbable."],
      win: ["The void is patient. It always wins."],
      lose: ["You broke the pattern. Fascinating."],
    },
  },
  {
    id: "sovereign",
    kind: "monster",
    species: "sovereign",
    shortName: "The Sovereign",
    name: "The Elemental Sovereign",
    title: "Crown of the Four Winds",
    unlockLevel: 12,
    tier: 7,
    boss: true,
    maxHP: 110,
    elements: ["Fire", "Water", "Earth", "Air"],
    personality: "Ancient & absolute",
    bio: "A colossus of stone and storm, crowned in living fire, that has ruled the mountain for a thousand years. The Sovereign starts every duel with 110 HP.",
    playStyle: "Boss: 110 HP, plays all four elements with a legendary deck.",
    ai: { randomChance: 0, noise: 0 },
    deck: {
      rarities: ALL_RARITIES,
      composition: { Attack: 12, Defend: 4, Heal: 4 },
      rarityWeights: { Common: 1, Uncommon: 2, Rare: 3, Epic: 4, Legendary: 5 },
    },
    reward: { win: 200, draw: 80, loss: 30, xpWin: 300, xpLoss: 60 },
    portrait: { art: "sovereign", bg: ["#0c0d12", "#e2c46c"], kind: "monster", species: "sovereign", skin: "#3a3a40", accent: "#fde68a" },
    lines: {
      intro: ["Fire. Water. Earth. Air. I am all of them. What are you?", "Another challenger climbs the mountain. Another falls."],
      dealtBig: ["The elements answer to me.", "Kneel."],
      tookBig: ["…You draw blood. It has been an age.", "Impressive. Futile, but impressive."],
      low: ["Impossible…", "The four winds still blow!"],
      win: ["The crown remains. Rise again, little spark."],
      lose: ["At last… a worthy heir. The crown is yours."],
    },
  },
];

export const OPPONENT_BY_ID = Object.fromEntries(OPPONENTS.map((o) => [o.id, o]));
export const STORY_LEVELS = new Set(OPPONENTS.map((o) => o.unlockLevel));

const WILD_ID = /^wild-(\d{1,5})$/;
const generated = new Map();

/** Level of a generated encounter id ("wild-37" → 37), or null. */
export function encounterLevel(id) {
  const m = WILD_ID.exec(String(id));
  const level = m ? Number(m[1]) : null;
  return level && hasEncounter(level, STORY_LEVELS) ? level : null;
}

/** True for story rivals and for valid generated encounter ids. */
export function isOpponentId(id) {
  return Boolean(OPPONENT_BY_ID[id]) || encounterLevel(id) !== null;
}

export function getOpponent(id) {
  if (OPPONENT_BY_ID[id]) return OPPONENT_BY_ID[id];
  const level = encounterLevel(id);
  if (level === null) return OPPONENTS[0];
  if (!generated.has(level)) generated.set(level, generateEncounter(level));
  return generated.get(level);
}

/** Every opponent (story + generated) that unlocks at `level`. */
export function opponentsAtLevel(level) {
  const story = OPPONENTS.filter((o) => o.unlockLevel === level);
  return hasEncounter(level, STORY_LEVELS) ? [...story, getOpponent(`wild-${level}`)] : story;
}

/** Every opponent unlocking at or below `level`, in journey order. */
export function opponentsUpTo(level) {
  const out = [];
  for (let l = 1; l <= level; l++) out.push(...opponentsAtLevel(l));
  return out;
}

export function pickLine(opponent, event, random = Math.random) {
  const lines = opponent.lines?.[event] ?? [];
  return lines.length ? lines[Math.floor(random() * lines.length)] : null;
}

/** Builds the opponent's deck (card ids) for a match against `playerDeckIds`. */
export function buildOpponentDeck(opponentOrId, playerDeckIds = [], random = Math.random) {
  const opponent = typeof opponentOrId === "string" ? getOpponent(opponentOrId) : opponentOrId;
  const pool = CARDS.filter((card) => opponent.deck.rarities.includes(card.rarity));

  let elements = opponent.elements;
  if (opponent.counterPicks) {
    const shuffled = [...ELEMENTS].sort(() => random() - 0.5);
    const playerMain = deckSummary(playerDeckIds).mainElements[0];
    const counter = playerMain ? counterElement(playerMain) : shuffled[0];
    elements = [counter, shuffled.find((el) => el !== counter && el !== playerMain)];
  }

  // Everyone brings some board cards: more as foes get tougher.
  const boardSlots = opponent.deck.board ?? Math.min(6, 3 + Math.floor((opponent.tier ?? 1) / 2));
  return buildThemedDeck({
    elements,
    pool,
    random,
    composition: withBoardSlots(opponent.deck.composition ?? DECK_COMPOSITION, boardSlots),
    rarityWeights: opponent.deck.rarityWeights,
  });
}
