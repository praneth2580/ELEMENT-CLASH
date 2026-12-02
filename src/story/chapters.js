// The story: nine chapters of the main arc, then one act per region.
//
// A chapter is a list of beats, played in order:
//   { type: "scene", lines: [[speaker, text], …], choice?, reward? }
//   { type: "duel", foe, intro, win, loss, allies?, modifiers?, maxHP? }
// Any beat may have `when: { flag: value }` — it is skipped unless every flag
// matches (flags are set by choices). A single line can be conditional too:
// { when, line: [speaker, text] }. "{name}" in a line is the player's name.
//
// Flags: ally ("mara" | "ignis"), zephyra ("spared" | "captured"),
//        ending ("balance" | "crowned" | "free").
//
// Foes: { opponent: "<rival id>" } or { generate: { level, salt, rank,
// modifierCount, regionId }, name?, shortName?, title? } for road foes.

const MAIN = [
  {
    id: "ch1",
    title: "The Trial of Sparks",
    subtitle: "The Academy of the Four Winds",
    element: "Neutral",
    rewards: { shards: 60 },
    beats: [
      {
        type: "scene",
        lines: [
          ["narrator", "The Academy of the Four Winds stands where the great roads meet. For three nights now, the wind has blown from all four directions at once."],
          ["sel", "{name}. Good — you're awake. The trial hall is ready, and so, regrettably, is your opponent."],
          ["pip", "That's me! Hi! I'm your opponent. Sorry in advance. Or — not sorry, it's a duel. Good luck!"],
          ["sel", "Pip Emberwick has been a first-year for three years running. Try to win before he sets the hall alight."],
        ],
      },
      {
        type: "duel",
        foe: { opponent: "pip" },
        intro: ["pip", "I practised this one in the mirror!"],
        win: [
          ["pip", "You — you actually read the rules! Nobody reads the rules."],
          ["sel", "Adequate. More than adequate."],
        ],
        loss: [["pip", "I WON? Wait till — oh. It's a trial. Do you want to go again? You should go again."]],
      },
      {
        type: "scene",
        lines: [
          ["narrator", "That night the ground shook. Far to the north, on the mountain no one climbs, a light went out."],
          ["sel", "For a thousand years the Elemental Sovereign has held the four elements in balance. Something has happened to it."],
          ["sel", "Ignis of the Ember Court will know more. I need someone to carry a sealed letter to him."],
          ["pip", "Ignis is my teacher! I'll come! I know the way. Mostly. The general direction."],
          ["sel", "Take the letter, {name}. And take Pip. The roads are not safe — you will need each other."],
        ],
      },
    ],
  },
  {
    id: "ch2",
    title: "The Toll Road",
    subtitle: "The Borderlands",
    element: "Earth",
    rewards: { shards: 80 },
    beats: [
      {
        type: "scene",
        lines: [
          ["narrator", "The Borderlands: lawless roads between the academies, where wolves and worse wait for travellers."],
          ["pip", "See? Perfectly safe. Nothing to worry ab—"],
          ["narrator", "A rope snaps tight across the road."],
        ],
      },
      {
        type: "duel",
        foe: { generate: { level: 3, salt: 11, rank: "foe", regionId: "borderlands" }, name: "Rook the Toll-Taker", shortName: "Rook", title: "Bandit of the Crossroads" },
        intro: ["narrator", "\"Toll's everything you're carrying,\" says the bandit. \"Letter included.\""],
        win: [["narrator", "Rook backs away with his hands up. \"Fine! Keep your letter. The road's yours — for now.\""]],
        loss: [["narrator", "Rook laughs and lets you crawl back to your feet. \"Come back when you've got more worth taking.\""]],
      },
      {
        type: "scene",
        lines: [
          ["narrator", "Past the ambush, a shrine-tent stands by the river, full of wounded travellers. A healer moves between them."],
          ["mara", "Rook's handiwork. You fought him? Then sit. You are bleeding and have not noticed."],
          ["mara", "The tides have run wrong since the light went out on the mountain. If you mean to walk into that, I would see what you are made of first."],
        ],
      },
      {
        type: "duel",
        foe: { opponent: "mara" },
        intro: ["mara", "Breathe. Then strike — if you must."],
        win: [["mara", "Steady hands. Good. The sea bows to you today."]],
        loss: [["mara", "Rest, and return stronger. The road will wait."]],
      },
      {
        type: "scene",
        lines: [
          ["mara", "Take this tide-pearl to the coastal shrines. The healers must hear what the sea is saying."],
          ["pip", "But the letter's for Ignis! The Ember Court is the other way. We can't do both first!"],
        ],
        choice: {
          id: "ally",
          prompt: "Where do you go first?",
          options: [
            {
              id: "mara",
              label: "Carry the pearl to the shrines",
              hint: "Mara becomes your ally. Reward: Burning Frosted Strike.",
              set: { ally: "mara" },
              reward: { card: "burning-frosted-strike" },
              reply: [["mara", "Then the tide goes with you, {name}."]],
            },
            {
              id: "ignis",
              label: "Deliver the letter to Ignis",
              hint: "Pip's teacher becomes your ally. Reward: Searing Magma Fist.",
              set: { ally: "ignis" },
              reward: { card: "searing-magma-fist" },
              reply: [["pip", "Yes! The Ember Court! You'll love it. It's very hot."]],
            },
          ],
        },
      },
    ],
  },
  {
    id: "ch3",
    title: "The High Pass",
    subtitle: "Where the roads climb",
    element: "Earth",
    rewards: { shards: 100, packs: 1 },
    beats: [
      {
        type: "scene",
        lines: [
          ["narrator", "Both roads climb through the same pass. A troll sits in the middle of it, eating something that is no longer recognisable."],
          ["brakk", "PASS IS SHUT."],
          ["pip", "Is there… a toll? We've met a toll person. We can do tolls."],
          ["brakk", "TOLL IS FIGHT. BRAKK WINS, YOU GO HOME. YOU WIN, BRAKK MOVES. NOBODY WINS. BRAKK ALWAYS WINS."],
        ],
      },
      {
        type: "duel",
        foe: { opponent: "brakk" },
        intro: ["brakk", "BRAKK SMASH. THEN BRAKK SMASH AGAIN."],
        win: [["brakk", "…BRAKK MOVES."]],
        loss: [["brakk", "GO HOME. COME BACK BIGGER."]],
      },
      {
        type: "scene",
        lines: [
          ["brakk", "Mountain is angry. Rocks fall up. Brakk does not like rocks falling up."],
          ["brakk", "Small loud one and you — go fix it. Brakk holds the pass. Nobody follows you. Brakk promises."],
          ["narrator", "It is, by troll standards, a declaration of undying friendship."],
        ],
      },
    ],
  },
  {
    id: "ch4",
    title: "The Laughing Wind",
    subtitle: "The top of the pass",
    element: "Air",
    rewards: { shards: 100 },
    beats: [
      {
        type: "scene",
        lines: [
          ["narrator", "At the top of the pass an airship is moored to the cliffs — and someone is already climbing its anchor rope with your satchel."],
          ["zephyra", "Lovely letter. Lovely seal. Very important-looking. I'd hate for it to blow away."],
          ["zephyra", "Tell you what: beat me and you can have it back. Lose, and I sell it to whoever's paying most this week."],
        ],
      },
      {
        type: "duel",
        foe: { opponent: "zephyra" },
        intro: ["zephyra", "Catch me if you can — no, really, try!"],
        win: [["zephyra", "Fine, fine. Fair's fair. Mostly."]],
        loss: [["zephyra", "Better luck next gust!"]],
      },
      {
        type: "scene",
        lines: [
          ["zephyra", "Before you get all righteous — someone IS paying for that letter. A lot. Pale woman, cold hands, too many questions about the mountain."],
          ["pip", "We should hand her to the pass guards. She's a thief!"],
          ["zephyra", "Or you let me go, and I keep my ears open for you. Sky-thieves hear everything."],
        ],
        choice: {
          id: "zephyra",
          prompt: "What do you do with Zephyra?",
          options: [
            {
              id: "spared",
              label: "Let her go — an ear in the sky is worth it",
              hint: "She may repay the favour.",
              set: { zephyra: "spared" },
              reply: [["zephyra", "Smart. You won't regret it. Probably."]],
            },
            {
              id: "captured",
              label: "Hand her to the guards",
              hint: "Reward: 150 shards from the bounty.",
              set: { zephyra: "captured" },
              reward: { shards: 150 },
              reply: [["zephyra", "Ugh. Fine. But when she comes for you, don't say I didn't warn you."]],
            },
          ],
        },
      },
    ],
  },
  {
    id: "ch5",
    title: "The Ember Court",
    subtitle: "A caldera ringed with obsidian",
    element: "Fire",
    rewards: { shards: 120, packs: 1 },
    beats: [
      {
        type: "scene",
        when: { ally: "ignis" },
        lines: [
          ["narrator", "The Ember Court burns in a caldera ringed with obsidian. Ignis waits on a throne of cooling lava."],
          ["ignis", "Pip. You have brought a guest — and, for once, not a fire."],
          ["pip", "Teacher! We brought the letter! Mostly intact!"],
          ["ignis", "So I see. Then let me find out whether the one who carried it can carry what comes next."],
        ],
      },
      {
        type: "scene",
        when: { ally: "mara" },
        lines: [
          ["narrator", "You arrive smelling of salt and tide-pearl. The Ember Court does not welcome it."],
          ["ignis", "You went to the shrines first. The sea's healers whisper about my Court as if we were a fever."],
          ["ignis", "Prove you are not their messenger — or leave my mountain."],
        ],
      },
      {
        type: "duel",
        when: { ally: "ignis" },
        foe: { opponent: "ignis" },
        intro: ["ignis", "Show me, then. Gently. I would hate to scorch the messenger."],
        win: [["ignis", "Hm. Not bad. Not bad at all."]],
        loss: [["ignis", "Again. Fire is patient — when it chooses to be."]],
      },
      {
        type: "duel",
        when: { ally: "mara" },
        foe: { opponent: "ignis" },
        modifiers: [{ id: "ferocious", stacks: 1 }],
        intro: ["ignis", "I will not hold back for a friend of the tides."],
        win: [["ignis", "…You fight like someone with nothing to hide. Very well."]],
        loss: [["ignis", "Leave, salt-bearer. Or try again, if you dare."]],
      },
      {
        type: "scene",
        lines: [
          ["ignis", "Read me the letter, then. The Archivist suspects the truth — and the truth is worse."],
          ["ignis", "Nyx. A mage who studied the four elements, found them wanting, studied death — and kept going. She means to take the Sovereign's crown, and with it unmake the elements one by one."],
          ["pip", "Can she do that?"],
          ["ignis", "Not alone. She gathers followers in the Hollow beneath the mountain. Go — before she has enough."],
        ],
      },
    ],
  },
  {
    id: "ch6",
    title: "Whispers in the Hollow",
    subtitle: "Beneath the mountain's roots",
    element: "Neutral",
    rewards: { shards: 120 },
    beats: [
      {
        type: "scene",
        lines: [["narrator", "Below the mountain's roots, the Hollow Crypts breathe out a cold that has nothing to do with weather."]],
      },
      {
        type: "scene",
        when: { zephyra: "spared" },
        lines: [
          ["zephyra", "Psst. Up here. Three of her cultists waiting round the next bend. Go left, and you'll come at them from behind."],
          ["narrator", "You go left. The ambush never quite happens — only one cultist is quick enough to turn around."],
        ],
      },
      {
        type: "duel",
        when: { zephyra: "spared" },
        foe: { generate: { level: 7, salt: 61, rank: "foe", regionId: "hollow-crypts" }, title: "Startled cultist" },
        intro: ["narrator", "\"You! How did you get behind—\""],
        win: [["narrator", "The cultist flees into the dark, dropping a satchel of notes."]],
        loss: [["narrator", "The cultist slips away into the dark. You will have to find them again."]],
      },
      {
        type: "duel",
        when: { zephyra: "captured" },
        foe: { generate: { level: 9, salt: 62, rank: "elite", regionId: "hollow-crypts" }, title: "Cultist ambush" },
        modifiers: [{ id: "searing", stacks: 1 }],
        intro: ["narrator", "\"The Archmage said you would come this way,\" hisses a voice. Three shapes step out of the walls."],
        win: [["narrator", "The cultists scatter, leaving behind a satchel of notes."]],
        loss: [["narrator", "You retreat, bruised, into the tunnels. The ambush waits for you to try again."]],
      },
      {
        type: "scene",
        lines: [
          ["pip", "{name}… these are her notes. About US. Our decks. How we fight."],
          ["narrator", "Somewhere ahead, a voice like a closing door: \"Of course they are.\""],
        ],
      },
    ],
  },
  {
    id: "ch7",
    title: "The Void Archmage",
    subtitle: "The deepest crypt",
    element: "Neutral",
    rewards: { shards: 150, packs: 1 },
    beats: [
      {
        type: "scene",
        lines: [
          ["nyx", "You have come a long way to lose. I read your deck before you ever left the Academy."],
          ["nyx", "Every card you carry, I have already answered."],
          ["pip", "That's — that's cheating!"],
          ["nyx", "That is preparation. Your teachers should have taught you the difference."],
        ],
      },
      {
        type: "duel",
        foe: { opponent: "nyx" },
        intro: ["nyx", "Your deck has no secrets from me."],
        win: [["nyx", "Interesting. An error in my calculations. It will not recur."]],
        loss: [["nyx", "Predictable."]],
      },
      {
        type: "scene",
        lines: [
          ["narrator", "Nyx does not fall. She steps backwards into a shadow and is simply gone."],
          ["pip", "She's going up the mountain. To the crown."],
          ["narrator", "Far above, the Sovereign's light flickers — and turns the colour of a bruise."],
        ],
      },
    ],
  },
  {
    id: "ch8",
    title: "Crown of the Four Winds",
    subtitle: "The summit",
    element: "Air",
    rewards: { shards: 200 },
    beats: [
      {
        type: "scene",
        lines: [
          ["narrator", "The summit. Wind from four directions at once. At its heart stands a colossus of stone and storm, crowned in living fire — the Elemental Sovereign."],
          ["narrator", "Its eyes are not its own. Threads of void run through it like cracks in ice."],
          ["sovereign", "SHE IS… IN ME. THE FOUR… TURN… AGAINST…"],
          ["pip", "It's fighting her! We have to break her hold on it — we have to fight it!"],
        ],
      },
      {
        type: "duel",
        foe: { opponent: "sovereign" },
        allies: true,
        intro: ["sovereign", "THE CROWN… MUST NOT… FALL."],
        win: [["sovereign", "…Free. I am… free. But she has taken the crown."]],
        loss: [["sovereign", "KNEEL."]],
      },
    ],
  },
  {
    id: "ch9",
    title: "The Crown's Choice",
    subtitle: "The edge of the world",
    element: "Fire",
    rewards: { shards: 400, packs: 2 },
    beats: [
      {
        type: "scene",
        lines: [
          ["nyx", "Thank you. You weakened it so beautifully."],
          ["narrator", "Nyx stands at the edge of the summit, the Crown of the Four Winds burning in her hands."],
          ["nyx", "Four elements, held in balance by one tired old god. I will show the world what it is without them."],
        ],
      },
      { type: "scene", when: { ally: "mara" }, lines: [["mara", "Not while the tide still turns. {name} — we are with you."]] },
      { type: "scene", when: { ally: "ignis" }, lines: [["ignis", "You will not unmake my fire, Archmage. {name} — strike, and I will burn beside you."]] },
      { type: "scene", when: { zephyra: "spared" }, lines: [["zephyra", "Did someone order a distraction? I brought the whole airship."]] },
      {
        type: "duel",
        foe: { opponent: "nyx" },
        modifiers: [
          { id: "arcane", stacks: 2 },
          { id: "searing", stacks: 1 },
        ],
        maxHP: 130,
        allies: true,
        title: "Crowned in void",
        intro: ["nyx", "Then come. Let us find out which of us the elements prefer."],
        win: [["nyx", "No… the void was supposed to be… silence…"]],
        loss: [["nyx", "The elements have chosen. Kneel with them."]],
      },
      {
        type: "scene",
        lines: [
          ["narrator", "The crown rolls to your feet. It is warm, and it is waiting."],
          ["sovereign", "Return it to me, and I will hold the balance as I always have."],
          ["pip", "Or… you could wear it. You beat everyone. Maybe you'd do it better."],
        ],
        choice: {
          id: "crown",
          prompt: "What do you do with the Crown of the Four Winds?",
          options: [
            { id: "balance", label: "Return the crown to the Sovereign", hint: "Restore the old balance.", set: { ending: "balance" } },
            { id: "crowned", label: "Wear the crown yourself", hint: "Rule the four winds.", set: { ending: "crowned" } },
            { id: "free", label: "Shatter the crown", hint: "Let the elements run free.", set: { ending: "free" } },
          ],
        },
      },
      {
        type: "scene",
        when: { ending: "balance" },
        reward: { title: "Keeper of Balance" },
        lines: [
          ["narrator", "The Sovereign's light returns, steady and gold. The winds settle into their four directions."],
          ["sovereign", "A thousand years more, then. I will try to deserve them."],
          ["sel", "The Archive will remember this, {name}. So will I."],
        ],
      },
      {
        type: "scene",
        when: { ending: "crowned" },
        reward: { title: "Crown of the Four Winds" },
        lines: [
          ["narrator", "The crown fits as if it had been waiting for you. The four winds bow — all at once, from every direction."],
          ["sovereign", "Then the burden is yours. Carry it better than I did."],
          ["pip", "Do I have to call you Your Majesty now? I'm going to call you Your Majesty now."],
        ],
      },
      {
        type: "scene",
        when: { ending: "free" },
        reward: { title: "Breaker of Crowns" },
        lines: [
          ["narrator", "The crown breaks with a sound like the first thunder. The elements scatter — wild, unruled, alive."],
          ["sovereign", "…So. No one holds them now. Not even me."],
          ["pip", "Is that good? It feels good. It feels scary. Mostly good."],
        ],
      },
      {
        type: "scene",
        lines: [
          ["narrator", "But the shockwave of that night ran out across the land — into the Wastes, the Coast, the Deep Wood, the Peaks and the Crypts."],
          ["narrator", "The road goes on."],
        ],
      },
    ],
  },
];

