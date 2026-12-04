// How an opponent behaves at the table, beyond which cards it picks: how long
// it thinks, whether it hesitates over a card, when it ascends a card,
// how bold it is with the stakes, and how its mood swings as the duel goes.
//
// Every opponent has a temperament (rivals by name, generated foes by
// species). Its mood is worked out from the duel: it changes the AI's play
// style a little (a desperate brute goes all in, a desperate healer turtles),
// its face, and what it says.

export const TEMPERAMENTS = {
  eager: {
    label: "Eager",
    think: [450, 900], // ms at normal speed, at the start of its turn
    consider: [350, 650], // holding a card up before playing it
    hesitate: 0.35, // chance to pick up one card, then change its mind
    burst: "asap", // unleashes the moment the burst is primed and sealed
    boldness: 0.55, // takes and raises the stakes
    tilt: 0.8, // how much its mood moves its play
  },
  calm: { label: "Calm", think: [1100, 1700], consider: [500, 800], hesitate: 0.05, burst: "patient", boldness: 0.25, tilt: 0.2 },
  brute: { label: "Brute", think: [350, 700], consider: [250, 450], hesitate: 0.02, burst: "asap", boldness: 0.75, tilt: 1 },
  trickster: { label: "Trickster", think: [700, 1500], consider: [450, 900], hesitate: 0.5, burst: "surprise", boldness: 0.6, tilt: 0.5 },
  proud: { label: "Proud", think: [800, 1300], consider: [400, 650], hesitate: 0.1, burst: "finisher", boldness: 0.8, tilt: 0.9 },
  cold: { label: "Cold", think: [650, 950], consider: [300, 450], hesitate: 0, burst: "finisher", boldness: 0.4, tilt: 0.05 },
  ancient: { label: "Ancient", think: [1200, 2000], consider: [550, 900], hesitate: 0.05, burst: "patient", boldness: 0.5, tilt: 0.15 },
  feral: { label: "Feral", think: [300, 650], consider: [200, 400], hesitate: 0, burst: "asap", boldness: 0.7, tilt: 0.9 },
};

// Story rivals by id; generated foes by species.
const BY_RIVAL = { pip: "eager", mara: "calm", brakk: "brute", zephyra: "trickster", ignis: "proud", nyx: "cold", sovereign: "ancient" };
const BY_SPECIES = {
  bandit: "trickster",
  cultist: "eager",
  deserter: "calm",
  witchhunter: "proud",
  sellsword: "cold",
  troll: "brute",
  ghoul: "feral",
  wraith: "trickster",
  lich: "cold",
  golem: "calm",
  wolf: "feral",
  bear: "feral",
  boar: "feral",
  spider: "feral",
  serpent: "feral",
  drake: "proud",
};

export function temperamentOf(opponent) {
  const id = opponent?.temperament ?? BY_RIVAL[opponent?.id] ?? BY_SPECIES[opponent?.species] ?? "calm";
  return { id, ...TEMPERAMENTS[id] };
}

// ---------------------------------------------------------------- moods

export const MOODS = {
  focused: { label: "Focused", icon: null, mouth: null },
  confident: { label: "Confident", icon: "crown", mouth: "smirk" },
  triumphant: { label: "Going for the kill", icon: "target", mouth: "grin" },
  nervous: { label: "Nervous", icon: "warning", mouth: "grim" },
  desperate: { label: "Desperate", icon: "skull", mouth: "grim" },
  angry: { label: "Furious", icon: "burn", mouth: "sneer" },
};

/**
 * The opponent's mood from where the duel stands. `stung`: it took a big hit
 * since its last turn (hot-headed temperaments get angry).
 */
export function moodFor({ me, them, stung = false, temperament }) {
  const mine = me.HP / me.maxHP;
  const theirs = them.HP / them.maxHP;
  if (stung && temperament.tilt >= 0.5 && mine > 0.25) return "angry";
  if (mine <= 0.25) return "desperate";
  if (theirs <= 0.25 && mine > theirs) return "triumphant";
  if (mine - theirs >= 0.25) return "confident";
  if (theirs - mine >= 0.2) return "nervous";
  return "focused";
}

