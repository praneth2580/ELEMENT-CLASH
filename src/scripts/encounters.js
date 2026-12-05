// Endless encounters. Beyond (and between) the story rivals, every level of
// the journey has a generated foe: a rogue human, a monster or a beast from
// the region that level belongs to. Generation is deterministic — the foe at
// level 37 is the same for every player and keeps a stable id ("wild-37") —
// so stats, history and saves can refer to it.
//
// Difficulty scales only through knobs the duel engine already supports:
// opponent max HP, AI accuracy (randomChance / noise), AI play style and the
// rarity mix of the opponent's deck.

import { seededRandom } from "./cardFactory";
import { MODIFIER_IDS, modifierWeight } from "./traits";

export const STORY_END_LEVEL = 15; // the Sovereign's arc; the wilds go on forever after
export const ACT_LENGTH = 10;
export const MAX_FOE_HP = 200;
// From this level foes stop getting stronger through accuracy and HP (they're
// maxed out) and start gaining modifiers instead — without limit.
export const SCALING_START_LEVEL = 40;

/** Modifier stacks a foe gets at a level and rank: 0 up to level 40, then one more every 4 levels. */
export function modifierStacks(level, rank = "foe") {
  if (level <= SCALING_START_LEVEL) return 0;
  return Math.floor((level - SCALING_START_LEVEL + 4) / 4) + { foe: 0, elite: 1, boss: 3 }[rank];
}

// Each species leans towards fitting modifiers (golems armour up, trolls regenerate…).
const SPECIES_MODIFIERS = {
  bandit: ["ferocious", "arcane"],
  cultist: ["searing", "arcane"],
  deserter: ["armored", "warded"],
  witchhunter: ["warded", "ferocious"],
  sellsword: ["armored", "ferocious"],
  troll: ["regenerating", "vigorous"],
  ghoul: ["searing", "regenerating"],
  wraith: ["arcane", "warded"],
  lich: ["arcane", "searing"],
  golem: ["armored", "vigorous"],
  wolf: ["ferocious", "vigorous"],
  bear: ["vigorous", "ferocious"],
  boar: ["thorned", "ferocious"],
  spider: ["searing", "thorned"],
  serpent: ["searing", "regenerating"],
  drake: ["searing", "ferocious"],
};

/**
 * Spreads `count` stacks over up to three modifiers: the species' favourites
 * first, then others as the count grows, so foes keep a clear identity.
 */
export function pickModifiers(count, random, species) {
  if (count <= 0) return [];
  const favoured = [...(SPECIES_MODIFIERS[species] ?? [])].sort(() => random() - 0.5);
  const rest = MODIFIER_IDS.filter((id) => !favoured.includes(id)).sort(() => random() - 0.5);
  const kinds = Math.min(3, 1 + Math.floor(count / 4));
  const chosen = [...favoured, ...rest].slice(0, kinds);
  const stacks = Object.fromEntries(chosen.map((id) => [id, 0]));
  // the first pick gets the most: a foe is mostly "an armoured golem", with a bit of something else
  const weights = chosen.map((_, i) => [3, 2, 1][i]);
  const total = weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < count; i++) {
    let roll = random() * total;
    let k = 0;
    while (roll >= weights[k]) roll -= weights[k++];
    stacks[chosen[k]] += 1;
  }
  return chosen.filter((id) => stacks[id] > 0).map((id) => ({ id, stacks: stacks[id] }));
}

// ---- foe kinds ---------------------------------------------------------------
// talk: whether they speak (beasts get narration instead).
// hp: max-HP offset. style: AI personality weights (see Ai.js).
// composition: deck type mix (20 cards).

