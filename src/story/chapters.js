// The story: four chapters, one per element, each ending on a clue that leads
// into the next — and all four leading to Nyx, the Void Archmage. Every
// chapter boss is "void-threaded": her mark, long before she shows her face.
//
// Scenes play as motion comics: every line is one panel (see ComicPlayer), so
// keep lines short — one breath, one bubble.
//
// A chapter is a list of beats, played in order:
//   { type: "scene", place, lines: [[speaker, text, art?], …], choice?, reward? }
//   { type: "duel", place, foe, arena, power, intro, win, loss, allies?, modifiers?, maxHP?, title? }
// `place`: where it happens, drawn as the panels' comic background (story/comic/places.jsx).
// Any beat may have `when: { flag: value }` — it is skipped unless every flag
// matches (flags are set by choices). A single line can be conditional too:
// { when, line: [speaker, text] }. "{name}" in a line is the player's name.
// A line's optional third entry names an illustration for its panel (see LegendArt);
// without one, the panel shows the chapter's landscape and the speakers.
//
// `arena`: where the duel is fought (arenas.js) — the story's places.
// `power`: how hard the duel is, 1–5, shown before it. The foes themselves are
// tuned with the balance sim (tools/sim) so each chapter is a step up.
//
// Flags: ally ("mara" | "ignis"), zephyra ("spared" | "captured"),
//        ending ("balance" | "crowned" | "free").
//
// Foes: { opponent: "<rival id>" } or { generate: { level, salt, rank,
// modifierCount, regionId }, name?, shortName?, title? } for road foes.

const VOID_TITLE = "Void-threaded";

const CH1_FIRE = {
  id: "fire",
  title: "Sparks",
  subtitle: "Fire · The Academy and the Ember Court",
  element: "Fire",
  rewards: { shards: 80, packs: 1 },
  beats: [
    {
      type: "scene",
      place: "academy",
      lines: [
        ["narrator", "In the first days, four winds tore the world apart.", "winds"],
        ["narrator", "Fire ate air. Air wore stone. Stone drank water. Water drowned fire.", "circle"],
        ["narrator", "Then the Sovereign rose — and pressed them all into cards.", "sovereign"],
        ["narrator", "A thousand years later: the Academy of the Four Winds."],
        ["sel", "{name}. Your trial is today. Listen once."],
        ["sel", "Aura wakes a card. Spend it, play, draw again.", "loop"],
        ["sel", "Play enough cards and the meter fills — then a card ascends.", "ascend"],
        ["pip", "Hi! I'm your trial! Sorry in advance!"],
      ],
    },
    {
      type: "duel",
      place: "academy",
      foe: { opponent: "pip" },
      arena: "nexus",
      power: 1,
      maxHP: 80,
      intro: ["pip", "I practised this one in the mirror!"],
      win: [["pip", "You read the rules! Nobody reads the rules!"]],
      loss: [["pip", "I won?! …Go again. You should go again."]],
    },
    {
      type: "scene",
      place: "academy-night",
      lines: [
        ["narrator", "That night, the light on the mountain went out.", "lightout"],
        ["sel", "The Sovereign is failing. Ignis will know why."],
        ["sel", "Carry this letter to the Ember Court."],
        ["pip", "Ignis is my teacher! I know the way. Mostly."],
      ],
    },
    {
      type: "duel",
      place: "road",
      foe: { generate: { level: 1, salt: 2, rank: "foe", regionId: "borderlands" }, name: "Rook the Toll-Taker", shortName: "Rook", title: "Bandit of the Crossroads" },
      arena: "grove",
      power: 1,
      maxHP: 90,
      intro: ["narrator", "A rope snaps across the road. \"Toll's everything you carry.\""],
      win: [["narrator", "Rook backs off. \"Keep your letter. For now.\""]],
      loss: [["narrator", "Rook laughs. \"Come back with more worth taking.\""]],
    },
    {
      type: "scene",
      place: "caldera",
      lines: [
        ["narrator", "The Ember Court: a caldera ringed with black glass."],
        ["ignis", "Pip. You brought a guest — and not a fire."],
        ["ignis", "A letter from the Archivist? Show me your fire first."],
      ],
    },
    {
      type: "duel",
      place: "caldera",
      foe: { opponent: "ignis" },
      arena: "caldera",
      power: 2,
      maxHP: 65,
      intro: ["ignis", "Gently. I'd hate to scorch the messenger."],
      win: [["ignis", "Not bad. Not bad at all."]],
      loss: [["ignis", "Again. Fire is patient."]],
    },
    {
      type: "scene",
      place: "caldera",
      lines: [
        ["ignis", "Something is eating my vents from below."],
        ["pip", "Eating… fire?"],
        ["narrator", "The caldera cracks. Something climbs out, threaded with black."],
      ],
    },
    {
      type: "duel",
      place: "caldera",
      foe: { generate: { level: 5, salt: 0, rank: "boss", modifierCount: 0, regionId: "ashen-wastes" }, title: `${VOID_TITLE} drake` },
      arena: "caldera",
      power: 2,
      maxHP: 62,
      intro: ["narrator", "Its eyes are cold. Fire should never be cold."],
      win: [["narrator", "It falls. Something black drops from its jaws."]],
      loss: [["narrator", "It drags itself back into the vents."]],
    },
    {
      type: "scene",
      place: "caldera",
      lines: [
        ["narrator", "A shard of nothing. It hums with cold.", "shard"],
        ["ignis", "Void. Only one mage works the void: Nyx."],
        ["ignis", "And this shard is crusted with sea salt."],
        ["pip", "The coast! Mara's shrines are on the coast!"],
      ],
    },
  ],
};

