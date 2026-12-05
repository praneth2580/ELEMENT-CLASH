// The synthesised side of the voices, all on the voice bus (engine.js):
//
//   babble()   a "character voice": one sung blip per syllable of the line,
//              through two vowel formants picked from the syllable's vowel,
//              with a consonant tick in front, a melody that falls across the
//              phrase (and rises on a question), and the character's effects
//              on the whole line — growl, ring modulation, sub-octave,
//              whisper, echo and reverb.
//   creature() what a beast "says" (*growls*, *hisses*): a growl, roar, howl,
//              hiss, snort or moan, picked from the words and the species.
//   aura()     a bed of effects under a spoken line, since the browser's own
//              speech can't be processed: Nyx's void, the Sovereign's rumble…

import { driveCurve, getCore, hz, noise, tone } from "../engine";
import { bell, choir, crackle } from "../sfx";

// First two formants (Hz) of each vowel, for an average adult voice.
const VOWELS = {
  a: [800, 1200],
  e: [500, 1900],
  i: [320, 2300],
  o: [500, 850],
  u: [350, 750],
  y: [320, 2300],
};
const HISS = /[szfxch]/i;
const STOP = /[tkpbdgqj]/i;

/** Splits a line into syllables: { vowel, onset, pause } — pause after punctuation. */
export function syllables(text, cap = 28) {
  const out = [];
  const tokens = String(text).replace(/\*[^*]*\*/g, " ").match(/[A-Za-z']+|[.,!?;:…—–-]+/g) ?? [];
  for (const t of tokens) {
    if (/^[.,!?;:…—–-]+$/.test(t)) {
      if (out.length) out[out.length - 1].pause = /[.!?…]/.test(t) ? 0.24 : 0.12;
      continue;
    }
    const parts = t.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]*$)?/gi) ?? [t];
    for (const p of parts) {
      const vowel = (p.match(/[aeiouy]/i)?.[0] ?? "a").toLowerCase();
      const onset = p.match(/^[^aeiouy]+/i)?.[0] ?? "";
      out.push({ vowel, onset, pause: 0 });
    }
  }
  if (out.length <= cap) return out;
  // Long lines: keep the start and the end (the end carries the question or the punch).
  return [...out.slice(0, cap - 6), ...out.slice(-6)];
}

/** The effect chain a whole line goes through. Returns { input, stop }. */
function lineChain(c, profile, at) {
  const { ctx } = c;
  const b = profile.babble;
  const input = ctx.createGain();
  let node = input;
  const nodes = [];
  if (b.growl) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = driveCurve(b.growl);
    shaper.oversample = "2x";
    node.connect(shaper);
    node = shaper;
  }
  const out = ctx.createGain();
  // distortion makes a voice louder; bring growlers back in line with everyone else
  out.gain.value = b.growl ? 0.7 / (1 + b.growl * 0.25) : 1;
  if (b.ring) {
    // Half dry, half ring-modulated: metallic, otherworldly.
    const dry = ctx.createGain();
    dry.gain.value = 0.55;
    const ring = ctx.createGain();
    ring.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = b.ring;
    const depth = ctx.createGain();
    depth.gain.value = 0.9;
    lfo.connect(depth).connect(ring.gain);
    node.connect(dry).connect(out);
    node.connect(ring).connect(out);
    lfo.start(ctx.currentTime + at);
    nodes.push(lfo);
  } else node.connect(out);
  // Warmth: take the fizz off the top.
  const tame = ctx.createBiquadFilter();
  tame.type = "lowpass";
  tame.frequency.value = b.whisper ? 7000 : 5200;
  out.connect(tame).connect(c.voice);
  if (profile.fx?.reverb) {
    const send = ctx.createGain();
    send.gain.value = profile.fx.reverb;
    tame.connect(send).connect(c.reverb);
  }
  if (profile.fx?.echo) {
    const send = ctx.createGain();
    send.gain.value = profile.fx.echo;
    tame.connect(send).connect(c.echo);
  }
  return {
    input,
    stop(when) {
      nodes.forEach((n) => {
        try {
          n.stop(when);
        } catch {
          /* already stopped */
        }
      });
    },
    fade(seconds = 0.08) {
      input.gain.setTargetAtTime(0.0001, ctx.currentTime, seconds);
    },
  };
}

