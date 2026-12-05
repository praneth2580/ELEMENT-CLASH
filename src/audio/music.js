// Generative music: a small band that plays live, never looping exactly.
// Each piece is a key, a chord progression and a tempo; on top of it:
//
//   pad    — the chords, held under everything (a choir for the Sovereign)
//   bass   — the chord root in a rhythm per piece
//   drums  — kick, snare and hats in battle, timpani for the boss
//   arp    — the chord broken into a ripple (calm screens, water)
//   lead   — a melody that wanders the scale, leaning on chord tones
//
// Each place in the game has a piece; a battle takes its colour from the
// opponent's element, and Nyx and the Sovereign have themes of their own.
// setMusicIntensity(0–1) lets the duel push the band harder as it gets close:
// more hats, more melody, a brighter filter, drum fills. Switching pieces crossfades.

import { hz, musicAudible, noise, onReady, tone } from "./engine";
import { bell, choir } from "./sfx";

const SCALES = {
  dorian: [0, 2, 3, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  locrian: [0, 1, 3, 5, 6, 8, 10],
};

// 8 steps (eighth notes) per bar. Patterns are the steps that play.
// progression: scale degrees (0 = the tonic) of each chord; bars: bars per chord.
const PIECES = {
  menu: {
    root: 50, scale: SCALES.dorian, bpm: 84, progression: [0, 6, 3, 0], bars: 2,
    pad: { wave: "triangle", gain: 0.032, cutoff: 1100 },
    bass: { steps: [0, 5], gain: 0.07 },
    arp: { gain: 0.022, every: 1 },
    lead: { voice: "bell", density: 0.28, gain: 0.03 },
  },
  story: {
    root: 45, scale: SCALES.aeolian, bpm: 70, progression: [0, 5, 2, 6], bars: 2,
    pad: { wave: "triangle", gain: 0.036, cutoff: 900 },
    bass: { steps: [0], gain: 0.07 },
    arp: { gain: 0.026, every: 1, voice: "harp" },
    lead: { voice: "flute", density: 0.3, gain: 0.035 },
  },
  rift: {
    root: 44, scale: SCALES.locrian, bpm: 64, progression: [0, 1, 0, 4], bars: 2,
    pad: { wave: "sine", gain: 0.04, cutoff: 700, cluster: true },
    bass: { steps: [0], gain: 0.08 },
    lead: { voice: "bell", density: 0.22, gain: 0.03, echo: 0.5 },
    drums: { kick: [0], snare: [], hat: [], gain: 0.6 },
  },
  battle: {
    root: 48, scale: SCALES.aeolian, bpm: 112, progression: [0, 5, 6, 4], bars: 1,
    pad: { wave: "sawtooth", gain: 0.024, cutoff: 650 },
    bass: { steps: [0, 3, 4, 6], gain: 0.085 },
    drums: { kick: [0, 3, 4], snare: [2, 6], hat: [1, 3, 5, 7], gain: 1 },
    lead: { voice: "pluck", density: 0.38, gain: 0.04 },
  },
  nyx: {
    root: 47, scale: SCALES.locrian, bpm: 96, progression: [0, 1, 5, 4], bars: 2,
    pad: { wave: "sine", gain: 0.04, cutoff: 900, cluster: true },
    bass: { steps: [0, 6], gain: 0.08 },
    drums: { kick: [0], snare: [4], hat: [0, 1, 2, 3, 4, 5, 6, 7], tick: true, gain: 0.8 },
    lead: { voice: "bell", density: 0.45, gain: 0.035, echo: 0.45 },
  },
  sovereign: {
    root: 48, scale: SCALES.harmonic, bpm: 80, progression: [0, 5, 3, 4], bars: 2,
    pad: { choir: true, gain: 0.026, cutoff: 1400 },
    bass: { steps: [0, 4], gain: 0.09 },
    drums: { timpani: [0, 6], snare: [4], hat: [], gain: 1 },
    brass: true,
    lead: { voice: "brass", density: 0.25, gain: 0.035 },
  },
};

// A battle against one element bends the battle piece.
const BATTLE_COLOURS = {
  Fire: { root: 50, scale: SCALES.phrygian, bpm: 120, drums: { kick: [0, 2, 3, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7], gain: 1 } },
  Water: { root: 52, scale: SCALES.lydian, bpm: 104, pad: { wave: "triangle", gain: 0.03, cutoff: 900 }, arp: { gain: 0.024, every: 1, voice: "harp" }, drums: { kick: [0, 5], snare: [4], hat: [2, 6], gain: 0.7 } },
  Earth: { root: 45, scale: SCALES.aeolian, bpm: 100, drums: { kick: [0, 1, 4], snare: [4], hat: [2, 6], toms: true, gain: 1.1 } },
  Air: { root: 55, scale: SCALES.mixolydian, bpm: 124, pad: { wave: "triangle", gain: 0.026, cutoff: 1000 }, drums: { kick: [0, 4], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7], gain: 0.8 }, lead: { voice: "flute", density: 0.42, gain: 0.04 } },
};