export const SPECIES = {
  // rogue humans
  bandit: { kind: "human", label: "Bandit", hp: 0, style: { damage: 1.2, safety: 0.9 }, composition: { Attack: 12, Defend: 4, Heal: 4 } },
  cultist: { kind: "human", label: "Cultist", hp: 0, style: { dot: 1.4, buff: 1.1 }, composition: { Attack: 10, Defend: 4, Heal: 6 } },
  deserter: { kind: "human", label: "Deserter", hp: 5, style: { protection: 1.2, safety: 1.1 }, composition: { Attack: 9, Defend: 7, Heal: 4 } },
  witchhunter: { kind: "human", label: "Witch-hunter", hp: 0, style: { damage: 1.15, aura: 0.6 }, composition: { Attack: 11, Defend: 5, Heal: 4 } },
  sellsword: { kind: "human", label: "Sellsword", hp: 5, style: { damage: 1.1, protection: 1.0 }, composition: { Attack: 11, Defend: 5, Heal: 4 } },
  // monsters
  troll: { kind: "monster", label: "Troll", hp: 20, style: { damage: 1.3, safety: 0.7, protection: 0.4 }, composition: { Attack: 13, Defend: 3, Heal: 4 } },
  ghoul: { kind: "monster", label: "Ghoul", hp: -5, style: { dot: 1.5, damage: 1.1, safety: 0.6 }, composition: { Attack: 12, Defend: 2, Heal: 6 } },
  wraith: { kind: "monster", label: "Wraith", hp: 0, style: { dot: 1.3, buff: 0.8 }, composition: { Attack: 10, Defend: 5, Heal: 5 } },
  lich: { kind: "monster", label: "Lich", hp: 10, style: { dot: 1.3, aura: 0.3, safety: 1.1 }, composition: { Attack: 9, Defend: 5, Heal: 6 } },
  golem: { kind: "monster", label: "Golem", hp: 25, style: { protection: 1.4, safety: 1.3, damage: 0.9 }, composition: { Attack: 8, Defend: 8, Heal: 4 } },
  // beasts
  wolf: { kind: "beast", label: "Wolf", hp: -10, style: { damage: 1.4, safety: 0.6, protection: 0.3 }, composition: { Attack: 14, Defend: 3, Heal: 3 } },
  bear: { kind: "beast", label: "Bear", hp: 15, style: { damage: 1.25, safety: 0.8 }, composition: { Attack: 13, Defend: 4, Heal: 3 } },
  boar: { kind: "beast", label: "Boar", hp: 5, style: { damage: 1.35, safety: 0.6, protection: 0.4 }, composition: { Attack: 14, Defend: 4, Heal: 2 } },
  spider: { kind: "beast", label: "Giant spider", hp: -5, style: { dot: 1.6, damage: 1.0 }, composition: { Attack: 12, Defend: 4, Heal: 4 } },
  serpent: { kind: "beast", label: "Serpent", hp: 0, style: { dot: 1.3, damage: 1.15 }, composition: { Attack: 12, Defend: 3, Heal: 5 } },
  drake: { kind: "beast", label: "Drake", hp: 20, style: { damage: 1.3, buff: 1.1 }, composition: { Attack: 13, Defend: 4, Heal: 3 } },
};

export const KIND_LABELS = { human: "Rogue human", monster: "Monster", beast: "Beast" };

// ---- regions -----------------------------------------------------------------

