// Who sounds like what. Every character has a voice profile, used two ways:
//
//   spoken — the browser's own speech voices (Web Speech API), cast per
//            character from the voices installed, then tuned: `pitch` (0–2)
//            and `rate` (1 = normal), an accent to prefer, and an `aura`: a
//            bed of effects played under the line (Nyx's void shimmer, the
//            Sovereign's rumble), since browser speech can't be processed.
//   babble — a synthesised "character voice" (see babble.js): a sung source
//            through vowel formants, one blip per syllable, with real effects
//            on it (growl, ring modulation, sub-octave, whisper, echo, reverb).
//
// `swing` (0–1) is how much moods move the voice: Pip's goes everywhere when
// nervous; Nyx's barely moves at all. Registers describe pitch and timbre, not
// who the character is: "high", "mid", "low", "deep".

// babble keys: base (Hz), range (semitones of melody), speed (syllables / s),
// wave (oscillator), formant (vowel-formant scale: >1 smaller and brighter,
// <1 bigger and darker), breath (0–1 air), growl (drive), sub (an octave
// below), whisper (noise instead of a tone), ring (Hz of ring modulation),
// vibrato ({ rate, depth } in cents), level (loudness fine-tuning).
const P = (p) => ({ accent: ["en-US", "en-GB"], prefer: [], swing: 0.5, fx: { reverb: 0.15, echo: 0 }, aura: null, ...p });

export const VOICE_PROFILES = {
  narrator: P({
    label: "Warm storyteller",
    register: "low",
    accent: ["en-GB", "en-AU", "en-US"],
    pitch: 0.9,
    rate: 0.92,
    swing: 0,
    babble: { base: 120, range: 4, speed: 6.5, wave: "triangle", formant: 0.95, breath: 0.25 },
    fx: { reverb: 0.35, echo: 0 },
  }),
  player: P({
    label: "Steady challenger",
    register: "mid",
    pitch: 1,
    rate: 1.02,
    swing: 0.4,
    babble: { base: 165, range: 6, speed: 8, wave: "sawtooth", formant: 1.05, breath: 0.1 },
  }),
  sel: P({
    label: "Old archivist, dry and careful",
    register: "low",
    accent: ["en-GB", "en-IE", "en-US"],
    pitch: 0.75,
    rate: 0.86,
    swing: 0.2,
    babble: { base: 130, range: 5, speed: 6, wave: "triangle", formant: 0.98, breath: 0.35, vibrato: { rate: 5.5, depth: 30 } },
    fx: { reverb: 0.3, echo: 0 },
    aura: "page",
  }),

  // ---- the rivals
  pip: P({
    label: "Bright, breathless, all excitement",
    register: "high",
    accent: ["en-US", "en-AU", "en-GB"],
    pitch: 1.55,
    rate: 1.18,
    swing: 0.9,
    babble: { base: 300, range: 10, speed: 11, wave: "square", formant: 1.25, breath: 0.1 },
    fx: { reverb: 0.12, echo: 0 },
    aura: "spark",
  }),
  mara: P({
    label: "Calm healer, soft and unhurried",
    register: "high",
    accent: ["en-GB", "en-IE", "en-AU", "en-US"],
    pitch: 1.08,
    rate: 0.84,
    swing: 0.2,
    babble: { base: 220, range: 5, speed: 6.2, wave: "triangle", formant: 1.12, breath: 0.4, vibrato: { rate: 4, depth: 12 }, level: 0.65 },
    fx: { reverb: 0.45, echo: 0.15 },
    aura: "water",
  }),
  brakk: P({
    label: "Hill troll: loud, slow, gravel",
    register: "deep",
    accent: ["en-US", "en-AU", "en-GB"],
    pitch: 0.25,
    rate: 0.88,
    swing: 1,
    babble: { base: 72, range: 7, speed: 6, wave: "sawtooth", formant: 0.72, breath: 0.2, growl: 6, sub: true },
    fx: { reverb: 0.2, echo: 0 },
    aura: "stone",
  }),
  zephyra: P({
    label: "Sky-thief: quick, sly, laughing",
    register: "high",
    accent: ["en-AU", "en-GB", "en-US"],
    pitch: 1.3,
    rate: 1.12,
    swing: 0.55,
    babble: { base: 240, range: 12, speed: 10, wave: "sawtooth", formant: 1.15, breath: 0.45 },
    fx: { reverb: 0.25, echo: 0.2 },
    aura: "wind",
  }),
  ignis: P({
    label: "Ancient drake: proud, smouldering",
    register: "low",
    accent: ["en-GB", "en-US"],
    pitch: 0.5,
    rate: 0.86,
    swing: 0.85,
    babble: { base: 95, range: 6, speed: 6, wave: "sawtooth", formant: 0.82, breath: 0.3, growl: 3, sub: true },
    fx: { reverb: 0.35, echo: 0 },
    aura: "ember",
  }),
  nyx: P({
    label: "Void archmage: cold, flat, echoing",
    register: "high",
    accent: ["en-GB", "en-US"],
    pitch: 0.7,
    rate: 0.9,
    swing: 0.08,
    babble: { base: 175, range: 2, speed: 7, wave: "triangle", formant: 1.02, breath: 0.5, ring: 37, whisper: false },
    fx: { reverb: 0.5, echo: 0.45 },
    aura: "void",
  }),
  sovereign: P({
    label: "Vast, ancient, many voices at once",
    register: "deep",
    accent: ["en-GB", "en-US"],
    pitch: 0.05,
    rate: 0.74,
    swing: 0.2,
    babble: { base: 58, range: 4, speed: 4.6, wave: "sawtooth", formant: 0.66, breath: 0.15, sub: true, growl: 1.5, vibrato: { rate: 3.5, depth: 15 } },
    fx: { reverb: 0.8, echo: 0.2 },
    aura: "crown",
  }),
};