/** Play-style weights (see Ai.js) for a temperament in a mood. Hot-headed ones swing more. */
export function moodStyle(base, mood, temperament) {
  const t = temperament.tilt;
  const s = { ...base };
  const reckless = ["brute", "proud", "feral", "eager"].includes(temperament.id);
  switch (mood) {
    case "angry":
      s.damage = (s.damage ?? 1) + 0.35 * t;
      s.safety = (s.safety ?? 1) - 0.25 * t;
      break;
    case "desperate":
      if (reckless) s.damage = (s.damage ?? 1) + 0.4 * t;
      else {
        s.safety = (s.safety ?? 1) + 0.4;
        s.protection = (s.protection ?? 0.6) + 0.3;
      }
      break;
    case "nervous":
      s.safety = (s.safety ?? 1) + 0.2 * (1 - t);
      break;
    case "triumphant":
      s.damage = (s.damage ?? 1) + 0.3;
      break;
    case "confident":
      s.damage = (s.damage ?? 1) + 0.1;
      break;
    default:
  }
  return s;
}

/** Extra sloppiness from a mood (nerves and rage make mistakes). */
export function moodNoise(mood, temperament) {
  if (mood === "angry") return 3 * temperament.tilt;
  if (mood === "nervous" || mood === "desperate") return 2 * temperament.tilt;
  return 0;
}

/** How long thinking takes in a mood (nerves slow you down, rage speeds you up). */
export const moodPace = (mood) => ({ nervous: 1.3, desperate: 1.45, angry: 0.65, triumphant: 0.85 })[mood] ?? 1;

// ---------------------------------------------------------------- lines
// What each temperament says when its own lines (opponents.js) don't cover
// the moment. Feral foes don't talk; they make noises.