export const REGIONS = [
  {
    id: "borderlands",
    name: "The Borderlands",
    description: "Lawless roads between the academies, where wolves and worse wait for travellers.",
    elements: ["Fire", "Water", "Earth", "Air"],
    species: ["bandit", "wolf", "boar", "deserter", "ghoul", "spider"],
    palette: ["#1d2027", "#8a7a5a"],
  },
  {
    id: "ashen-wastes",
    name: "The Ashen Wastes",
    description: "A burnt country of cinder dunes and smoking vents. Only the desperate cross it.",
    elements: ["Fire", "Earth"],
    species: ["drake", "cultist", "golem", "ghoul", "bandit", "boar"],
    palette: ["#2a0c05", "#e8682a"],
  },
  {
    id: "drowned-coast",
    name: "The Drowned Coast",
    description: "Sunken towns and black tide-pools, haunted by wreckers and things from the deep.",
    elements: ["Water", "Air"],
    species: ["serpent", "wraith", "sellsword", "bandit", "spider", "lich"],
    palette: ["#03111c", "#2aa3d6"],
  },
  {
    id: "thornwood",
    name: "Thornwood Deep",
    description: "An old forest that does not want you in it. Everything here has teeth.",
    elements: ["Earth", "Water"],
    species: ["wolf", "bear", "spider", "troll", "witchhunter", "boar"],
    palette: ["#0d1208", "#9bc24a"],
  },
  {
    id: "stormspire",
    name: "The Stormspire Peaks",
    description: "Lightning-scarred cliffs where deserters hide and drakes nest in the thunder.",
    elements: ["Air", "Fire"],
    species: ["drake", "deserter", "troll", "golem", "witchhunter", "wolf"],
    palette: ["#0c1320", "#b7dbe8"],
  },
  {
    id: "hollow-crypts",
    name: "The Hollow Crypts",
    description: "Catacombs beneath a dead kingdom. The dead here are not resting.",
    elements: ["Earth", "Air", "Water"],
    species: ["lich", "wraith", "ghoul", "cultist", "golem", "spider"],
    palette: ["#07070a", "#c9c2ad"],
  },
];

const WILD_REGIONS = REGIONS.slice(1);

/** Region and act for a level. Levels up to the story end are the Borderlands. */
export function regionForLevel(level) {
  if (level <= STORY_END_LEVEL) return { region: REGIONS[0], act: 0, depth: 1 };
  const act = Math.floor((level - STORY_END_LEVEL - 1) / ACT_LENGTH); // 0-based act after the story
  const region = WILD_REGIONS[act % WILD_REGIONS.length];
  return { region, act: act + 1, depth: Math.floor(act / WILD_REGIONS.length) + 1 };
}

// ---- encounter schedule --------------------------------------------------------

/**
 * Levels with a generated encounter. Up to the story end only the gaps
 * between story rivals get one; after it, every level does.
 * `storyLevels` = the levels where story rivals unlock.
 */
export function hasEncounter(level, storyLevels) {
  if (level < 3) return false;
  if (level <= STORY_END_LEVEL) return !storyLevels.has(level);
  return true;
}

export const encounterRank = (level) =>
  level > STORY_END_LEVEL && (level - STORY_END_LEVEL) % ACT_LENGTH === 0 ? "boss" : level > STORY_END_LEVEL && level % 5 === 0 ? "elite" : "foe";

// ---- names, lines, looks ---------------------------------------------------------