/** The boss themes, by opponent id. */
const BOSS_PIECES = { nyx: "nyx", sovereign: "sovereign" };

export const MUSIC_MOODS = Object.keys(PIECES).filter((k) => !Object.values(BOSS_PIECES).includes(k));

let wanted = null; // { mood, element, boss }
let playing = null; // { key, stop }
let waiting = false;
let intensity = 0;

const keyOf = (w) => (w ? `${w.mood}:${w.element ?? ""}:${w.boss ?? ""}` : null);

/**
 * Sets the music for the current screen: a mood ("menu", "story", "rift",
 * "battle"), the opponent's element for a battle, and an opponent id that may
 * have a theme of its own. `null` fades the music out.
 */
export function setMusic(mood, element = null, boss = null) {
  wanted = PIECES[mood] ? { mood, element, boss: BOSS_PIECES[boss] ?? null } : null;
  if (mood !== "battle") intensity = 0;
  refreshMusic();
}

/** How hard the band plays, 0 (calm) to 1 (everything on the line). */
export function setMusicIntensity(level) {
  intensity = Math.max(0, Math.min(1, level));
}

/** Starts, switches or stops the music to match what's wanted and the volume settings. */
export function refreshMusic() {
  const key = wanted && musicAudible() ? keyOf(wanted) : null;
  if (playing?.key === key) return;
  playing?.stop();
  playing = null;
  if (!key) return;
  if (waiting) return;
  // The audio graph only exists after the first tap; start then.
  waiting = true;
  onReady((core) => {
    waiting = false;
    const nowKey = wanted && musicAudible() ? keyOf(wanted) : null;
    if (!nowKey || playing?.key === nowKey) return;
    playing?.stop();
    playing = { key: nowKey, stop: startPiece(core, pieceFor(wanted)) };
  });
}

function pieceFor(w) {
  if (w.boss) return PIECES[w.boss];
  if (w.mood === "battle" && BATTLE_COLOURS[w.element]) {
    const colour = BATTLE_COLOURS[w.element];
    return { ...PIECES.battle, ...colour };
  }
  return PIECES[w.mood];
}

// ---- the band --------------------------------------------------------------------------

