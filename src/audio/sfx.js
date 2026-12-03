// Sound effects, each a small recipe of synthesised voices (see engine.js).
// Play one with sfx(name, options); unknown names and muted sound are ignored.

import { getCore, hz, noise, sfxAudible, tone } from "./engine";

// Notes as MIDI numbers.
const C5 = 72;
const MAJOR = [0, 4, 7, 12, 16, 19, 24];
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

const arpeggio = (c, out, { root, steps, gap, ...voice }) =>
  steps.forEach((s, i) => tone(c, out, { ...voice, freq: hz(root + s), at: (voice.at ?? 0) + i * gap }));

/** Card plays, by element. `side` pans the foe's plays slightly to the left. */
const PLAY = {
  Fire(c, o, at, pan) {
    noise(c, o, { at, attack: 0.03, decay: 0.38, gain: 0.6, wet: 0.2, pan, filter: { type: "lowpass", freq: 400, to: 3200, q: 0.7 } });
    tone(c, o, { at, type: "sawtooth", freq: 120, to: 55, decay: 0.32, gain: 0.14, pan, filter: { type: "lowpass", freq: 700 } });
  },
  Water(c, o, at, pan) {
    [0, 1, 2].forEach((i) => tone(c, o, { at: at + i * 0.055, freq: 330 + i * 140, to: (330 + i * 140) * 1.9, decay: 0.09, gain: 0.16, wet: 0.35, pan }));
    noise(c, o, { at, attack: 0.05, decay: 0.3, gain: 0.07, wet: 0.3, pan, filter: { type: "lowpass", freq: 900 } });
  },
  Earth(c, o, at, pan) {
    tone(c, o, { at, freq: 95, to: 38, decay: 0.38, gain: 0.32, pan });
    noise(c, o, { at, decay: 0.22, gain: 0.2, pan, filter: { type: "lowpass", freq: 260 } });
    noise(c, o, { at: at + 0.04, decay: 0.12, gain: 0.08, pan, filter: { type: "bandpass", freq: 1400, q: 3 } });
  },
  Air(c, o, at, pan) {
    noise(c, o, { at, attack: 0.09, decay: 0.42, gain: 0.7, wet: 0.45, pan, filter: { type: "bandpass", freq: 500, to: 2600, q: 2.5 } });
    tone(c, o, { at: at + 0.05, freq: hz(88), to: hz(95), decay: 0.25, gain: 0.03, wet: 0.6, pan });
  },
  Neutral(c, o, at, pan) {
    tone(c, o, { at, type: "triangle", freq: 440, to: 520, decay: 0.16, gain: 0.12, pan });
    noise(c, o, { at, decay: 0.08, gain: 0.08, pan, filter: { type: "highpass", freq: 2500 } });
  },
};