const HUMAN_FIRST = ["Vesk", "Corin", "Maelis", "Dagra", "Holt", "Ysolde", "Bram", "Kesh", "Oriel", "Tamsin", "Rook", "Sella", "Garrick", "Nim", "Vala", "Odo", "Ilse", "Fenn", "Marrow", "Teague"];
const HUMAN_LAST = ["Ashmantle", "Greaves", "Coldwater", "Blackbriar", "Thorne", "Voss", "Harrow", "Kettle", "Duskwood", "Marsh", "Sallow", "Crane", "Hale", "Morrow"];
const EPITHETS = {
  bandit: ["the Knife", "Red-Hand", "of the Crossroads", "the Toll-Taker"],
  cultist: ["the Ash-Sworn", "Voice of the Pyre", "the Hollow-Eyed", "Keeper of Embers"],
  deserter: ["Oath-Breaker", "of the Ninth Banner", "the Lost Captain", "Turncloak"],
  witchhunter: ["the Inquisitor", "Brand-Bearer", "the Unblessed", "of the Silver Writ"],
  sellsword: ["Coin-Sworn", "the Hired Blade", "Ironwage", "the Last Contract"],
};
// Monster and beast names are built from parts (hundreds of combinations),
// so the endless road rarely repeats itself.
const NAME_PARTS = {
  troll: { pre: ["Mud", "Rock", "Moss", "Grit", "Slag", "Bog", "Crag", "Gristle"], post: ["jaw", "gut", "maw", "fist", "hide", "tusk", "brow"] },
  ghoul: { pre: ["Grave", "Crypt", "Ash", "Pale", "Rot", "Marrow", "Hollow", "Bone"], post: ["maw", "gnawer", "crawler", "biter", "feeder", "grin"] },
  wraith: { pre: ["Grey", "Weeping", "Drowned", "Lantern", "Hollow", "Mourning", "Cold"], post: [" Shade", " Whisper", " Bride", " Widow", " Wanderer", " Watcher"] },
  lich: { pre: ["Morvain", "Saint Hollow", "Vael", "Oszrin", "Lady Cinder", "Abbot Nell", "Quorran"], post: [" the Unending", " the Twice-Buried", ", Ossuary King", " the Hungering", ", Keeper of Bones"] },
  golem: { pre: ["Cinder", "Iron", "Basalt", "Rune", "Gate", "Abbey", "Storm"], post: [" Warden", " Sentinel", " Colossus", " Keeper", " Abbot"] },
  wolf: { pre: ["Ash", "Grey", "Frost", "Hollow", "Blood", "Storm", "Bone", "Night", "Scar", "Moon"], post: ["back", "mane", "fang", "howl", "muzzle", "tooth", "pelt", "eye"] },
  bear: { pre: ["Iron", "Moss", "Bone", "Old", "Thorn", "Rime", "Stone"], post: ["hide", "back", "claw", "maul", "pelt", "paw"] },
  boar: { pre: ["Thorn", "Gore", "Tusk", "Bristle", "Mire", "Root", "Ash"], post: ["hide", "bristle", "tusk", "grinder", "snout", "charger"] },
  spider: { pre: ["Silk", "Nine-Eyes", "Web", "Venom", "Dusk", "Hollow", "Ash"], post: [" Widow", " Mother", " Lurker", " Weaver", " Stalker"] },
  serpent: { pre: ["Tide", "Salt", "Brine", "Deep", "Grey", "Reef", "Mire"], post: ["coil", "fang", "scale", "maw", "strike"] },
  drake: { pre: ["Cinder", "Storm", "Ash", "Ember", "Smoke", "Scorch", "Thunder"], post: ["wing", "scale", "throat", "claw", "tail", "spine"] },
};
const DESCRIPTIVE = { troll: "the Bridge-Keeper", ghoul: "the Cellar Thing", wraith: "the Drowned Bride", spider: "the Lurker", serpent: "the Grey Leviathan", bear: "the Thornwood Mother" };