const CH2_WATER = {
  id: "water",
  title: "Tides",
  subtitle: "Water · The Drowned Coast",
  element: "Water",
  rewards: { shards: 120, packs: 1 },
  beats: [
    {
      type: "scene",
      place: "coast",
      lines: [
        ["narrator", "The Drowned Coast. The tide hasn't turned in three days."],
        ["mara", "You're bleeding and haven't noticed. Sit."],
        ["mara", "A void shard? Show me you're steady enough to carry it."],
      ],
    },
    {
      type: "duel",
      place: "coast",
      foe: { opponent: "mara" },
      arena: "shrine",
      power: 2,
      maxHP: 75,
      intro: ["mara", "Breathe. Then strike."],
      win: [["mara", "Steady hands. The sea bows to you."]],
      loss: [["mara", "Rest. The tide will wait."]],
    },
    {
      type: "scene",
      place: "coast",
      lines: [
        ["mara", "A drowned bell rings under the bay. Each ring, the sea dies a little."],
        ["mara", "Wreckers guard the shore. Someone pays them well."],
      ],
    },
    {
      type: "duel",
      place: "coast",
      foe: { generate: { level: 2, salt: 5, rank: "foe", regionId: "drowned-coast" }, title: "Paid wrecker" },
      arena: "wellspring",
      power: 2,
      maxHP: 115,
      intro: ["narrator", "\"Nobody reaches the bell. Orders.\""],
      win: [["narrator", "The wrecker runs: \"She'll find you anyway!\""]],
      loss: [["narrator", "The surf throws you back up the beach."]],
    },
    {
      type: "scene",
      place: "bay",
      lines: [
        ["narrator", "The bell rises from the bay. It is not a bell.", "bell"],
        ["pip", "It's got the black threads too!"],
      ],
    },
    {
      type: "duel",
      place: "bay",
      foe: { generate: { level: 4, salt: 3, rank: "boss", modifierCount: 0, regionId: "drowned-coast" }, title: `${VOID_TITLE} serpent` },
      arena: "grotto",
      power: 3,
      maxHP: 105,
      intro: ["narrator", "The sea goes silent."],
      win: [["narrator", "It sinks. At last, the tide turns."]],
      loss: [["narrator", "The tide drags you off. The bell keeps ringing."]],
    },
    {
      type: "scene",
      place: "bay",
      lines: [
        ["narrator", "Inside the bell: notes. About you. Your deck. How you fight."],
        ["mara", "Signed with an N. She has been studying you."],
        ["pip", "There's a map at the end — the High Pass!"],
        ["ignis", "The road to the summit. She's climbing to the crown."],
        ["mara", "Then someone must stand beside you at the top."],
      ],
      choice: {
        id: "ally",
        prompt: "Who will stand with you at the summit?",
        options: [
          {
            id: "mara",
            label: "Mara, the tide",
            hint: "In the big duels: start with 10 shield, heals +2. Reward: Burning Frosted Strike.",
            set: { ally: "mara" },
            reward: { card: "burning-frosted-strike" },
            reply: [["mara", "Then the tide goes with you, {name}."]],
          },
          {
            id: "ignis",
            label: "Ignis, the flame",
            hint: "In the big duels: your attacks deal +2. Reward: Searing Magma Fist.",
            set: { ally: "ignis" },
            reward: { card: "searing-magma-fist" },
            reply: [["ignis", "Then I will burn beside you."]],
          },
        ],
      },
    },
  ],
};