function kick(c, o, at, gain) {
  tone(c, o, { at, freq: 120, to: 42, decay: 0.28, gain: 0.32 * gain });
  noise(c, o, { at, decay: 0.012, gain: 0.05 * gain, filter: { type: "highpass", freq: 3000 } });
}
function snare(c, o, at, gain) {
  noise(c, o, { at, decay: 0.16, gain: 0.12 * gain, wet: 0.2, filter: { type: "bandpass", freq: 1900, q: 0.8 } });
  tone(c, o, { at, type: "triangle", freq: 210, to: 160, decay: 0.08, gain: 0.08 * gain });
}
function hat(c, o, at, gain, open = false) {
  noise(c, o, { at, decay: open ? 0.14 : 0.035, gain: 0.04 * gain, filter: { type: "highpass", freq: 7500 } });
}
function tick(c, o, at, gain) {
  noise(c, o, { at, decay: 0.01, gain: 0.05 * gain, filter: { type: "bandpass", freq: 4200, q: 9 } });
}
function tom(c, o, at, gain, freq) {
  tone(c, o, { at, freq, to: freq * 0.6, decay: 0.25, gain: 0.18 * gain, wet: 0.2 });
}
function timpani(c, o, at, gain, freq) {
  tone(c, o, { at, freq, to: freq * 0.92, decay: 1.1, gain: 0.28 * gain, wet: 0.5 });
  noise(c, o, { at, decay: 0.08, gain: 0.06 * gain, filter: { type: "lowpass", freq: 500 } });
}

function leadNote(c, o, voice, at, note, gain, step, echo = 0) {
  const freq = hz(note);
  switch (voice) {
    case "bell":
      bell(c, o, { at, freq, decay: step * 5, gain: gain * 0.9, wet: 0.5, echo, ratio: 3.5, index: 1.6 });
      break;
    case "flute":
      tone(c, o, { at, type: "sine", freq, attack: 0.08, sustain: step * 1.2, decay: step * 1.6, gain, wet: 0.5, echo, vibrato: { rate: 5, depth: 14 } });
      noise(c, o, { at, attack: 0.05, decay: 0.12, gain: gain * 0.15, filter: { type: "bandpass", freq: freq * 2, q: 4 } });
      break;
    case "brass":
      [-5, 5].forEach((d) => tone(c, o, { at, type: "sawtooth", freq, detune: d, attack: 0.05, sustain: step, decay: step * 1.5, gain: gain / 2, wet: 0.4, filter: { type: "lowpass", freq: 700, to: 2000, q: 1 } }));
      break;
    case "harp":
      tone(c, o, { at, type: "triangle", freq, decay: step * 3, gain, wet: 0.5, echo });
      tone(c, o, { at, type: "sine", freq: freq * 2, decay: step * 1.5, gain: gain * 0.3, wet: 0.5 });
      break;
    case "pluck":
    default:
      tone(c, o, { at, type: "triangle", freq, decay: step * 2.2, gain, wet: 0.4, echo });
      tone(c, o, { at, type: "square", freq, decay: step * 0.6, gain: gain * 0.25, filter: { type: "lowpass", freq: 2200, to: 600 } });
  }
}