export const LINES = {
  human: {
    bandit: {
      intro: ["Purse, pack and cards. Or we do this the long way.", "Nice deck. Shame to bleed on it."],
      dealtBig: ["That's the toll.", "Should've paid."],
      tookBig: ["Ugh — lucky.", "You'll pay for that."],
      low: ["Hold— hold on, we can talk about this.", "Not like this…"],
      win: ["Pleasure doing business."],
      lose: ["Fine! Take the road. Take it!"],
    },
    cultist: {
      intro: ["The Pyre hungers. You will do.", "Kneel to the ash, or become it."],
      dealtBig: ["Burn and be purified!", "The flame accepts you."],
      tookBig: ["Pain is a prayer.", "The Pyre gives me strength…"],
      low: ["The ash… calls me home…", "Not yet — the rite is unfinished!"],
      win: ["Another offering."],
      lose: ["The flame… will remember you."],
    },
    deserter: {
      intro: ["I've left one war already. Don't start another.", "Walk away. I'm asking once."],
      dealtBig: ["Old habits.", "Still remember how."],
      tookBig: ["Hah. Like the old days.", "You fight like a sergeant I hated."],
      low: ["Should've stayed in the trenches.", "Not dying in a ditch. Not today."],
      win: ["Go home, soldier."],
      lose: ["Fair fight. More than I got from my captain."],
    },
    witchhunter: {
      intro: ["Element-wielder. By writ, you will be tested.", "Your kind always runs. You won't."],
      dealtBig: ["Judgement.", "The writ is served."],
      tookBig: ["Witchcraft!", "Silver take you!"],
      low: ["The order… will send others.", "I've burned stronger than you."],
      win: ["Confession accepted."],
      lose: ["Perhaps… the writ was wrong."],
    },
    sellsword: {
      intro: ["Nothing personal. Someone paid for this.", "My contract says you lose today."],
      dealtBig: ["Earning my wage.", "That's the bonus."],
      tookBig: ["They didn't pay me enough for this.", "Hazard pay. Noted."],
      low: ["New terms: I live, you live?", "Contract's looking void."],
      win: ["Paid in full."],
      lose: ["Keep the coin. I'm retiring."],
    },
  },
  monster: {
    troll: {
      intro: ["Small thing. Crunchy thing.", "Troll bridge. You pay. With bones."],
      dealtBig: ["SMASH good!", "Hrrr. Bones break nice."],
      tookBig: ["Grrr! Sting!", "Hurt troll. Bad idea."],
      low: ["Troll… heal… soon…", "Not… done…"],
      win: ["Supper."],
      lose: ["Troll… sleep now…"],
    },
    ghoul: {
      intro: ["*wet, eager breathing*", "Fresh… so fresh…"],
      dealtBig: ["*it shrieks with hunger*", "Taste… taste…"],
      tookBig: ["*it recoils, hissing*", "Hurts… hungry…"],
      low: ["*it scrabbles backward into the dark*"],
      win: ["*it drags something away into the dark*"],
      lose: ["*it collapses into dust and rags*"],
    },
    wraith: {
      intro: ["You can hear me… can't you…", "Stay. Stay with me. Forever."],
      dealtBig: ["Cold… so cold… like you will be.", "Join us."],
      tookBig: ["*a scream like wind in a chimney*", "You cannot hurt what is already dead…"],
      low: ["Not again… not the dark again…"],
      win: ["Now you understand."],
      lose: ["Free… at last…"],
    },
    lich: {
      intro: ["I have outlived kingdoms. I will outlive you.", "Another mind to add to my library."],
      dealtBig: ["Mortality is such a fragile thing.", "Did you think death was the worst I could do?"],
      tookBig: ["You scratch the vessel. The soul endures.", "Interesting. Do it again."],
      low: ["My phylactery… you would not dare…", "This form… is only one of many."],
      win: ["Another century, another fool."],
      lose: ["I will return. I always return."],
    },
    golem: {
      intro: ["INTRUDER. PROTOCOL: REMOVE.", "THE WARD HOLDS."],
      dealtBig: ["COMPLIANCE ENFORCED.", "WARD MAINTAINED."],
      tookBig: ["STRUCTURAL DAMAGE NOTED.", "RECALIBRATING."],
      low: ["CORE… FAILING…", "THE WARD… MUST… HOLD…"],
      win: ["INTRUDER REMOVED."],
      lose: ["WARD… BROKEN. RESTING."],
    },
  },
  beast: {
    wolf: {
      intro: ["*It circles you, hackles raised, teeth bared.*", "*A low growl rolls out of the dark.*"],
      dealtBig: ["*It lunges and tears at you.*", "*A savage snap of jaws.*"],
      tookBig: ["*It yelps and springs back, snarling.*"],
      low: ["*It limps, but its eyes never leave you.*"],
      win: ["*It howls over the silence.*"],
      lose: ["*It slinks away into the trees.*"],
    },
    bear: {
      intro: ["*It rises onto its hind legs and roars.*", "*The ground shakes as it charges.*"],
      dealtBig: ["*A crushing swipe of its claws.*"],
      tookBig: ["*It bellows in fury.*"],
      low: ["*It sways, breathing hard, still between you and the cave.*"],
      win: ["*It stands over you, huffing.*"],
      lose: ["*It lumbers back into the brush.*"],
    },
    boar: {
      intro: ["*It paws the dirt and lowers its tusks.*", "*A furious squeal — then it charges.*"],
      dealtBig: ["*It gores you and wheels around for more.*"],
      tookBig: ["*It shrieks and shakes its bristles.*"],
      low: ["*Blood on its tusks. Still it charges.*"],
      win: ["*It snorts and trots away.*"],
      lose: ["*It crashes off through the undergrowth.*"],
    },
    spider: {
      intro: ["*Eight eyes catch the light at once.*", "*Silk drifts down from above. Something is watching.*"],
      dealtBig: ["*Venom burns where it bit you.*"],
      tookBig: ["*It skitters back, legs twitching.*"],
      low: ["*It retreats up its web, dripping ichor.*"],
      win: ["*It begins to wrap its prize.*"],
      lose: ["*It curls up and goes still.*"],
    },
    serpent: {
      intro: ["*Coils slide out of the black water.*", "*It rises, hood flared, unblinking.*"],
      dealtBig: ["*It strikes faster than you can see.*"],
      tookBig: ["*It hisses and recoils.*"],
      low: ["*It sinks lower, coils loosening.*"],
      win: ["*It slides back beneath the surface.*"],
      lose: ["*It vanishes into the deep.*"],
    },
    drake: {
      intro: ["*It spreads its wings and smoke curls from its jaws.*", "*Heat shimmers around it as it screeches.*"],
      dealtBig: ["*A gout of flame washes over you.*"],
      tookBig: ["*It screams and beats its wings.*"],
      low: ["*Its fire gutters, but it will not yield.*"],
      win: ["*It roars to the sky in triumph.*"],
      lose: ["*It takes wing and flees into the clouds.*"],
    },
  },
};