// ---- region acts ---------------------------------------------------------------
// Each act: arrive (with a line for the ending you chose), two road duels and
// a boss, then an epilogue. Foes are generated from the region's own species.

const ENDING_LINES = {
  balance: "Even with the Sovereign restored, the shockwave woke things here that should have stayed asleep.",
  crowned: "The crown on your brow hums as you arrive. The land knows who wears it — and not all of it is glad.",
  free: "With no crown to hold them, the elements here have gone wild.",
};

const REGION_ACTS = [
  {
    regionId: "ashen-wastes",
    title: "Cinders and Teeth",
    element: "Fire",
    arrive: "The Ashen Wastes: a burnt country of cinder dunes and smoking vents, where only the desperate cross.",
    boss: "Something vast moves under the cinder dunes, and the vents breathe in time with it.",
    after: "The vents fall quiet. For the first time in a hundred years, rain hisses on the cinders.",
  },
  {
    regionId: "drowned-coast",
    title: "The Tide Bell",
    element: "Water",
    arrive: "The Drowned Coast: sunken towns and black tide-pools, haunted by wreckers and things from the deep.",
    boss: "A drowned bell rings beneath the waves. Whatever rings it is coming ashore.",
    after: "The bell stops. The tide goes out, and keeps going out, and the sunken streets see the sun.",
  },
  {
    regionId: "thornwood",
    title: "The Wood That Remembers",
    element: "Earth",
    arrive: "Thornwood Deep: an old forest that does not want you in it. Everything here has teeth.",
    boss: "The trees lean in. At the heart of the wood, the oldest thing in it opens its eyes.",
    after: "The branches part to let you leave. You are fairly sure that has never happened before.",
  },
  {
    regionId: "stormspire",
    title: "Thunder's Nest",
    element: "Air",
    arrive: "The Stormspire Peaks: lightning-scarred cliffs where deserters hide and drakes nest in the thunder.",
    boss: "The storm above the highest peak has a heartbeat — and a temper.",
    after: "The storm breaks into a dozen small ones and wanders off over the plains, grumbling.",
  },
  {
    regionId: "hollow-crypts",
    title: "Nyx's Echo",
    element: "Neutral",
    arrive: "The Hollow Crypts again: the dead kingdom where Nyx gathered her followers. Some of them are still here.",
    boss: "In the deepest crypt, someone has been studying Nyx's notes — and learning faster than she ever did.",
    after: "The last of Nyx's work burns. The Crypts are only a graveyard again, which is an improvement.",
  },
  {
    regionId: "borderlands",
    title: "The Long Road Home",
    element: "Earth",
    arrive: "The Borderlands, where it all began. Word of you has spread — and every bandit on the road wants to be the one who beat you.",
    boss: "Rook the Toll-Taker has gathered every outlaw in the Borderlands, and a reputation to win back.",
    bossName: { name: "Rook the Toll-Taker", shortName: "Rook", title: "King of the Borderlands" },
    after: "Rook tips his hat. \"Road's yours,\" he says, and for once he means it. The Academy's towers rise ahead.",
  },
];

