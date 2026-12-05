// Sound effects, each a small recipe of synthesised layers (see engine.js):
// a transient (the click at the front), a body (the thump or tone) and a tail
// (the shimmer, reverb or echo), so they read clearly even when stacked.
// Play one with sfx(name, options); unknown names and muted sound are ignored.

import { getCore, hz, noise, sfxAudible, tone } from "./engine";
import { haptic } from "./haptics";

// Notes as MIDI numbers.
const C5 = 72;
const MAJOR = [0, 4, 7, 12, 16, 19, 24];
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const rnd = (a, b) => a + Math.random() * (b - a);

const arpeggio = (c, out, { root, steps, gap, ...voice }) =>
  steps.forEach((s, i) => tone(c, out, { ...voice, freq: hz(root + s), at: (voice.at ?? 0) + i * gap }));

/** A bell or chime: FM with a fast-decaying index, so it starts bright and mellows. */
const bell = (c, o, { at = 0, note, freq, gain = 0.08, decay = 1.2, wet = 0.5, echo = 0, pan = 0, ratio = 3.5, index = 2.5 }) =>
  tone(c, o, { at, freq: freq ?? hz(note), decay, gain, wet, echo, pan, fm: { ratio, index, decay: 0.05 } });

/** A brass-like stab: sawtooth through a filter that opens and closes. */
const brass = (c, o, { at = 0, note, gain = 0.06, decay = 0.6, sustain = 0.1, wet = 0.35 }) => {
  [-6, 6].forEach((d) =>
    tone(c, o, { at, type: "sawtooth", freq: hz(note), detune: d, attack: 0.03, sustain, decay, gain: gain / 2, wet, filter: { type: "lowpass", freq: 600, to: 2400, q: 1.2 } })
  );
};

/** A sung "aah": a sawtooth through two vowel formants (choirs, the Sovereign, ascension). */
const choir = (c, o, { at = 0, note, gain = 0.035, attack = 0.25, sustain = 0.4, decay = 1.2, wet = 0.7 }) => {
  [700, 1150].forEach((f, i) =>
    tone(c, o, { at, type: "sawtooth", freq: hz(note), detune: i ? 8 : -8, attack, sustain, decay, gain, wet, filter: { type: "bandpass", freq: f, q: 6 }, vibrato: { rate: 5, depth: 12 } })
  );
};

/** A low drum: a sine that drops in pitch, with a soft click on top. */
const drum = (c, o, { at = 0, freq = 110, to = 45, gain = 0.35, decay = 0.35, wet = 0.15 }) => {
  tone(c, o, { at, freq, to, decay, gain, wet });
  noise(c, o, { at, decay: 0.03, gain: gain * 0.4, filter: { type: "bandpass", freq: 1800, q: 1.5 } });
};

/** Crackles: tiny random clicks (fire, sparks). */
const crackle = (c, o, { at = 0, count = 8, span = 0.35, gain = 0.05, pan = 0 }) => {
  for (let i = 0; i < count; i++)
    noise(c, o, { at: at + Math.random() * span, decay: rnd(0.008, 0.025), gain: gain * rnd(0.5, 1.2), pan: pan + rnd(-0.2, 0.2), filter: { type: "highpass", freq: rnd(2500, 6000) } });
};