/** One syllable: a consonant tick, then the vowel blip through its formants. */
function syllable(c, chain, profile, s, { at, dur, freq, gain }) {
  const { ctx } = c;
  const b = profile.babble;
  const start = ctx.currentTime + at;
  if (s.onset) {
    const hiss = HISS.test(s.onset);
    const stop = STOP.test(s.onset);
    if (hiss || stop)
      noise(c, chain.input, {
        at,
        decay: hiss ? 0.05 : 0.018,
        gain: gain * (hiss ? 0.25 : 0.4),
        filter: hiss ? { type: "highpass", freq: 4200 } : { type: "bandpass", freq: 2200, q: 1.5 },
      });
  }
  const vStart = start + (s.onset ? 0.02 : 0);
  const end = vStart + dur;
  const [f1, f2] = VOWELS[s.vowel] ?? VOWELS.a;
  const scale = b.formant ?? 1;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, vStart);
  env.gain.exponentialRampToValueAtTime(gain, vStart + 0.018);
  env.gain.setValueAtTime(gain, Math.max(vStart + 0.02, end - 0.05));
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  env.connect(chain.input);

  let source;
  if (b.whisper) {
    source = ctx.createBufferSource();
    source.buffer = c.noise;
    source.loop = true;
  } else {
    source = ctx.createOscillator();
    source.type = b.wave ?? "sawtooth";
    source.frequency.setValueAtTime(freq, vStart);
    source.frequency.exponentialRampToValueAtTime(freq * 0.96, end);
    if (b.vibrato) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = b.vibrato.rate;
      const depth = ctx.createGain();
      depth.gain.value = b.vibrato.depth;
      lfo.connect(depth).connect(source.detune);
      lfo.start(vStart);
      lfo.stop(end + 0.02);
    }
  }
  [
    [f1 * scale, 7, 1],
    [f2 * scale, 9, 0.55],
  ].forEach(([f, q, g]) => {
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = f;
    bp.Q.value = q;
    const lvl = ctx.createGain();
    lvl.gain.value = g * (b.whisper ? 2.2 : 1.6);
    source.connect(bp).connect(lvl).connect(env);
  });
  // a little of the raw source keeps it from sounding hollow
  const body = ctx.createGain();
  body.gain.value = b.whisper ? 0 : 0.08;
  source.connect(body).connect(env);
  source.start(vStart, b.whisper ? Math.random() * 0.8 : undefined);
  source.stop(end + 0.02);

  if (b.sub && !b.whisper) {
    tone(c, chain.input, { at: vStart - ctx.currentTime, freq: freq / 2, attack: 0.02, sustain: Math.max(0, dur - 0.08), decay: 0.06, gain: gain * 0.5 });
  }
  if (b.breath && !b.whisper) {
    noise(c, chain.input, { at: vStart - ctx.currentTime, attack: 0.02, sustain: Math.max(0, dur - 0.07), decay: 0.05, gain: gain * b.breath * 0.18, filter: { type: "bandpass", freq: f2 * scale, q: 2 } });
  }
}

// How loud each source comes out of the formants, relative to a sawtooth.
const WAVE_LEVEL = { sawtooth: 1, square: 1, triangle: 2.2, sine: 2.6 };

/**
 * Evens out loudness between voices: smooth waves come out quiet, while
 * distortion and a sub-octave make a voice much louder. (Measured in Chrome,
 * so the narrator and Brakk land at about the same level.) `level` fine-tunes.
 */
export function loudness(b) {
  const source = b.whisper ? 0.8 : WAVE_LEVEL[b.wave ?? "sawtooth"] ?? 1;
  return (b.level ?? 1) * 1.2 * source * (b.sub ? 0.53 : 1) / (1 + 0.16 * (b.growl ?? 0));
}

/**
 * Says a line as a character voice. Returns { cancel, ms } (ms: how long it
 * lasts) or null without Web Audio.
 */
export function babble(text, profile, delivery) {
  const c = getCore();
  if (!c) return null;
  const b = profile.babble;
  const syl = syllables(text);
  if (!syl.length) return null;
  const at0 = 0.03;
  const chain = lineChain(c, profile, at0);
  const rate = Math.max(0.5, delivery.rate);
  const range = b.range * (delivery.exclaim ? 1.3 : 1);
  const base = b.base * Math.pow(2, (delivery.pitch * 12) / 12);
  const gain = 0.16 * loudness(b) * (delivery.shout ? 1.25 : 1);
  let t = at0;
  syl.forEach((s, i) => {
    const progress = syl.length > 1 ? i / (syl.length - 1) : 0;
    // the phrase falls from a little above the base to a little below; a question lifts at the end
    let semis = range * (0.5 - progress) * 0.7 + (Math.random() - 0.5) * range * 0.5;
    if (delivery.question && i >= syl.length - 2) semis += 4 + (i - syl.length + 2) * 3;
    if (delivery.shout) semis += 2;
    const dur = ((0.85 + Math.random() * 0.35) / b.speed) / rate;
    syllable(c, chain, profile, s, { at: t, dur, freq: base * Math.pow(2, semis / 12), gain });
    t += dur + 0.012 + (s.pause ?? 0) / rate;
  });
  const ms = (t + 0.3) * 1000;
  chain.stop(c.ctx.currentTime + t + 0.5);
  return {
    ms,
    cancel() {
      chain.fade(0.03);
    },
  };
}

