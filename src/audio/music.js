// Generative ambient music: a slow, detuned pad under a sparse melody that
// wanders a scale, so it never loops. Each place in the game has a mood; a
// battle takes its key and colour from the opponent's element. Switching
// moods crossfades.

import { hz, musicAudible, onReady, tone } from "./engine";

const MODES = {
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minorPentatonic: [0, 3, 5, 7, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  eerie: [0, 1, 5, 6, 10],
};

// root: MIDI note of the pad; step: seconds per melody slot; density: chance a slot plays.
const MOODS = {
  menu: { root: 50, scale: MODES.dorian, pad: [0, 7, 14], padWave: "triangle", lead: "sine", step: 1.5, density: 0.5, cutoff: 900 },
  story: { root: 45, scale: MODES.minorPentatonic, pad: [0, 7, 12, 15], padWave: "triangle", lead: "triangle", step: 1.9, density: 0.45, cutoff: 750 },
  rift: { root: 44, scale: MODES.eerie, pad: [0, 6, 13], padWave: "sine", lead: "sine", step: 2.1, density: 0.4, cutoff: 600 },
  battle: { root: 48, scale: MODES.aeolian, pad: [0, 7, 12], padWave: "sawtooth", lead: "triangle", step: 0.85, density: 0.42, cutoff: 520, pulse: true },
};

const BATTLE_COLOURS = {
  Fire: { root: 50, scale: MODES.phrygian },
  Water: { root: 52, scale: MODES.lydian, padWave: "triangle", cutoff: 800 },
  Earth: { root: 45, scale: MODES.aeolian },
  Air: { root: 55, scale: MODES.mixolydian, padWave: "triangle", cutoff: 900 },
};

export const MUSIC_MOODS = Object.keys(MOODS);

let wanted = null; // { mood, element }
let playing = null; // { key, stop }
let waiting = false;

/** Sets the music for the current screen. `null` fades it out. */
export function setMusic(mood, element = null) {
  wanted = MOODS[mood] ? { mood, element } : null;
  refreshMusic();
}

/** Starts, switches or stops the music to match what's wanted and the volume settings. */
export function refreshMusic() {
  const key = wanted && musicAudible() ? `${wanted.mood}:${wanted.element ?? ""}` : null;
  if (playing?.key === key) return;
  playing?.stop();
  playing = null;
  if (!key) return;
  if (waiting) return;
  // The audio graph only exists after the first tap; start then.
  waiting = true;
  onReady((core) => {
    waiting = false;
    const nowKey = wanted && musicAudible() ? `${wanted.mood}:${wanted.element ?? ""}` : null;
    if (!nowKey || playing?.key === nowKey) return;
    playing?.stop();
    const mood = { ...MOODS[wanted.mood], ...(wanted.mood === "battle" ? BATTLE_COLOURS[wanted.element] : null) };
    playing = { key: nowKey, stop: startPiece(core, mood) };
  });
}

function startPiece(core, mood) {
  const { ctx } = core;
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 3);
  bus.connect(core.music);
  const send = ctx.createGain();
  send.gain.value = 0.6;
  bus.connect(send).connect(core.reverb);

  // The pad: two slightly detuned oscillators per note through a slowly breathing low-pass.
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = mood.cutoff;
  filter.Q.value = 0.8;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.06;
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = mood.cutoff * 0.35;
  lfo.connect(lfoDepth).connect(filter.frequency);
  const padGain = ctx.createGain();
  padGain.gain.value = 0.045;
  filter.connect(padGain).connect(bus);
  const oscillators = [lfo];
  mood.pad.forEach((interval) =>
    [-7, 7].forEach((cents) => {
      const osc = ctx.createOscillator();
      osc.type = mood.padWave;
      osc.frequency.value = hz(mood.root + interval);
      osc.detune.value = cents;
      osc.connect(filter);
      oscillators.push(osc);
    })
  );
  oscillators.forEach((o) => o.start());

  // The melody: a random walk over two octaves of the scale, scheduled a little ahead.
  const degrees = mood.scale.length * 2;
  let degree = Math.floor(degrees / 2);
  let next = ctx.currentTime + 1.5;
  let slot = 0;
  const noteOf = (d) => mood.root + 12 + mood.scale[d % mood.scale.length] + 12 * Math.floor(d / mood.scale.length);
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.5) {
      const at = Math.max(0, next - ctx.currentTime);
      if (Math.random() < mood.density) {
        degree = Math.max(0, Math.min(degrees - 1, degree + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
        tone(core, bus, { at, type: mood.lead, freq: hz(noteOf(degree)), attack: 0.02, decay: mood.step * 2.2, gain: 0.05, wet: 0.5 });
        // Now and then a softer fifth above.
        if (Math.random() < 0.2) tone(core, bus, { at: at + mood.step / 2, type: "sine", freq: hz(noteOf(degree) + 7), attack: 0.02, decay: mood.step * 2, gain: 0.025, wet: 0.7 });
      }
      if (mood.pulse && slot % 2 === 0) {
        tone(core, bus, { at, freq: hz(mood.root - 12), to: hz(mood.root - 14), decay: 0.32, gain: slot % 8 === 0 ? 0.11 : 0.06 });
      }
      next += mood.step;
      slot += 1;
    }
  }, 120);

  return function stop() {
    clearInterval(timer);
    const t = ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setTargetAtTime(0.0001, t, 0.5);
    setTimeout(() => {
      oscillators.forEach((o) => {
        try {
          o.stop();
        } catch {
          /* already stopped */
        }
      });
      bus.disconnect();
    }, 3000);
  };
}