/** Card plays, by element. `pan` puts the foe's plays a little to the left. */
const PLAY = {
  Fire(c, o, at, pan) {
    // the whoomph of catching fire, a low roar, crackling
    noise(c, o, { at, attack: 0.04, decay: 0.45, gain: 0.55, wet: 0.2, pan, filter: { type: "lowpass", freq: 300, to: 3600, q: 0.8 } });
    tone(c, o, { at, type: "sawtooth", freq: 110, to: 52, decay: 0.38, gain: 0.12, pan, drive: 3, filter: { type: "lowpass", freq: 600 } });
    crackle(c, o, { at: at + 0.05, count: 10, span: 0.45, gain: 0.05, pan });
  },
  Water(c, o, at, pan) {
    // a splash, then bubbles rising
    noise(c, o, { at, attack: 0.01, decay: 0.32, gain: 0.28, wet: 0.3, pan, filter: { type: "bandpass", freq: 2200, to: 500, q: 1.4 } });
    for (let i = 0; i < 5; i++) {
      const f = rnd(380, 900);
      tone(c, o, { at: at + 0.04 + i * rnd(0.03, 0.06), freq: f, to: f * rnd(1.6, 2.3), decay: rnd(0.05, 0.09), gain: 0.09, wet: 0.4, pan: pan + rnd(-0.25, 0.25) });
    }
  },
  Earth(c, o, at, pan) {
    // a deep thud, a rumble and gravel settling
    tone(c, o, { at, freq: 90, to: 34, decay: 0.45, gain: 0.38, pan });
    noise(c, o, { at, decay: 0.32, gain: 0.24, pan, filter: { type: "lowpass", freq: 220 } });
    for (let i = 0; i < 6; i++)
      noise(c, o, { at: at + 0.05 + Math.random() * 0.25, decay: rnd(0.02, 0.05), gain: 0.06, pan: pan + rnd(-0.3, 0.3), filter: { type: "bandpass", freq: rnd(900, 2200), q: 4 } });
  },
  Air(c, o, at, pan) {
    // a gust sweeping across, with a thin whistle in it
    noise(c, o, { at, attack: 0.1, decay: 0.45, gain: 0.6, wet: 0.45, pan: pan - 0.5, panTo: pan + 0.5, filter: { type: "bandpass", freq: 450, to: 2800, q: 2.2 } });
    tone(c, o, { at: at + 0.06, freq: hz(91), to: hz(98), attack: 0.08, decay: 0.3, gain: 0.025, wet: 0.6, pan, vibrato: { rate: 7, depth: 25 } });
  },
  Neutral(c, o, at, pan) {
    // a steel shing
    noise(c, o, { at, attack: 0.01, decay: 0.12, gain: 0.12, pan, filter: { type: "highpass", freq: 3000, to: 6000 } });
    bell(c, o, { at: at + 0.02, freq: 1180, ratio: 2.76, index: 3, decay: 0.5, gain: 0.05, wet: 0.3, pan });
  },
};

/** A swell in the battlefield's element, for a field being laid down. */
const FIELD = {
  Fire: (c, o, at) => {
    noise(c, o, { at, attack: 0.5, decay: 0.9, gain: 0.25, wet: 0.4, filter: { type: "lowpass", freq: 200, to: 1800 } });
    crackle(c, o, { at: at + 0.3, count: 16, span: 1, gain: 0.04 });
  },
  Water: (c, o, at) => noise(c, o, { at, attack: 0.6, decay: 1.1, gain: 0.25, wet: 0.5, pan: -0.6, panTo: 0.6, filter: { type: "lowpass", freq: 400, to: 1300, q: 2 } }),
  Earth: (c, o, at) => {
    tone(c, o, { at, freq: 50, to: 38, attack: 0.3, decay: 1.2, gain: 0.3 });
    noise(c, o, { at, attack: 0.3, decay: 1, gain: 0.2, filter: { type: "lowpass", freq: 160 } });
  },
  Air: (c, o, at) => noise(c, o, { at, attack: 0.5, decay: 1, gain: 0.4, wet: 0.6, pan: 0.7, panTo: -0.7, filter: { type: "bandpass", freq: 600, to: 1800, q: 3 } }),
  Neutral: (c, o, at) => noise(c, o, { at, attack: 0.4, decay: 0.8, gain: 0.15, wet: 0.6, filter: { type: "bandpass", freq: 900, q: 1 } }),
};