/** Voices for generated foes, by species. Beasts don't talk: their lines are noises. */
const SPECIES_PROFILES = {
  bandit: P({ label: "Rough and quick", register: "mid", pitch: 0.9, rate: 1.12, swing: 0.6, babble: { base: 140, range: 7, speed: 9, wave: "sawtooth", formant: 0.95, breath: 0.2, growl: 1.5 } }),
  cultist: P({ label: "Fervent, a little unhinged", register: "mid", pitch: 1.15, rate: 1.12, swing: 0.8, babble: { base: 190, range: 9, speed: 9.5, wave: "sawtooth", formant: 1.05, breath: 0.3 }, fx: { reverb: 0.3, echo: 0.3 } }),
  deserter: P({ label: "Tired and wary", register: "mid", pitch: 0.82, rate: 0.9, swing: 0.3, babble: { base: 135, range: 4, speed: 6.5, wave: "triangle", formant: 0.95, breath: 0.35 } }),
  witchhunter: P({ label: "Stern zealot", register: "low", accent: ["en-GB", "en-US"], pitch: 0.65, rate: 0.95, swing: 0.6, babble: { base: 110, range: 5, speed: 7, wave: "sawtooth", formant: 0.88, breath: 0.15 }, fx: { reverb: 0.3, echo: 0 } }),
  sellsword: P({ label: "Flat and businesslike", register: "mid", pitch: 0.8, rate: 1, swing: 0.1, babble: { base: 130, range: 3, speed: 7.5, wave: "sawtooth", formant: 0.92, breath: 0.1 } }),
  troll: P({ label: "Deep and dull", register: "deep", pitch: 0.3, rate: 0.85, swing: 0.9, babble: { base: 70, range: 6, speed: 5.5, wave: "sawtooth", formant: 0.7, growl: 5, sub: true }, aura: "stone" }),
  ghoul: P({ label: "Wet rasp", register: "low", pitch: 0.55, rate: 1.05, swing: 0.8, babble: { base: 100, range: 8, speed: 8, wave: "sawtooth", formant: 0.85, breath: 0.7, growl: 4, whisper: true }, fx: { reverb: 0.3, echo: 0.1 } }),
  wraith: P({ label: "Whisper on the wind", register: "high", pitch: 1.1, rate: 0.85, swing: 0.4, babble: { base: 200, range: 6, speed: 6, wave: "triangle", formant: 1.1, breath: 0.9, whisper: true }, fx: { reverb: 0.6, echo: 0.5 }, aura: "void" }),
  lich: P({ label: "Dry and dead", register: "low", accent: ["en-GB", "en-US"], pitch: 0.6, rate: 0.88, swing: 0.1, babble: { base: 110, range: 3, speed: 6.5, wave: "triangle", formant: 0.9, breath: 0.5, ring: 29 }, fx: { reverb: 0.5, echo: 0.35 }, aura: "void" }),
  golem: P({ label: "Grinding stone", register: "deep", pitch: 0.2, rate: 0.78, swing: 0.1, babble: { base: 62, range: 2, speed: 4.5, wave: "square", formant: 0.7, growl: 2, sub: true, ring: 18 }, fx: { reverb: 0.4, echo: 0 }, aura: "stone" }),
  drake: P({ label: "Proud and smouldering", register: "low", pitch: 0.5, rate: 0.9, swing: 0.8, babble: { base: 92, range: 6, speed: 6, wave: "sawtooth", formant: 0.82, growl: 3, sub: true }, aura: "ember" }),
};

