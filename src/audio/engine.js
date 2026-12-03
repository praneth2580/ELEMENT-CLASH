// The sound engine. Every sound is synthesised with the Web Audio API — there
// are no audio files. One AudioContext is created on the first tap or key
// press (browsers refuse to play sound before that) and routed:
//
//   sound effects ─┐
//                  ├─► master ─► compressor ─► speakers
//   music ─────────┘      ▲
//   reverb send ──► reverb┘
//
// Without Web Audio (old browsers, tests) every call is a silent no-op.

const AudioCtx = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;

export const DEFAULT_SOUND = { sfxVolume: 0.7, musicVolume: 0.35, muted: false };

const settings = { ...DEFAULT_SOUND };
let core = null; // { ctx, master, sfx, music, reverb, noise }
const listeners = new Set();

export const audioSupported = () => Boolean(AudioCtx);

/** The audio graph, created on first use. Null without Web Audio. */
export function getCore() {
  if (core || !AudioCtx) return core;
  let ctx;
  try {
    // "balanced" uses bigger audio buffers than the default (lowest latency):
    // far fewer wake-ups for a phone's CPU, and still quick enough for a card game.
    ctx = new AudioCtx({ latencyHint: "balanced" });
  } catch {
    return null;
  }
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.ratio.value = 6;
  limiter.connect(ctx.destination);

  const master = ctx.createGain();
  master.connect(limiter);
  const sfx = ctx.createGain();
  sfx.connect(master);
  const music = ctx.createGain();
  music.connect(master);

  // A short, dark hall: decaying stereo noise as the impulse response. (Kept
  // short: a convolver's cost grows with its length, all the time it runs.)
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, 1.6, 3);
  const reverbOut = ctx.createGain();
  reverbOut.gain.value = 0.5;
  reverb.connect(reverbOut).connect(master);

  // One second of white noise, reused by every noisy sound.
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  core = { ctx, master, sfx, music, reverb, noise };
  applySettings();

  // Go quiet while the tab is hidden.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (!silent()) ctx.resume().catch(() => {});
  });
  listeners.forEach((fn) => fn(core));
  return core;
}

function impulse(ctx, seconds, decay) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
  }
  return buffer;
}

/** Called on every tap/key press: creates the audio graph and wakes it if the browser suspended it. */
export function unlock() {
  const c = getCore();
  if (c && c.ctx.state === "suspended" && !document.hidden && !silent()) c.ctx.resume().catch(() => {});
}

/** Runs `fn(core)` once the audio graph exists (now, or after the first tap). */
export function onReady(fn) {
  if (core) fn(core);
  else listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Volumes are 0–1. Perceived loudness is roughly the square of the gain, so the sliders feel even. */
export function configureSound(next) {
  Object.assign(settings, next);
  applySettings();
}

export const soundSettings = () => ({ ...settings });

function applySettings() {
  if (!core) return;
  const t = core.ctx.currentTime;
  const set = (param, v) => param.setTargetAtTime(v, t, 0.05);
  set(core.master.gain, settings.muted ? 0 : 1);
  set(core.sfx.gain, settings.sfxVolume ** 2);
  set(core.music.gain, settings.musicVolume ** 2 * 0.8);
  // With nothing to hear, stop the audio engine altogether (it costs CPU even
  // when silent); it starts again as soon as a volume is turned up.
  if (silent()) core.ctx.suspend().catch(() => {});
  else if (core.ctx.state === "suspended" && !document.hidden) core.ctx.resume().catch(() => {});
}

const silent = () => settings.muted || (settings.sfxVolume === 0 && settings.musicVolume === 0);

export const sfxAudible = () => Boolean(core) && !settings.muted && settings.sfxVolume > 0;
export const musicAudible = () => !settings.muted && settings.musicVolume > 0;

// ---- building blocks shared by the effects and the music ----------------------------

/** Note number (A4 = 69) → frequency. */
export const hz = (note) => 440 * Math.pow(2, (note - 69) / 12);

/**
 * A single enveloped voice. `freq` may glide to `to`; `filter` adds a
 * low/high/band-pass (whose cutoff may glide too); `wet` sends some to the reverb.
 */
export function tone(c, out, { at = 0, type = "sine", freq = 440, to, attack = 0.005, decay = 0.3, gain = 0.2, wet = 0, detune = 0, filter, pan = 0 }) {
  const { ctx } = c;
  const start = ctx.currentTime + at;
  const end = start + attack + decay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, end);
  osc.detune.value = detune;
  voice(c, out, osc, { start, end, attack, gain, wet, filter, pan });
}

/** A burst of filtered noise (whooshes, hits, sizzles). */
export function noise(c, out, { at = 0, attack = 0.005, decay = 0.2, gain = 0.2, wet = 0, filter = { type: "lowpass", freq: 2000 }, pan = 0 }) {
  const { ctx } = c;
  const start = ctx.currentTime + at;
  const end = start + attack + decay;
  const src = ctx.createBufferSource();
  src.buffer = c.noise;
  src.loop = true;
  voice(c, out, src, { start, end, attack, gain, wet, filter, pan });
}

function voice(c, out, source, { start, end, attack, gain, wet, filter, pan }) {
  const { ctx } = c;
  let node = source;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = filter.type;
    f.frequency.setValueAtTime(filter.freq, start);
    if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, end);
    f.Q.value = filter.q ?? 1;
    node.connect(f);
    node = f;
  }
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), start + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  node.connect(env);
  let last = env;
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    env.connect(p);
    last = p;
  }
  last.connect(out);
  if (wet > 0) {
    const send = ctx.createGain();
    send.gain.value = wet;
    last.connect(send).connect(c.reverb);
  }
  source.start(start);
  source.stop(end + 0.05);
}