export const TEMPERAMENT_LINES = {
  eager: {
    think: ["Okay, okay, okay…", "Ooh, which one?", "Wait — I know this!"],
    confident: ["This is going great!", "I'm actually good at this?!"],
    nervous: ["Uh. Hm. That's… fine. Totally fine.", "Don't panic, don't panic…"],
    desperate: ["Okay, NEW new plan!", "One more trick. I have one more trick. Probably."],
    angry: ["Hey! That was mean!", "Oh, now it's ON!"],
    triumphant: ["I'm gonna win! I'm actually gonna win!"],
    burst: ["Here it comes — everything at once!", "I've been saving this!"],
    yourBurst: ["Whoa! WHOA!", "Can you teach me that?"],
    clash: ["Double or nothing!", "Let's make it interesting!"],
    yourClash: ["Uh — sure! Yes! Accepted!"],
    trap: ["Gotcha! Ha!"],
    yourTrap: ["That wasn't there before!"],
    summon: ["Go, go, go!"],
  },
  calm: {
    think: ["…", "Let me see.", "Patience."],
    confident: ["The current carries me.", "You are tiring."],
    nervous: ["Breathe.", "Steady."],
    desperate: ["Not like this.", "Hold. Just hold."],
    angry: ["That was unwise.", "Hm."],
    triumphant: ["It's over. Rest now."],
    burst: ["Now.", "All at once, then."],
    yourBurst: ["Impressive.", "A flood. I'll wait it out."],
    clash: ["Raise the stakes? Very well."],
    yourClash: ["As you wish."],
    trap: ["I saw you coming."],
    yourTrap: ["Clever."],
    summon: ["Stand with me."],
  },
  brute: {
    think: ["Hrrm.", "SMASH which one…"],
    confident: ["HA! Soft!", "More! Give me more!"],
    nervous: ["You hit… okay. Okay.", "Grr."],
    desperate: ["I DON'T FALL!", "ALL OF IT! NOW!"],
    angry: ["YOU'LL PAY FOR THAT!", "RAAAGH!"],
    triumphant: ["Crunch time. Your bones."],
    burst: ["EVERYTHING!", "BIG ONE!"],
    yourBurst: ["Tickles!", "…Ow."],
    clash: ["DOUBLE! DOUBLE!"],
    yourClash: ["HA! Yes!"],
    trap: ["Stepped in it!"],
    yourTrap: ["CHEAT!"],
    summon: ["Get 'em!"],
  },
  trickster: {
    think: ["Hmm, hmm, hmm…", "Which cup is the ball under?", "Or perhaps…"],
    confident: ["Keep watching the wrong hand.", "You're doing exactly what I hoped."],
    nervous: ["Ah. That wasn't in the script.", "Improvise, improvise…"],
    desperate: ["One last card up my sleeve…", "Watch closely now."],
    angry: ["Oh, you'll regret that.", "Rude."],
    triumphant: ["And for my final trick…"],
    burst: ["Surprise!", "Ta-da!"],
    yourBurst: ["Showy. I like it.", "Oh, you're fun."],
    clash: ["Let's raise the stakes, shall we?"],
    yourClash: ["Ooh, a gambler. Accepted."],
    trap: ["Mind your step!", "Did I forget to mention that?"],
    yourTrap: ["…Well played.", "A trick for a trickster."],
    summon: ["Meet my friend."],
  },
  proud: {
    think: ["Know your place.", "A moment."],
    confident: ["As expected.", "Was there ever any doubt?"],
    nervous: ["This changes nothing.", "A lucky blow."],
    desperate: ["I will NOT lose to you!", "I am not finished!"],
    angry: ["How DARE you.", "You'll burn for that."],
    triumphant: ["Kneel, and it ends quickly."],
    burst: ["Witness true power!", "Behold!"],
    yourBurst: ["A cheap trick.", "…Not bad."],
    clash: ["Double it. I insist."],
    yourClash: ["You challenge ME? Gladly."],
    trap: ["Predictable."],
    yourTrap: ["Cowardly tricks!"],
    summon: ["Serve me."],
  },
  cold: {
    think: ["Calculating.", "…"],
    confident: ["Within expectations.", "Your odds are falling."],
    nervous: ["Variance.", "Adjusting."],
    desperate: ["Final option.", "Acceptable losses."],
    angry: ["Noted.", "…"],
    triumphant: ["Checkmate."],
    burst: ["Executing.", "Now."],
    yourBurst: ["Anticipated.", "Inefficient, but effective."],
    clash: ["The odds favour me. Raise."],
    yourClash: ["Accepted."],
    trap: ["Predicted."],
    yourTrap: ["Unforeseen. Recalculating."],
    summon: ["Deploying."],
  },
  ancient: {
    think: ["I have seen this before.", "Mm."],
    confident: ["The ages are on my side.", "You are young."],
    nervous: ["Interesting…", "It has been long since I bled."],
    desperate: ["The old powers stir…", "Not yet. Not yet."],
    angry: ["You test an old patience.", "Careful, little spark."],
    triumphant: ["Time takes everyone."],
    burst: ["The elements answer!", "Feel the weight of ages."],
    yourBurst: ["Ah. You have the gift.", "Bright… for a moment."],
    clash: ["Let us wager, then."],
    yourClash: ["Bold. I accept."],
    trap: ["Older than your grandfather's grandfather."],
    yourTrap: ["Cunning."],
    summon: ["Rise."],
  },
  feral: {
    think: ["*sniffs the air*", "*circles slowly*", "*low growl*"],
    confident: ["*bares its teeth*", "*paws the ground*"],
    nervous: ["*backs away a step*", "*whines*"],
    desperate: ["*wild-eyed snarl*", "*thrashes*"],
    angry: ["*ROARS*", "*hackles rise*"],
    triumphant: ["*licks its lips*"],
    burst: ["*HOWLS*", "*erupts*"],
    yourBurst: ["*flinches*", "*yelps*"],
    clash: ["*stares you down*"],
    yourClash: ["*snarls*"],
    trap: ["*snaps its jaws*"],
    yourTrap: ["*yelps*"],
    summon: ["*calls out*"],
  },
};

/** A line for this moment: the opponent's own lines first, then its temperament's. */
export function lineFor(opponent, event, random = Math.random) {
  const own = opponent?.lines?.[event];
  const fallback = TEMPERAMENT_LINES[temperamentOf(opponent).id]?.[event];
  const pool = own?.length ? own : fallback ?? [];
  return pool.length ? pool[Math.floor(random() * pool.length)] : null;
}

/** A delay in ms within [min, max] at the chosen speed. */
export function within([min, max], speed = 1, random = Math.random) {
  return Math.round((min + random() * (max - min)) * speed);
}