const BIO = {
  human: (name, label, region) => `${name} is a ${label.toLowerCase()} who preys on travellers in ${region.name.replace(/^The /, "the ")}.`,
  monster: (name, label, region) => `${name}: a ${label.toLowerCase()} that has made ${region.name.replace(/^The /, "the ")} its hunting ground.`,
  beast: (name, label, region) => `A ${label.toLowerCase()} of ${region.name.replace(/^The /, "the ")}, larger and meaner than any you've seen.`,
};

const PLAYSTYLE = {
  human: "Thinks, bluffs and adapts — plays like a person.",
  monster: "Relentless and unnatural; wears you down.",
  beast: "Pure aggression. Hits hard, rarely defends.",
};

const pick = (r, list) => list[Math.floor(r() * list.length)];
const hex = (r, a, b) => a[Math.floor(r() * a.length)] ?? b;

const SKIN_TONES = ["#e8c4a0", "#d9a77f", "#b98260", "#8d5a3c", "#5e3a26", "#f0d3b8"];
const HAIR = ["#1b1410", "#3b2416", "#6b4423", "#a5651f", "#c9b38a", "#8a8a8a", "#e8e2d4", "#7a1f12"];
const ELEMENT_COLOR = { Fire: "#ff7a2f", Water: "#3fb8e6", Earth: "#9bc24a", Air: "#a8e4f0" };