// ---- beasts --------------------------------------------------------------------------

const SPECIES_NOISE = { wolf: "growl", bear: "roar", boar: "snort", spider: "hiss", serpent: "hiss", drake: "roar" };

/** A beast's noise for a narrated line ("*growls low*"). Returns { cancel, ms }. */
export function creature(text, species) {
  const c = getCore();
  if (!c) return null;
  const words = String(text).toLowerCase();
  const kind =
    ["howl", "roar", "hiss", "snort", "squeal", "screech", "moan", "click", "growl", "snarl", "rumble", "chitter"].find((k) => words.includes(k)) ??
    SPECIES_NOISE[species] ??
    "growl";
  const o = c.voice;
  const at = 0.02;
  let ms = 900;
  switch (kind) {
    case "howl":
      tone(c, o, { at, freq: 380, to: 620, attack: 0.4, sustain: 0.6, decay: 0.7, gain: 0.14, wet: 0.7, echo: 0.3, vibrato: { rate: 6, depth: 25 } });
      tone(c, o, { at: at + 0.05, freq: 760, to: 1240, attack: 0.4, sustain: 0.6, decay: 0.7, gain: 0.03, wet: 0.7 });
      ms = 1800;
      break;
    case "roar":
    case "rumble":
      noise(c, o, { at, attack: 0.08, sustain: 0.5, decay: 0.6, gain: 0.3, wet: 0.4, drive: 3, filter: { type: "bandpass", freq: 380, to: 220, q: 1.2 } });
      tone(c, o, { at, type: "sawtooth", freq: 95, to: 70, attack: 0.08, sustain: 0.5, decay: 0.6, gain: 0.14, drive: 5, filter: { type: "lowpass", freq: 900 }, vibrato: { rate: 18, depth: 40 } });
      if (species === "drake") noise(c, o, { at: at + 0.4, attack: 0.1, decay: 0.7, gain: 0.2, wet: 0.3, filter: { type: "lowpass", freq: 400, to: 3000 } });
      ms = 1400;
      break;
    case "hiss":
    case "chitter":
    case "click":
      noise(c, o, { at, attack: 0.1, sustain: 0.4, decay: 0.4, gain: 0.18, wet: 0.2, filter: { type: "highpass", freq: 3800 } });
      if (species === "spider" || kind !== "hiss")
        for (let i = 0; i < 9; i++) noise(c, o, { at: at + i * 0.07 + Math.random() * 0.03, decay: 0.012, gain: 0.12, filter: { type: "bandpass", freq: 2600, q: 8 } });
      ms = 1000;
      break;
    case "snort":
    case "squeal":
      [0, 0.18].forEach((d) => noise(c, o, { at: at + d, attack: 0.01, decay: 0.12, gain: 0.25, filter: { type: "lowpass", freq: 700 } }));
      if (kind === "squeal" || Math.random() < 0.5) tone(c, o, { at: at + 0.4, type: "sawtooth", freq: 900, to: 1500, attack: 0.05, decay: 0.35, gain: 0.05, drive: 3, filter: { type: "bandpass", freq: 1400, q: 3 } });
      ms = 900;
      break;
    case "screech":
      tone(c, o, { at, type: "sawtooth", freq: 1400, to: 2300, attack: 0.04, sustain: 0.2, decay: 0.4, gain: 0.05, drive: 4, wet: 0.4, filter: { type: "bandpass", freq: 2000, q: 2 } });
      ms = 800;
      break;
    case "moan":
      tone(c, o, { at, freq: 230, to: 170, attack: 0.3, sustain: 0.4, decay: 0.6, gain: 0.1, wet: 0.7, echo: 0.3, vibrato: { rate: 4, depth: 30 } });
      ms = 1400;
      break;
    case "growl":
    case "snarl":
    default:
      tone(c, o, { at, type: "sawtooth", freq: 88, to: 76, attack: 0.08, sustain: 0.45, decay: 0.3, gain: 0.16, drive: 6, filter: { type: "lowpass", freq: 650 }, vibrato: { rate: 24, depth: 60 } });
      noise(c, o, { at, attack: 0.08, sustain: 0.45, decay: 0.3, gain: 0.08, filter: { type: "bandpass", freq: 300, q: 2 } });
      ms = 1000;
  }
  return { ms, cancel() {} };
}