/** What a card of each rarity sounds like as it's revealed. */
const REVEAL = {
  Common: (c, o, at) => tone(c, o, { at, type: "triangle", freq: hz(76), decay: 0.25, gain: 0.08, wet: 0.3 }),
  Uncommon: (c, o, at) => arpeggio(c, o, { at, root: 76, steps: [0, 7], gap: 0.07, type: "triangle", decay: 0.35, gain: 0.08, wet: 0.4 }),
  Rare: (c, o, at) => {
    arpeggio(c, o, { at, root: 76, steps: [0, 4, 7, 12], gap: 0.06, type: "triangle", decay: 0.4, gain: 0.08, wet: 0.5 });
    bell(c, o, { at: at + 0.25, note: 88, gain: 0.05, decay: 1.2, echo: 0.3 });
  },
  Epic: (c, o, at) => {
    noise(c, o, { at, attack: 0.3, decay: 0.3, gain: 0.08, wet: 0.5, filter: { type: "highpass", freq: 3000, to: 8000 } });
    arpeggio(c, o, { at: at + 0.2, root: 74, steps: [0, 3, 7, 10, 14, 19], gap: 0.06, type: "triangle", decay: 0.5, gain: 0.08, wet: 0.6 });
    [0, 7, 14].forEach((s) => bell(c, o, { at: at + 0.55, note: 86 + s, gain: 0.04, decay: 1.6, echo: 0.3 }));
  },
  Legendary: (c, o, at) => {
    noise(c, o, { at, attack: 0.6, decay: 0.2, gain: 0.12, wet: 0.5, filter: { type: "bandpass", freq: 400, to: 6000, q: 1 } });
    drum(c, o, { at: at + 0.6, freq: 80, to: 35, gain: 0.45, decay: 0.8, wet: 0.4 });
    [60, 64, 67, 72].forEach((n, i) => brass(c, o, { at: at + 0.6 + i * 0.02, note: n, gain: 0.08, sustain: 0.5, decay: 1.2 }));
    [72, 76, 79, 84].forEach((n) => choir(c, o, { at: at + 0.7, note: n, gain: 0.025, sustain: 0.6, decay: 1.8 }));
    arpeggio(c, o, { at: at + 0.7, root: 84, steps: [0, 4, 7, 12, 16, 19, 24], gap: 0.05, type: "triangle", decay: 0.5, gain: 0.05, wet: 0.7 });
  },
};