function humanLook(r, species, accent) {
  const styles = {
    bandit: { head: pick(r, ["hood", "bandana", "short"]), mask: r() < 0.5, outfit: "leather" },
    cultist: { head: "hood", mask: false, outfit: "robe", warpaint: true },
    deserter: { head: pick(r, ["helm", "short", "shaved"]), outfit: "plate" },
    witchhunter: { head: pick(r, ["hat", "short"]), outfit: "coat" },
    sellsword: { head: pick(r, ["short", "long", "helm"]), outfit: "plate" },
  }[species];
  return {
    kind: "human",
    skin: hex(r, SKIN_TONES),
    hair: hex(r, HAIR),
    beard: r() < 0.45 ? pick(r, ["beard", "stubble", "moustache"]) : null,
    scar: r() < 0.4,
    age: r() < 0.3 ? "old" : "adult",
    mouth: pick(r, ["grim", "smirk", "sneer"]),
    accent,
    ...styles,
  };
}

// Names avoid the previous NAME_MEMORY levels' names. That makes each level
// depend on the ones before it, so encounters are built (and cached) in order.
const NAME_MEMORY = 12;
const FIRST_ENCOUNTER_LEVEL = 3;
const cache = new Map();

/**
 * A one-off foe that isn't part of the journey (Rift runs): the same
 * generator, with its own salt, rank, modifier count and id. Not cached.
 */
export function generateFoe({ level, salt, rank, modifierCount, id, regionId }) {
  return buildEncounter(Math.max(FIRST_ENCOUNTER_LEVEL, Math.floor(level)), new Set(), { salt, rank, modifierCount, id, regionId });
}

/** The encounter for a level (deterministic, cached). */
export function generateEncounter(level) {
  if (cache.has(level)) return cache.get(level);
  let from = level;
  while (from > FIRST_ENCOUNTER_LEVEL && !cache.has(from - 1)) from -= 1;
  for (let l = from; l <= level; l++) {
    const recent = new Set();
    for (let k = Math.max(FIRST_ENCOUNTER_LEVEL, l - NAME_MEMORY); k < l; k++) recent.add(cache.get(k)?.name);
    cache.set(l, buildEncounter(l, recent));
  }
  return cache.get(level);
}

/**
 * Builds a foe. `salt` gives a different foe for the same level (Rift runs);
 * `rank`, `modifierCount` and `id` override the journey's schedule.
 */