// ---- auras: effects under a spoken line ------------------------------------------------

/**
 * Plays a bed of effects for `seconds` on the voice bus. Returns stop().
 * Kinds: spark (Pip), water (Mara), stone (Brakk), wind (Zephyra), ember
 * (Ignis), void (Nyx and the dead), crown (the Sovereign), page (Sel).
 */
export function aura(kind, seconds = 2) {
  const c = getCore();
  if (!c || !kind) return () => {};
  const { ctx } = c;
  const bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(c.voice);
  const o = bus;
  const len = Math.min(8, Math.max(1, seconds));
  switch (kind) {
    case "spark":
      crackle(c, o, { at: 0, count: 6, span: 0.3, gain: 0.04 });
      bell(c, o, { at: 0.02, note: 96, decay: 0.5, gain: 0.02, wet: 0.3 });
      break;
    case "water":
      noise(c, o, { at: 0, attack: len * 0.4, sustain: len * 0.2, decay: len * 0.5, gain: 0.04, wet: 0.5, pan: -0.5, panTo: 0.5, filter: { type: "lowpass", freq: 500, q: 1.5 } });
      for (let i = 0; i < 3; i++) {
        const f = 600 + Math.random() * 500;
        tone(c, o, { at: 0.1 + i * (len / 3), freq: f, to: f * 2, decay: 0.08, gain: 0.025, wet: 0.6 });
      }
      break;
    case "stone":
      tone(c, o, { at: 0, freq: 46, to: 38, attack: 0.1, sustain: 0.2, decay: 0.6, gain: 0.14 });
      noise(c, o, { at: 0, attack: 0.05, decay: 0.5, gain: 0.08, filter: { type: "lowpass", freq: 180 } });
      break;
    case "wind":
      noise(c, o, { at: 0, attack: len * 0.3, sustain: len * 0.3, decay: len * 0.5, gain: 0.07, wet: 0.5, pan: 0.7, panTo: -0.7, filter: { type: "bandpass", freq: 700, to: 1600, q: 3 } });
      break;
    case "ember":
      noise(c, o, { at: 0, attack: 0.3, sustain: len * 0.5, decay: len * 0.4, gain: 0.05, filter: { type: "lowpass", freq: 350 } });
      crackle(c, o, { at: 0.1, count: Math.round(len * 5), span: len, gain: 0.025 });
      break;
    case "void":
      [0, 7, 13].forEach((s, i) =>
        tone(c, o, { at: 0, type: "sine", freq: hz(76 + s), detune: i * 9 - 9, attack: len * 0.4, sustain: len * 0.3, decay: len * 0.5, gain: 0.012, wet: 0.8, echo: 0.4, vibrato: { rate: 0.4 + i * 0.2, depth: 20 } })
      );
      noise(c, o, { at: 0, attack: len * 0.6, decay: 0.4, gain: 0.03, wet: 0.7, filter: { type: "bandpass", freq: 3000, to: 900, q: 4 } });
      break;
    case "crown":
      tone(c, o, { at: 0, freq: 41, attack: 0.5, sustain: len * 0.6, decay: len * 0.5, gain: 0.16 });
      tone(c, o, { at: 0, type: "sawtooth", freq: 41.2 * 2, attack: 0.6, sustain: len * 0.5, decay: len * 0.5, gain: 0.03, filter: { type: "lowpass", freq: 220 } });
      [36, 43, 48].forEach((n) => choir(c, o, { at: 0.2, note: n + 12, gain: 0.012, attack: 0.6, sustain: len * 0.4, decay: len * 0.5 }));
      noise(c, o, { at: 0, attack: 0.4, sustain: len * 0.4, decay: len * 0.4, gain: 0.05, filter: { type: "lowpass", freq: 120 } });
      break;
    case "page":
      noise(c, o, { at: 0, attack: 0.04, decay: 0.12, gain: 0.03, filter: { type: "bandpass", freq: 2500, to: 1200, q: 1 } });
      break;
    default:
  }
  return function stop() {
    bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
    setTimeout(() => bus.disconnect(), 1500);
  };
}