const RECIPES = {
  // ---- interface
  click(c, o, { at }) {
    noise(c, o, { at, decay: 0.012, gain: 0.08, filter: { type: "highpass", freq: 4000 } });
    tone(c, o, { at, type: "triangle", freq: 920, to: 640, decay: 0.05, gain: 0.13 });
  },
  tick: (c, o, { at }) => tone(c, o, { at, type: "triangle", freq: 1046, decay: 0.07, gain: 0.05, wet: 0.2 }),
  choice: (c, o, { at }) => {
    arpeggio(c, o, { at, root: C5, steps: [0, 7, 12], gap: 0.07, type: "triangle", decay: 0.3, gain: 0.08, wet: 0.4 });
    bell(c, o, { at: at + 0.2, note: 91, gain: 0.03, decay: 0.8 });
  },
  deny: (c, o, { at }) => [0, 0.09].forEach((d) => tone(c, o, { at: at + d, type: "square", freq: 155, decay: 0.08, gain: 0.05, filter: { type: "lowpass", freq: 900 } })),
  modalOpen: (c, o, { at }) => noise(c, o, { at, attack: 0.06, decay: 0.12, gain: 0.08, filter: { type: "bandpass", freq: 800, to: 2400, q: 2 } }),
  modalClose: (c, o, { at }) => noise(c, o, { at, attack: 0.03, decay: 0.12, gain: 0.07, filter: { type: "bandpass", freq: 2200, to: 700, q: 2 } }),
  countdown: (c, o, { at, last }) => tone(c, o, { at, type: "triangle", freq: last ? 1320 : 880, decay: last ? 0.3 : 0.1, gain: 0.07, wet: 0.2 }),

  // ---- cards in the hand
  deal: (c, o, { at }) => {
    noise(c, o, { at, attack: 0.005, decay: 0.05, gain: 0.1, pan: 0.4, panTo: 0, filter: { type: "bandpass", freq: 3500, to: 1800, q: 1.2 } });
    noise(c, o, { at: at + 0.045, decay: 0.03, gain: 0.07, filter: { type: "lowpass", freq: 1200 } });
  },
  pickup: (c, o, { at }) => noise(c, o, { at, attack: 0.02, decay: 0.06, gain: 0.07, filter: { type: "bandpass", freq: 1500, to: 3500, q: 1.5 } }),
  drop: (c, o, { at }) => {
    noise(c, o, { at, decay: 0.05, gain: 0.14, filter: { type: "lowpass", freq: 1600 } });
    tone(c, o, { at, freq: 180, to: 90, decay: 0.08, gain: 0.1 });
  },
  swap: (c, o, { at }) =>
    [0, 0.06, 0.12, 0.2].forEach((d, i) => {
      noise(c, o, { at: at + d, decay: 0.05, gain: 0.2, pan: i % 2 ? 0.3 : -0.3, filter: { type: "bandpass", freq: 2400, q: 1.2 } });
      noise(c, o, { at: at + d + 0.03, decay: 0.03, gain: 0.08, filter: { type: "lowpass", freq: 1200 } });
    }),

  // ---- battle
  play: (c, o, { at, element, foe }) => (PLAY[element] ?? PLAY.Neutral)(c, o, at, foe ? -0.35 : 0.2),
  hit(c, o, { at, amount = 8, foe }) {
    const heavy = Math.min(1, amount / 20);
    const pan = foe ? -0.25 : 0.15;
    noise(c, o, { at, decay: 0.015, gain: 0.18, pan, filter: { type: "highpass", freq: 2500 } });
    noise(c, o, { at, decay: 0.12 + heavy * 0.12, gain: 0.2 + heavy * 0.14, pan, drive: 2, filter: { type: "bandpass", freq: 900, to: 250, q: 1.2 } });
    tone(c, o, { at, freq: 160, to: 48, decay: 0.2 + heavy * 0.15, gain: 0.24 + heavy * 0.14, pan });
    if (amount >= 15) {
      tone(c, o, { at, freq: 60, to: 28, decay: 0.7, gain: 0.3 });
      noise(c, o, { at: at + 0.02, attack: 0.02, decay: 0.6, gain: 0.08, wet: 0.6, filter: { type: "lowpass", freq: 600 } });
    }
  },
  shield(c, o, { at }) {
    tone(c, o, { at, freq: 220, to: 330, attack: 0.02, decay: 0.2, gain: 0.12 });
    bell(c, o, { at, freq: 1320, ratio: 1.41, index: 1.5, decay: 0.7, gain: 0.07, wet: 0.5 });
    bell(c, o, { at: at + 0.03, freq: 1980, ratio: 1.41, index: 1, decay: 0.5, gain: 0.04, wet: 0.5 });
  },
  shieldBreak(c, o, { at }) {
    noise(c, o, { at, decay: 0.3, gain: 0.16, filter: { type: "highpass", freq: 3200, to: 1400 } });
    for (let i = 0; i < 7; i++) bell(c, o, { at: at + Math.random() * 0.18, freq: rnd(2500, 5200), ratio: 2.3, index: 1.2, decay: rnd(0.08, 0.2), gain: 0.03, wet: 0.3, pan: rnd(-0.5, 0.5) });
  },
  heal(c, o, { at }) {
    arpeggio(c, o, { at, root: C5, steps: [0, 4, 7, 12, 16], gap: 0.055, decay: 0.45, gain: 0.07, wet: 0.6 });
    noise(c, o, { at, attack: 0.2, decay: 0.4, gain: 0.04, wet: 0.6, filter: { type: "highpass", freq: 6000 } });
    [0, 4, 7].forEach((s) => tone(c, o, { at, type: "triangle", freq: hz(60 + s), attack: 0.15, decay: 0.7, gain: 0.025, wet: 0.5 }));
  },
  burn: (c, o, { at }) => {
    noise(c, o, { at, attack: 0.02, decay: 0.3, gain: 0.08, filter: { type: "highpass", freq: 3500 } });
    crackle(c, o, { at, count: 6, span: 0.3, gain: 0.04 });
  },
  // tier: 1 a trap or small flourish, 2 a raised stake, 3 an ascension — each a little grander.
  combo(c, o, { at, tier = 1 }) {
    const steps = Array.from({ length: 4 + tier * 2 }, (_, i) => PENTATONIC[(i * 3 + 2) % PENTATONIC.length] + 12);
    arpeggio(c, o, { at, root: C5, steps, gap: 0.045, type: "triangle", decay: 0.28, gain: 0.07, wet: 0.65 });
    tone(c, o, { at, freq: 220, to: 440, attack: 0.05, decay: 0.45, gain: 0.08, wet: 0.4 });
    if (tier >= 2) [0, 7, 12].forEach((s) => bell(c, o, { at: at + 0.3, note: C5 + s, decay: 1, gain: 0.035, echo: 0.2 }));
    if (tier >= 3) {
      tone(c, o, { at, freq: 90, to: 40, decay: 0.7, gain: 0.3 });
      noise(c, o, { at, attack: 0.05, decay: 0.9, gain: 0.12, wet: 0.6, filter: { type: "bandpass", freq: 300, to: 3000, q: 1 } });
    }
  },
  ascendReady(c, o, { at }) {
    noise(c, o, { at, attack: 0.4, decay: 0.15, gain: 0.06, wet: 0.5, filter: { type: "bandpass", freq: 800, to: 5000, q: 3 } });
    bell(c, o, { at: at + 0.4, note: 88, decay: 1.2, gain: 0.06, echo: 0.35 });
    bell(c, o, { at: at + 0.48, note: 95, decay: 1.2, gain: 0.04, echo: 0.35 });
  },
  ascend(c, o, { at, element = "Neutral" }) {
    // a rising rush, then a boom, a choir chord and bells
    noise(c, o, { at, attack: 0.55, decay: 0.08, gain: 0.18, wet: 0.4, filter: { type: "bandpass", freq: 300, to: 5000, q: 2 } });
    tone(c, o, { at, type: "sawtooth", freq: 110, to: 440, attack: 0.55, decay: 0.08, gain: 0.04, filter: { type: "lowpass", freq: 2000 } });
    const t = at + 0.6;
    tone(c, o, { at: t, freq: 70, to: 30, decay: 0.9, gain: 0.45 });
    noise(c, o, { at: t, decay: 0.5, gain: 0.2, wet: 0.5, drive: 2, filter: { type: "lowpass", freq: 1200, to: 200 } });
    (PLAY[element] ?? PLAY.Neutral)(c, o, t, 0);
    [60, 64, 67, 71].forEach((n) => choir(c, o, { at: t, note: n, gain: 0.03, sustain: 0.5, decay: 1.6 }));
    [84, 88, 91, 96].forEach((n, i) => bell(c, o, { at: t + 0.05 + i * 0.07, note: n, gain: 0.04, decay: 1.4, echo: 0.3 }));
  },
  clash(c, o, { at }) {
    // a gong: low FM with a long shimmering tail, and a drum roll into it
    for (let i = 0; i < 8; i++) drum(c, o, { at: at + i * 0.045, freq: 140, to: 90, gain: 0.05 + i * 0.015, decay: 0.08 });
    const t = at + 0.38;
    tone(c, o, { at: t, freq: 98, decay: 2.6, gain: 0.22, wet: 0.6, fm: { ratio: 1.43, index: 3, decay: 0.2 } });
    tone(c, o, { at: t, freq: 196.7, decay: 2, gain: 0.08, wet: 0.6, fm: { ratio: 2.11, index: 2, decay: 0.15 } });
    noise(c, o, { at: t, decay: 0.6, gain: 0.1, wet: 0.5, filter: { type: "bandpass", freq: 2400, q: 1 } });
  },
  turn: (c, o, { at }) => {
    bell(c, o, { at, note: 79, decay: 0.8, gain: 0.07, wet: 0.5 });
    bell(c, o, { at: at + 0.11, note: 86, decay: 1, gain: 0.06, wet: 0.5 });
  },
  foeTurn: (c, o, { at }) => {
    drum(c, o, { at, freq: 120, to: 70, gain: 0.16, decay: 0.3, wet: 0.3 });
    tone(c, o, { at, freq: hz(50), decay: 0.6, gain: 0.05, wet: 0.4, filter: { type: "lowpass", freq: 500 } });
  },
  heartbeat: (c, o, { at }) => [0, 0.22].forEach((d, i) => tone(c, o, { at: at + d, freq: 70, to: 40, decay: 0.18, gain: i ? 0.18 : 0.26 })),

  // ---- board cards
  summon(c, o, { at, foe }) {
    const pan = foe ? -0.3 : 0.2;
    noise(c, o, { at, attack: 0.25, decay: 0.1, gain: 0.08, wet: 0.5, pan, filter: { type: "bandpass", freq: 500, to: 3000, q: 2 } });
    arpeggio(c, o, { at, root: 67, steps: [0, 7, 12], gap: 0.06, type: "triangle", decay: 0.3, gain: 0.05, wet: 0.5 });
    drum(c, o, { at: at + 0.3, freq: 100, to: 40, gain: 0.3, decay: 0.3 });
    noise(c, o, { at: at + 0.3, decay: 0.2, gain: 0.08, pan, filter: { type: "lowpass", freq: 500 } });
  },
  unitStrike(c, o, { at, foe }) {
    const pan = foe ? -0.4 : 0.4;
    noise(c, o, { at, attack: 0.03, decay: 0.09, gain: 0.16, pan, panTo: -pan, filter: { type: "bandpass", freq: 1200, to: 4200, q: 2 } });
    bell(c, o, { at: at + 0.1, freq: rnd(1400, 1700), ratio: 2.71, index: 2, decay: 0.25, gain: 0.045, wet: 0.2, pan: -pan / 2 });
  },
  unitHit: (c, o, { at }) => {
    tone(c, o, { at, freq: 200, to: 90, decay: 0.12, gain: 0.14 });
    noise(c, o, { at, decay: 0.06, gain: 0.08, filter: { type: "bandpass", freq: 1200, q: 1.5 } });
  },
  unitDie(c, o, { at }) {
    noise(c, o, { at, attack: 0.02, decay: 0.45, gain: 0.16, wet: 0.4, filter: { type: "lowpass", freq: 3000, to: 200 } });
    tone(c, o, { at, type: "triangle", freq: 440, to: 110, decay: 0.4, gain: 0.07, wet: 0.4 });
    tone(c, o, { at: at + 0.08, freq: 90, to: 40, decay: 0.3, gain: 0.18 });
  },
  equip(c, o, { at }) {
    bell(c, o, { at, freq: 620, ratio: 1.98, index: 4, decay: 0.3, gain: 0.07, wet: 0.2 });
    bell(c, o, { at: at + 0.07, freq: 930, ratio: 2.4, index: 3, decay: 0.25, gain: 0.05, wet: 0.2 });
    noise(c, o, { at, decay: 0.08, gain: 0.08, filter: { type: "bandpass", freq: 3200, q: 2 } });
  },
  relic(c, o, { at }) {
    [0, 5, 10].forEach((s, i) => bell(c, o, { at: at + i * 0.09, note: 81 + s, decay: 1.4, gain: 0.05, echo: 0.4 }));
    tone(c, o, { at, freq: hz(57), attack: 0.3, decay: 1, gain: 0.04, wet: 0.6 });
  },
  relicFire(c, o, { at }) {
    noise(c, o, { at, attack: 0.08, decay: 0.2, gain: 0.08, wet: 0.4, filter: { type: "bandpass", freq: 1500, to: 5000, q: 2 } });
    [0, 7, 12].forEach((s, i) => bell(c, o, { at: at + 0.06 + i * 0.05, note: 84 + s, decay: 0.9, gain: 0.05, echo: 0.3 }));
  },
  field: (c, o, { at, element = "Neutral" }) => {
    (FIELD[element] ?? FIELD.Neutral)(c, o, at);
    [0, 7, 12].forEach((s) => tone(c, o, { at: at + 0.2, type: "triangle", freq: hz(55 + s), attack: 0.4, decay: 1.2, gain: 0.03, wet: 0.6 }));
  },
  fieldFade: (c, o, { at }) => noise(c, o, { at, attack: 0.05, decay: 0.8, gain: 0.08, wet: 0.6, filter: { type: "bandpass", freq: 1600, to: 300, q: 1.5 } }),
  trapSet: (c, o, { at }) => [0, 0.07].forEach((d, i) => noise(c, o, { at: at + d, decay: 0.02, gain: 0.12, filter: { type: "bandpass", freq: i ? 1800 : 2600, q: 6 } })),
  trapSpring(c, o, { at }) {
    noise(c, o, { at, decay: 0.03, gain: 0.25, filter: { type: "highpass", freq: 2000 } });
    bell(c, o, { at, freq: 780, ratio: 2.2, index: 4, decay: 0.35, gain: 0.08, wet: 0.2 });
    tone(c, o, { at: at + 0.02, freq: 420, to: 160, decay: 0.35, gain: 0.07, vibrato: { rate: 22, depth: 90 } });
    RECIPES.combo(c, o, { at: at + 0.05, tier: 1 });
  },

  // ---- results
  victory(c, o, { at }) {
    // a little fanfare: drum, brass stabs climbing, a held major chord with bells
    drum(c, o, { at, freq: 90, to: 40, gain: 0.35, decay: 0.5, wet: 0.3 });
    [[60, 64, 67], [65, 69, 72], [67, 71, 74]].forEach((chord, i) => chord.forEach((n) => brass(c, o, { at: at + i * 0.18, note: n, gain: 0.07, sustain: 0.05, decay: 0.25 })));
    const t = at + 0.56;
    drum(c, o, { at: t, freq: 80, to: 35, gain: 0.4, decay: 0.8, wet: 0.4 });
    [60, 64, 67, 72].forEach((n) => brass(c, o, { at: t, note: n, gain: 0.08, sustain: 0.7, decay: 1.4 }));
    [84, 88, 91, 96].forEach((n, i) => bell(c, o, { at: t + 0.1 + i * 0.08, note: n, gain: 0.04, decay: 1.6, echo: 0.3 }));
  },
  defeat(c, o, { at }) {
    [67, 65, 63, 60].forEach((n, i) => tone(c, o, { at: at + i * 0.22, type: "triangle", freq: hz(n), decay: 0.6, gain: 0.1, wet: 0.5 }));
    tone(c, o, { at, type: "sawtooth", freq: hz(36), attack: 0.3, decay: 2, gain: 0.05, filter: { type: "lowpass", freq: 280 } });
    bell(c, o, { at: at + 0.9, note: 48, ratio: 1.4, index: 2, decay: 2.5, gain: 0.1, wet: 0.7 });
  },
  draw: (c, o, { at }) => [67, 67].forEach((n, i) => bell(c, o, { at: at + i * 0.25, note: n, decay: 0.8, gain: 0.07 })),

  // ---- rewards
  chest(c, o, { at }) {
    // the lid creaks, the lock clicks, then the glitter
    noise(c, o, { at, attack: 0.15, decay: 0.2, gain: 0.08, filter: { type: "bandpass", freq: 300, to: 700, q: 8 } });
    noise(c, o, { at: at + 0.3, decay: 0.02, gain: 0.15, filter: { type: "bandpass", freq: 2500, q: 5 } });
    const t = at + 0.35;
    noise(c, o, { at: t, attack: 0.1, decay: 0.8, gain: 0.07, wet: 0.6, filter: { type: "highpass", freq: 5000 } });
    arpeggio(c, o, { at: t, root: C5, steps: MAJOR, gap: 0.05, type: "triangle", decay: 0.35, gain: 0.08, wet: 0.5 });
    [0, 4, 7].forEach((s) => bell(c, o, { at: t + 0.38, note: C5 + 12 + s, decay: 1.4, gain: 0.04, echo: 0.3 }));
    [72, 76, 79].forEach((n) => choir(c, o, { at: t + 0.3, note: n, gain: 0.02 }));
  },
  boon(c, o, { at }) {
    tone(c, o, { at, freq: 660, to: 1320, attack: 0.04, decay: 0.45, gain: 0.1, wet: 0.6 });
    arpeggio(c, o, { at: at + 0.12, root: 84, steps: [0, 4, 7], gap: 0.06, type: "triangle", decay: 0.3, gain: 0.05, wet: 0.6 });
    bell(c, o, { at: at + 0.3, note: 96, decay: 1.2, gain: 0.04, echo: 0.4 });
  },
  levelUp(c, o, { at }) {
    arpeggio(c, o, { at, root: 67, steps: [0, 5, 9, 12, 17, 21, 24], gap: 0.06, type: "triangle", decay: 0.35, gain: 0.08, wet: 0.5 });
    drum(c, o, { at: at + 0.45, freq: 90, to: 40, gain: 0.3, decay: 0.6, wet: 0.3 });
    [67, 71, 74, 79].forEach((n) => brass(c, o, { at: at + 0.48, note: n, gain: 0.07, sustain: 0.5, decay: 1.2 }));
    [91, 95, 98].forEach((n, i) => bell(c, o, { at: at + 0.55 + i * 0.07, note: n, gain: 0.04, decay: 1.4, echo: 0.3 }));
  },
  shards(c, o, { at, count = 5 }) {
    for (let i = 0; i < Math.min(count, 10); i++) bell(c, o, { at: at + i * rnd(0.035, 0.06), freq: rnd(2600, 4200), ratio: 3.1, index: 1.4, decay: 0.25, gain: 0.035, wet: 0.3, pan: rnd(-0.4, 0.4) });
  },
  packOpen(c, o, { at }) {
    noise(c, o, { at, attack: 0.02, decay: 0.28, gain: 0.2, drive: 2, pan: -0.4, panTo: 0.4, filter: { type: "bandpass", freq: 2500, to: 5000, q: 1.2 } });
    noise(c, o, { at: at + 0.25, attack: 0.15, decay: 0.3, gain: 0.1, wet: 0.5, filter: { type: "highpass", freq: 4000 } });
  },
  reveal: (c, o, { at, rarity = "Common" }) => (REVEAL[rarity] ?? REVEAL.Common)(c, o, at),
};

export const SFX_NAMES = Object.keys(RECIPES);

/** Plays a sound effect (and its vibration, see haptics.js). `delay` (seconds) schedules it slightly later. */
export function sfx(name, { delay = 0, ...options } = {}) {
  haptic(name, { delay, ...options }); // felt even with the sound muted
  const recipe = RECIPES[name];
  if (!recipe || !sfxAudible()) return;
  const c = getCore();
  try {
    recipe(c, c.sfx, { at: delay, ...options });
  } catch (e) {
    // A sound effect is never worth breaking the game over (but say so while developing).
    if (process.env.NODE_ENV === "development") console.warn(`sfx("${name}") failed:`, e);
  }
}

// Shared with the voices (creature noises, stings) and the music.
export { bell, brass, choir, drum, crackle };