function regionAct(act, i) {
  const base = 16 + i * 4;
  return {
    id: `act${i + 1}`,
    act: "regions",
    title: act.title,
    subtitle: `Act ${i + 1}`,
    element: act.element,
    rewards: { shards: 300 + i * 100, packs: 2 },
    beats: [
      {
        type: "scene",
        lines: [
          ["narrator", act.arrive],
          ...Object.entries(ENDING_LINES).map(([ending, text]) => ({ when: { ending }, line: ["narrator", text] })),
          ["pip", i === 0 ? "I wrote you a letter, but then I remembered I could just come along. So I came along!" : "Onwards! I've packed snacks. Mostly snacks."],
        ],
      },
      {
        type: "duel",
        foe: { generate: { level: base, salt: 100 + i * 3, rank: "foe", regionId: act.regionId } },
        intro: ["narrator", "Something on the road ahead takes an interest in you."],
        win: [["narrator", "The road is clear — for a while."]],
        loss: [["narrator", "You fall back to catch your breath."]],
      },
      {
        type: "duel",
        foe: { generate: { level: base + 2, salt: 101 + i * 3, rank: "elite", regionId: act.regionId } },
        intro: ["narrator", "This one has been waiting for you specifically."],
        win: [["narrator", "It goes down hard, and the land goes very quiet."]],
        loss: [["narrator", "Not yet. You will need to be stronger — or cleverer."]],
      },
      { type: "scene", lines: [["narrator", act.boss]] },
      {
        type: "duel",
        foe: { generate: { level: base + 4, salt: 102 + i * 3, rank: "boss", modifierCount: 1 + i, regionId: act.regionId }, ...(act.bossName ?? {}) },
        allies: true,
        intro: ["narrator", "The ground itself seems to hold its breath."],
        win: [["narrator", act.after]],
        loss: [["narrator", "You are driven back. The land waits for your return."]],
      },
    ],
  };
}

export const CHAPTERS = [...MAIN.map((c) => ({ ...c, act: "main" })), ...REGION_ACTS.map(regionAct)];
export const CHAPTER_IDS = CHAPTERS.map((c) => c.id);