const CH3_EARTH = {
  id: "earth",
  title: "Stone",
  subtitle: "Earth · The High Pass",
  element: "Earth",
  rewards: { shards: 160, packs: 2 },
  beats: [
    {
      type: "scene",
      place: "pass",
      lines: [
        ["narrator", "The High Pass. The rocks are falling — upwards."],
        ["brakk", "PASS IS SHUT."],
        ["pip", "Is there a toll? We're good at tolls now."],
        ["brakk", "TOLL IS FIGHT. BRAKK ALWAYS WINS."],
      ],
    },
    {
      type: "duel",
      place: "pass",
      foe: { opponent: "brakk" },
      arena: "stonehold",
      power: 3,
      maxHP: 85,
      intro: ["brakk", "BRAKK SMASH. THEN SMASH AGAIN."],
      win: [["brakk", "…BRAKK MOVES."]],
      loss: [["brakk", "GO HOME. COME BACK BIGGER."]],
    },
    {
      type: "scene",
      place: "pass",
      lines: [
        ["brakk", "Mountain is angry. Roots under it are rotting."],
        ["brakk", "Thornwood creeps up the pass. Black threads in it."],
      ],
    },
    {
      type: "duel",
      place: "pass",
      foe: { generate: { level: 4, salt: 12, rank: "elite", regionId: "thornwood" }, title: `${VOID_TITLE} bear` },
      arena: "grove",
      power: 3,
      maxHP: 90,
      intro: ["narrator", "The trees lean in to listen."],
      win: [["narrator", "The roots go still. A path opens into the dark."]],
      loss: [["narrator", "Thorns push you back down the pass."]],
    },
    {
      type: "scene",
      place: "hollow",
      lines: [
        ["narrator", "Under the roots: the Hollow. Cold. Quiet. Waiting."],
        ["nyx", "Ah. The one from my notes."],
        ["nyx", "I read your deck before you left the Academy."],
        ["pip", "That's cheating!"],
        ["nyx", "That is preparation."],
      ],
    },
    {
      type: "duel",
      place: "hollow",
      foe: { opponent: "nyx" },
      arena: "scar",
      power: 4,
      maxHP: 80,
      intro: ["nyx", "Your deck has no secrets from me."],
      win: [["nyx", "An error in my notes. It will not recur."]],
      loss: [["nyx", "Predictable."]],
    },
    {
      type: "scene",
      place: "pass",
      lines: [
        ["narrator", "Nyx steps into a shadow — and is gone."],
        ["brakk", "SHE FLIES UP. ON THE STORM. TO THE CROWN."],
        ["brakk", "Go. Brakk holds the pass. Nobody follows you."],
        ["pip", "That's troll for 'I love you'."],
      ],
    },
  ],
};