const RECIPES = {
  // ---- interface
  click: (c, o, { at }) => tone(c, o, { at, type: "triangle", freq: 880, to: 660, decay: 0.05, gain: 0.16 }),
  tick: (c, o, { at }) => tone(c, o, { at, type: "triangle", freq: 1046, decay: 0.07, gain: 0.05, wet: 0.2 }),
  choice: (c, o, { at }) => arpeggio(c, o, { at, root: C5, steps: [0, 7, 12], gap: 0.07, type: "triangle", decay: 0.3, gain: 0.08, wet: 0.4 }),
  deny: (c, o, { at }) => tone(c, o, { at, type: "square", freq: 150, decay: 0.12, gain: 0.05, filter: { type: "lowpass", freq: 900 } }),

  // ---- battle
  play: (c, o, { at, element, foe }) => (PLAY[element] ?? PLAY.Neutral)(c, o, at, foe ? -0.35 : 0.2),
  hit(c, o, { at, amount = 8 }) {
    const heavy = Math.min(1, amount / 20);
    noise(c, o, { at, decay: 0.14 + heavy * 0.1, gain: 0.2 + heavy * 0.12, filter: { type: "lowpass", freq: 1500, to: 180 } });
    tone(c, o, { at, freq: 150, to: 55, decay: 0.18 + heavy * 0.12, gain: 0.2 + heavy * 0.12 });
  },
  shield(c, o, { at }) {
    tone(c, o, { at, type: "triangle", freq: 1320, decay: 0.45, gain: 0.1, wet: 0.5 });
    tone(c, o, { at, freq: 1980, decay: 0.3, gain: 0.05, wet: 0.5 });
    tone(c, o, { at, freq: 660, decay: 0.25, gain: 0.07 });
  },
  shieldBreak: (c, o, { at }) => noise(c, o, { at, decay: 0.25, gain: 0.12, filter: { type: "highpass", freq: 3000, to: 1200 } }),
  heal: (c, o, { at }) => arpeggio(c, o, { at, root: C5, steps: [0, 4, 7, 12], gap: 0.06, decay: 0.4, gain: 0.08, wet: 0.55 }),
  // tier: 1 base combo, 2 a leaning form, 3 a fusion — each a little grander.
  combo(c, o, { at, tier = 1 }) {
    const steps = Array.from({ length: 4 + tier * 2 }, (_, i) => PENTATONIC[(i * 3 + 2) % PENTATONIC.length] + 12);
    arpeggio(c, o, { at, root: C5, steps, gap: 0.045, type: "triangle", decay: 0.28, gain: 0.07, wet: 0.65 });
    tone(c, o, { at, freq: 220, to: 440, attack: 0.05, decay: 0.45, gain: 0.08, wet: 0.4 });
    if (tier >= 2) [0, 7, 12].forEach((s) => tone(c, o, { at: at + 0.3, freq: hz(C5 + s), attack: 0.02, decay: 0.8, gain: 0.04, wet: 0.6 }));
    if (tier >= 3) {
      tone(c, o, { at, freq: 90, to: 40, decay: 0.7, gain: 0.3 });
      noise(c, o, { at, attack: 0.05, decay: 0.9, gain: 0.12, wet: 0.6, filter: { type: "bandpass", freq: 300, to: 3000, q: 1 } });
    }
  },
  turn: (c, o, { at }) => arpeggio(c, o, { at, root: 79, steps: [0, 7], gap: 0.11, decay: 0.6, gain: 0.08, wet: 0.5 }),
  foeTurn: (c, o, { at }) => tone(c, o, { at, freq: hz(62), decay: 0.4, gain: 0.06, wet: 0.4 }),
  victory(c, o, { at }) {
    arpeggio(c, o, { at, root: C5, steps: [0, 4, 7, 12], gap: 0.12, type: "triangle", decay: 0.45, gain: 0.13, wet: 0.4 });
    [0, 4, 7, 12].forEach((s) => tone(c, o, { at: at + 0.52, type: "triangle", freq: hz(C5 + s), attack: 0.03, decay: 1.4, gain: 0.07, wet: 0.5 }));
  },
  defeat(c, o, { at }) {
    [67, 65, 63, 60].forEach((n, i) => tone(c, o, { at: at + i * 0.2, freq: hz(n), decay: 0.55, gain: 0.11, wet: 0.45 }));
    tone(c, o, { at, type: "sawtooth", freq: hz(36), attack: 0.2, decay: 1.6, gain: 0.05, filter: { type: "lowpass", freq: 300 } });
  },
  draw: (c, o, { at }) => [67, 67].forEach((n, i) => tone(c, o, { at: at + i * 0.25, freq: hz(n), decay: 0.5, gain: 0.09, wet: 0.4 })),

  // ---- rewards
  chest(c, o, { at }) {
    noise(c, o, { at, attack: 0.1, decay: 0.7, gain: 0.08, wet: 0.6, filter: { type: "highpass", freq: 5000 } });
    arpeggio(c, o, { at, root: C5, steps: MAJOR, gap: 0.05, type: "triangle", decay: 0.35, gain: 0.08, wet: 0.5 });
    [0, 4, 7].forEach((s) => tone(c, o, { at: at + 0.38, freq: hz(C5 + 12 + s), decay: 1.1, gain: 0.05, wet: 0.6 }));
  },
  boon(c, o, { at }) {
    tone(c, o, { at, freq: 660, to: 1320, attack: 0.04, decay: 0.45, gain: 0.1, wet: 0.6 });
    arpeggio(c, o, { at: at + 0.12, root: 84, steps: [0, 4, 7], gap: 0.06, type: "triangle", decay: 0.3, gain: 0.05, wet: 0.6 });
  },
  levelUp(c, o, { at }) {
    arpeggio(c, o, { at, root: 67, steps: [0, 5, 9, 12, 17, 21, 24], gap: 0.06, type: "triangle", decay: 0.35, gain: 0.08, wet: 0.5 });
    [0, 4, 7, 12].forEach((s) => tone(c, o, { at: at + 0.5, freq: hz(79 + s), attack: 0.02, decay: 1.3, gain: 0.05, wet: 0.6 }));
  },
};

export const SFX_NAMES = Object.keys(RECIPES);

/** Plays a sound effect. `delay` (seconds) schedules it slightly later. */
export function sfx(name, { delay = 0, ...options } = {}) {
  const recipe = RECIPES[name];
  if (!recipe || !sfxAudible()) return;
  const c = getCore();
  try {
    recipe(c, c.sfx, { at: delay, ...options });
  } catch {
    // A sound effect is never worth breaking the game over.
  }
}