function buildEncounter(level, recentNames, { salt = 0, rank: rankOverride, modifierCount, id, regionId } = {}) {
  const r = seededRandom(9001 + level * 7919 + salt * 104723);
  const scheduled = regionForLevel(level);
  const { act, depth } = scheduled;
  const region = REGIONS.find((reg) => reg.id === regionId) ?? scheduled.region;
  const rank = rankOverride ?? encounterRank(level);
  // Bosses lean towards monsters and big beasts.
  const pool = rank === "boss" ? region.species.filter((s) => ["troll", "lich", "golem", "drake", "bear", "serpent", "wraith"].includes(s)) : region.species;
  const species = pick(r, pool.length ? pool : region.species);
  const spec = SPECIES[species];
  const elements = [pick(r, region.elements)];
  if (r() < 0.5) {
    const second = pick(r, region.elements);
    if (second !== elements[0]) elements.push(second);
  }
  const accent = ELEMENT_COLOR[elements[0]];

  // A separate random stream for names, so re-rolling a clash doesn't shift anything else.
  const nr = seededRandom(17 + level * 104729 + salt * 7907);
  const makeName = () => {
    if (spec.kind === "human") {
      const first = pick(nr, HUMAN_FIRST);
      // "Vesk Thorne", "Vesk the Knife", "Vesk Red-Hand", "Vesk, Keeper of Embers"
      const epithet = pick(nr, EPITHETS[species]);
      const joined = /^(the|of) /i.test(epithet) || !epithet.includes(" ") ? ` ${epithet}` : `, ${epithet}`;
      return { name: nr() < 0.5 ? `${first} ${pick(nr, HUMAN_LAST)}` : `${first}${joined}`, shortName: first };
    }
    const parts = NAME_PARTS[species];
    const base = DESCRIPTIVE[species] && nr() < 0.12 ? DESCRIPTIVE[species] : `${pick(nr, parts.pre)}${pick(nr, parts.post)}`;
    const full = base.charAt(0).toUpperCase() + base.slice(1);
    return { name: full, shortName: full.replace(/^(The|Old|Lady|Saint|Abbot) /, "").split(/[ ,]/)[0] };
  };
  let { name, shortName } = makeName();
  for (let tries = 0; recentNames.has(name) && tries < 20; tries++) ({ name, shortName } = makeName());

  const rankLabel = { foe: "", elite: "Elite ", boss: "" }[rank];
  const title = `${rankLabel}${spec.label}${rank === "boss" ? ` of ${region.name.replace(/^The /, "the ")}` : ""}`;

  // ---- difficulty: HP, accuracy, deck rarity ----
  const levelHp = level > 10 ? Math.floor((level - 10) * 1.5) : 0;
  const rankHp = { foe: 0, elite: 10, boss: 25 }[rank];
  const maxHP = Math.max(60, Math.min(MAX_FOE_HP, 100 + spec.hp + levelHp + rankHp));
  const ai = {
    randomChance: Math.max(0, Math.round((0.3 - level * 0.03) * 100) / 100),
    noise: Math.max(0, Math.round((5 - level * 0.4) * 10) / 10),
    style: spec.style,
  };
  const rarities = ["Common", ...(level >= 4 ? ["Uncommon"] : []), ...(level >= 7 ? ["Rare"] : []), ...(level >= 10 ? ["Epic"] : []), ...(level >= 13 ? ["Legendary"] : [])];
  const growth = Math.max(0, level - STORY_END_LEVEL);
  const rarityWeights = { Rare: 1 + growth / 20, Epic: 1 + growth / 15, Legendary: 1 + growth / 10 };
  const tier = Math.min(7, 1 + Math.floor(level / 2.2));

  const look =
    spec.kind === "human"
      ? humanLook(r, species, accent)
      : { kind: spec.kind, species, accent, skin: spec.kind === "monster" ? pick(r, ["#6d7a5e", "#8a8f86", "#5a5248", "#9fa6a0"]) : pick(r, ["#4a3a2a", "#6b6258", "#2e2a26", "#8a6a4a", "#3a4a3a"]) };

  // Past the scaling level, modifiers keep foes growing (and their rewards with them).
  const mr = seededRandom(31 + level * 6151 + salt * 2909);
  const modifiers = pickModifiers(modifierCount ?? modifierStacks(level, rank), mr, species);
  const weight = modifierWeight(modifiers);

  const lines = LINES[spec.kind][species];
  return {
    id: id ?? `wild-${level}`,
    generated: true,
    shortName,
    name,
    title,
    kind: spec.kind,
    species,
    rank,
    region: region.id,
    regionName: region.name,
    act,
    depth,
    unlockLevel: level,
    tier,
    threat: level,
    boss: rank === "boss",
    elements,
    personality: `${KIND_LABELS[spec.kind]} · ${spec.label}`,
    bio: BIO[spec.kind](name, spec.label, region),
    playStyle: PLAYSTYLE[spec.kind],
    speaks: spec.kind !== "beast" && species !== "ghoul",
    maxHP,
    ai,
    deck: { rarities, composition: spec.composition, rarityWeights },
    modifiers,
    // Rewards grow without a cap: with the level, the rank and the modifiers.
    reward: {
      win: 30 + level * 3 + (rank === "boss" ? 60 : rank === "elite" ? 20 : 0) + weight * 6,
      draw: Math.round(15 + level * 1.5 + weight * 3),
      loss: 10 + level + weight * 2,
      xpWin: 60 + level * 15 + (rank === "boss" ? 150 : rank === "elite" ? 50 : 0) + weight * 10,
      xpLoss: 20 + level * 4 + weight * 3,
    },
    portrait: { bg: region.palette, ...look },
    lines,
  };
}