const KIND_PROFILES = {
  human: SPECIES_PROFILES.sellsword,
  monster: SPECIES_PROFILES.ghoul,
  beast: SPECIES_PROFILES.drake,
};

/** A stable small number from a string, for per-foe variation. */
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000; // 0–1
}

/**
 * The voice for a speaker: a speaker id ("narrator", "player", "sel", a rival
 * id) or an opponent object (story rivals by id, generated foes by species,
 * with a small seeded variation so no two road foes sound quite alike).
 */
export function voiceProfileFor(speaker) {
  const id = typeof speaker === "string" ? speaker : speaker?.id;
  if (id && VOICE_PROFILES[id]) return { id, ...VOICE_PROFILES[id] };
  const o = typeof speaker === "object" && speaker ? speaker : {};
  const base = SPECIES_PROFILES[o.species] ?? KIND_PROFILES[o.kind] ?? VOICE_PROFILES.player;
  const r = hash(String(id ?? o.name ?? "foe"));
  const shift = (r - 0.5) * 0.24; // ±0.12
  return {
    ...base,
    id: id ?? `species:${o.species ?? o.kind ?? "anyone"}`,
    // profiles sharing a species share a casting key, so road foes reuse a few voices rather than all
    castKey: `species:${o.species ?? o.kind ?? "anyone"}`,
    pitch: Math.max(0, Math.min(2, base.pitch + shift)),
    rate: base.rate * (1 + (r - 0.5) * 0.1),
    babble: { ...base.babble, base: base.babble.base * (1 + shift * 0.6) },
  };
}

/** Species that are machines (constructs): they keep a synthesised, grinding voice instead of a recorded one. */
export const MACHINE_SPECIES = new Set(["golem"]);
export const isMachine = (speaker) => typeof speaker === "object" && MACHINE_SPECIES.has(speaker?.species);

/**
 * Which recorded voice a speaker uses (see public/voice/manifest.json): named
 * characters by id, generated foes by species. The recording tool
 * (tools/voice) files every line under the same key.
 */
export function voiceKeyFor(speaker) {
  const id = typeof speaker === "string" ? speaker : speaker?.id;
  if (id && VOICE_PROFILES[id]) return id;
  const o = typeof speaker === "object" && speaker ? speaker : {};
  if (o.species) return `species:${o.species}`;
  if (o.kind) return `kind:${o.kind}`;
  return id ?? "player";
}

/** True for speakers that make noises instead of talking (beasts). */
export const isBeast = (speaker) => typeof speaker === "object" && speaker?.kind === "beast" && !VOICE_PROFILES[speaker.id];

// How each mood bends a voice, at full swing.
const MOOD_DELIVERY = {
  focused: { pitch: 0, rate: 1, volume: 1 },
  confident: { pitch: 0.03, rate: 0.96, volume: 1 },
  triumphant: { pitch: 0.08, rate: 0.98, volume: 1.05 },
  nervous: { pitch: 0.14, rate: 1.12, volume: 0.88 },
  desperate: { pitch: 0.2, rate: 1.18, volume: 1 },
  angry: { pitch: -0.08, rate: 1.12, volume: 1.1 },
};

/**
 * How to deliver a line: the speaker's mood (scaled by their swing) and what
 * the text itself says — shouted in capitals, exclaimed, asked, or trailing off.
 */
export function deliveryFor(text, mood = "focused", swing = 0.5) {
  const m = MOOD_DELIVERY[mood] ?? MOOD_DELIVERY.focused;
  const s = String(text ?? "");
  const letters = s.replace(/[^A-Za-z]/g, "");
  const caps = letters.length >= 3 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6;
  const exclaim = /!/.test(s);
  const question = /\?\s*$/.test(s);
  const trailing = /^\s*…|\.\.\.|…\s*$/.test(s);
  return {
    pitch: m.pitch * swing + (caps ? 0.1 : exclaim ? 0.05 : 0),
    rate: (1 + (m.rate - 1) * swing) * (caps ? 1.05 : 1) * (trailing ? 0.92 : 1),
    volume: Math.min(1, (1 + (m.volume - 1) * swing) * (caps ? 1.1 : 1)),
    shout: caps,
    exclaim,
    question,
  };
}

/** A line each character says when you preview their voice in Settings. */
export const VOICE_SAMPLES = {
  narrator: "Long ago, the four elements ran wild — until the Sovereign pressed them into cards.",
  player: "Shuffle up. Let's duel!",
  sel: "Every card remembers the hand that played it. Mind what yours remembers.",
};