const CH4_AIR = {
  id: "air",
  title: "Storm",
  subtitle: "Air · The Summit",
  element: "Air",
  rewards: { shards: 400, packs: 2 },
  beats: [
    {
      type: "scene",
      place: "skyship",
      lines: [
        ["narrator", "The top of the pass. An airship — and a thief on its rope."],
        ["zephyra", "Lovely notes. Nyx pays well for these."],
        ["zephyra", "Beat me and they're yours. Lose, and I sell them."],
      ],
    },
    {
      type: "duel",
      place: "skyship",
      foe: { opponent: "zephyra" },
      arena: "galespire",
      power: 3,
      maxHP: 82,
      intro: ["zephyra", "Catch me if you can!"],
      win: [["zephyra", "Fair's fair. Mostly."]],
      loss: [["zephyra", "Better luck next gust!"]],
    },
    {
      type: "scene",
      place: "skyship",
      lines: [
        ["zephyra", "Nyx paid me in void-gold. It's going cold in my pocket."],
        ["zephyra", "Let me go, and I'll fly you up the storm."],
      ],
      choice: {
        id: "zephyra",
        prompt: "What do you do with Zephyra?",
        options: [
          {
            id: "spared",
            label: "Let her go",
            hint: "She flies you past the worst of the storm, and helps in the final duel.",
            set: { zephyra: "spared" },
            reply: [["zephyra", "Smart. Hold on to something."]],
          },
          {
            id: "captured",
            label: "Hand her to the guards",
            hint: "Reward: 150 shards. You climb the storm on foot.",
            set: { zephyra: "captured" },
            reward: { shards: 150 },
            reply: [["zephyra", "Ugh. Don't say I didn't warn you."]],
          },
        ],
      },
    },
    {
      type: "duel",
      place: "skyship",
      when: { zephyra: "spared" },
      foe: { generate: { level: 5, salt: 11, rank: "foe", regionId: "stormspire" }, title: `${VOID_TITLE} drake` },
      arena: "galespire",
      power: 3,
      maxHP: 110,
      intro: ["zephyra", "One of hers, on the deck! Knock it off!"],
      win: [["narrator", "It tumbles into the clouds. The airship climbs on."]],
      loss: [["zephyra", "Hold on — we'll swing round for another go!"]],
    },
    {
      type: "duel",
      place: "summit-storm",
      when: { zephyra: "captured" },
      foe: { generate: { level: 6, salt: 0, rank: "elite", regionId: "stormspire" }, title: `${VOID_TITLE} drake` },
      arena: "bloodmoon",
      power: 4,
      maxHP: 95,
      intro: ["narrator", "Halfway up the storm, something with black threads blocks the ledge."],
      win: [["narrator", "It falls. The summit is close."]],
      loss: [["narrator", "The storm forces you back down the ledge."]],
    },
    {
      type: "scene",
      place: "summit",
      lines: [
        ["narrator", "The summit. Wind from four ways at once."],
        ["narrator", "The Sovereign — cracked through with void, like ice."],
        ["sovereign", "SHE IS IN ME. THE FOUR… TURN…"],
        ["pip", "It's fighting her! Break her hold on it!"],
      ],
    },
    {
      type: "duel",
      place: "summit",
      foe: { opponent: "sovereign" },
      arena: "nexus",
      power: 4,
      maxHP: 130,
      allies: true,
      intro: ["sovereign", "THE CROWN… MUST NOT… FALL."],
      win: [["sovereign", "Free… but she has the crown."]],
      loss: [["sovereign", "KNEEL."]],
    },
    {
      type: "scene",
      place: "summit",
      lines: [
        ["nyx", "Thank you. You weakened it beautifully.", "crown"],
        ["nyx", "Four elements, one tired god. I will unmake them all."],
        { when: { ally: "mara" }, line: ["mara", "Not while the tide turns. We're with you."] },
        { when: { ally: "ignis" }, line: ["ignis", "Strike, {name}. I burn beside you."] },
        { when: { zephyra: "spared" }, line: ["zephyra", "Need a distraction? I brought the airship."] },
        ["brakk", "BRAKK CLIMBED. PASS CAN WAIT."],
      ],
    },
    {
      type: "duel",
      place: "summit",
      foe: { opponent: "nyx" },
      arena: "scar",
      power: 5,
      allies: true,
      maxHP: 112,
      title: "Crowned in void",
      intro: ["nyx", "Come. Let's see which of us the elements prefer."],
      win: [["nyx", "The void… was meant to be… silence…"]],
      loss: [["nyx", "The elements have chosen. Kneel with them."]],
    },
    {
      type: "scene",
      place: "summit",
      lines: [
        ["narrator", "The crown rolls to your feet. Warm. Waiting."],
        ["sovereign", "Return it. I will hold the balance."],
        ["pip", "Or wear it! You beat everyone!"],
      ],
      choice: {
        id: "crown",
        prompt: "What do you do with the Crown of the Four Winds?",
        options: [
          { id: "balance", label: "Return it to the Sovereign", hint: "Restore the old balance.", set: { ending: "balance" } },
          { id: "crowned", label: "Wear it yourself", hint: "Rule the four winds.", set: { ending: "crowned" } },
          { id: "free", label: "Shatter it", hint: "Let the elements run free.", set: { ending: "free" } },
        ],
      },
    },
    {
      type: "scene",
      place: "summit-gold",
      when: { ending: "balance" },
      reward: { title: "Keeper of Balance" },
      lines: [
        ["narrator", "The light returns to the mountain, steady and gold."],
        ["sovereign", "A thousand years more. I'll try to deserve them."],
      ],
    },
    {
      type: "scene",
      place: "summit",
      when: { ending: "crowned" },
      reward: { title: "Crown of the Four Winds" },
      lines: [
        ["narrator", "The crown fits. The four winds bow — all at once."],
        ["pip", "Do I call you Your Majesty now? I'm calling you Your Majesty."],
      ],
    },
    {
      type: "scene",
      place: "summit-storm",
      when: { ending: "free" },
      reward: { title: "Breaker of Crowns" },
      lines: [
        ["narrator", "The crown breaks like the first thunder. The elements run wild."],
        ["sovereign", "No one holds them now. Not even me."],
      ],
    },
    {
      type: "scene",
      place: "summit",
      lines: [
        ["narrator", "Where Nyx fell, the summit is torn open: a Rift.", "rift"],
        ["sel", "Things climb out of it. Someone must go down."],
        ["pip", "And every rival wants a rematch. The road goes on!"],
      ],
    },
  ],
};

export const CHAPTERS = [CH1_FIRE, CH2_WATER, CH3_EARTH, CH4_AIR];
export const CHAPTER_IDS = CHAPTERS.map((c) => c.id);
/** The villain at the end of the timeline. */
export const VILLAIN = "nyx";