function startPiece(core, piece) {
  const { ctx } = core;
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 2.5);
  bus.connect(core.music);
  const send = ctx.createGain();
  send.gain.value = 0.45;
  bus.connect(send).connect(core.reverb);
  // The piece's own reverb and echo sends, so they fade out with it.
  const rev = ctx.createGain();
  rev.connect(core.reverb);
  const ech = ctx.createGain();
  ech.connect(core.echo);
  const c = { ...core, reverb: rev, echo: ech };

  const step = 60 / piece.bpm / 2; // an eighth note, in seconds
  const scale = piece.scale;
  const deg = (d) => piece.root + scale[((d % scale.length) + scale.length) % scale.length] + 12 * Math.floor(d / scale.length);
  const chordAt = (bar) => piece.progression[Math.floor(bar / piece.bars) % piece.progression.length];
  const chordTones = (d) => [deg(d), deg(d + 2), deg(d + 4)];

  let next = ctx.currentTime + 0.6;
  let s = 0; // step counter
  let melody = scale.length + 2; // a degree in the middle octave
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.4) {
      const at = Math.max(0, next - ctx.currentTime);
      const inBar = s % 8;
      const bar = Math.floor(s / 8);
      const chord = chordAt(bar);
      const tones = chordTones(chord);
      const heat = intensity;

      // the pad: a new chord when the chord changes
      if (inBar === 0 && bar % piece.bars === 0) {
        const length = step * 8 * piece.bars;
        const p = piece.pad;
        if (p.choir) tones.forEach((n) => choir(c, bus, { at, note: n, gain: p.gain, attack: 0.5, sustain: length - 0.6, decay: 1 }));
        else {
          const notes = p.cluster ? [tones[0], tones[0] + 1, tones[2]] : tones;
          notes.forEach((n) =>
            [-8, 8].forEach((cents) =>
              tone(c, bus, { at, type: p.wave, freq: hz(n), detune: cents, attack: length * 0.3, sustain: length * 0.5, decay: length * 0.45, gain: p.gain, filter: { type: "lowpass", freq: p.cutoff * (1 + heat * 0.8), q: 0.7 } })
            )
          );
        }
        if (piece.brass) tones.forEach((n) => leadNote(c, bus, "brass", at, n, 0.03, step));
      }

      // the bass
      if (piece.bass.steps.includes(inBar)) {
        const root = tones[0] - 24;
        const n = inBar === 6 && piece.bass.steps.length > 2 ? root + 7 : root;
        tone(c, bus, { at, type: "sawtooth", freq: hz(n), decay: step * 1.6, gain: piece.bass.gain * 0.5, filter: { type: "lowpass", freq: 260 + heat * 200, to: 120 } });
        tone(c, bus, { at, type: "sine", freq: hz(n), decay: step * 1.8, gain: piece.bass.gain });
      }

      // the drums
      const d = piece.drums;
      if (d) {
        const g = d.gain;
        if (d.kick?.includes(inBar) || (heat > 0.7 && inBar === 7 && bar % 2 === 1)) kick(c, bus, at, g);
        if (d.snare?.includes(inBar)) snare(c, bus, at, g * (0.8 + heat * 0.3));
        const hats = heat > 0.45 ? [0, 1, 2, 3, 4, 5, 6, 7] : d.hat ?? [];
        if (hats.includes(inBar)) (d.tick ? tick : hat)(c, bus, at, g * (inBar % 2 ? 0.7 : 1), !d.tick && inBar === 7 && heat > 0.6);
        if (d.timpani?.includes(inBar)) timpani(c, bus, at, g, hz(tones[0] - 24));
        // a fill into every fourth bar when it's heating up (or always, with toms)
        if (bar % 4 === 3 && inBar >= 5 && (d.toms || heat > 0.55)) tom(c, bus, at, g, [180, 140, 105][inBar - 5]);
      }

      // the arp
      if (piece.arp && inBar % piece.arp.every === 0) {
        const order = [0, 1, 2, 1, 2, 0, 1, 2];
        leadNote(c, bus, piece.arp.voice ?? "pluck", at, tones[order[inBar]] + 12, piece.arp.gain, step);
      }

      // the lead: a walk over the scale; strong beats lean to chord tones
      const lead = piece.lead;
      if (lead && Math.random() < lead.density * (0.7 + heat * 0.6) && (inBar % 2 === 0 || Math.random() < 0.35 + heat * 0.3)) {
        melody = Math.max(scale.length, Math.min(scale.length * 3 - 1, melody + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
        let note = deg(melody);
        if (inBar % 4 === 0) {
          const nearest = [...tones, ...tones.map((t) => t + 12), ...tones.map((t) => t + 24)].reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a));
          note = nearest;
        }
        leadNote(c, bus, lead.voice, at, note, lead.gain, step, lead.echo ?? 0);
      }

      next += step;
      s += 1;
    }
  }, 100);

  return function stop() {
    clearInterval(timer);
    const t = ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    [bus.gain, rev.gain, ech.gain].forEach((g) => g.setTargetAtTime(0.0001, t, 0.5));
    setTimeout(() => [bus, rev, ech].forEach((n) => n.disconnect()), 4000);
  };
}
