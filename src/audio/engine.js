// The sound engine. Every sound is synthesised with the Web Audio API — there
// are no audio files. One AudioContext is created on the first tap or key
// press (browsers refuse to play sound before that) and routed:
//
//   sound effects ─► sfx bus ─► glue compressor ─┐
//   music ─────────► music bus ─► ducker ────────┼─► master ─► limiter ─► speakers
//   voices ────────► voice bus ──────────────────┘     ▲
//   reverb send ──► hall (convolver, pre-delayed) ─────┤
//   echo send ────► echo (filtered feedback delay) ────┘
//
// The music ducks (dips) while a character speaks, so voices sit on top.
// Without Web Audio (old browsers, tests) every call is a silent no-op.

const AudioCtx = typeof window !== "undefined" ? window.AudioContext || window.webkitAudioContext : null;

export const VOICE_MODES = ["spoken", "babble", "off"];
export const DEFAULT_SOUND = { sfxVolume: 0.7, musicVolume: 0.35, voiceVolume: 0.8, voiceMode: "spoken", muted: false };

const settings = { ...DEFAULT_SOUND };
let core = null; // { ctx, master, sfx, music, voice, reverb, echo, noise, ducker }
const listeners = new Set();
const settingListeners = new Set();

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
  limiter.threshold.value = -10;
  limiter.knee.value = 6;
  limiter.ratio.value = 8;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.2;
  limiter.connect(ctx.destination);

  const master = ctx.createGain();
  master.connect(limiter);

  // Effects share a gentle compressor so stacked hits glue together instead of clipping.
  const sfxGlue = ctx.createDynamicsCompressor();
  sfxGlue.threshold.value = -18;
  sfxGlue.knee.value = 10;
  sfxGlue.ratio.value = 3;
  sfxGlue.attack.value = 0.005;
  sfxGlue.release.value = 0.15;
  sfxGlue.connect(master);
  const sfx = ctx.createGain();
  sfx.connect(sfxGlue);

  const ducker = ctx.createGain();
  ducker.connect(master);
  const music = ctx.createGain();
  music.connect(ducker);

  const voice = ctx.createGain();
  voice.connect(master);

  // The hall: a pre-delayed convolver with early reflections and a tail that
  // darkens as it decays, like a stone room. (Kept to 2.2 s: a convolver's
  // cost grows with its length, all the time it runs.)
  const reverb = ctx.createGain();
  const preDelay = ctx.createDelay(0.1);
  preDelay.delayTime.value = 0.022;
  const hall = ctx.createConvolver();
  hall.buffer = impulse(ctx, 2.2, 2.6);
  const reverbOut = ctx.createGain();
  reverbOut.gain.value = 0.55;
  reverb.connect(preDelay).connect(hall).connect(reverbOut).connect(master);

  // The echo: a dotted-eighth-ish delay whose repeats get darker and quieter.
  const echo = ctx.createGain();
  const delay = ctx.createDelay(1.5);
  delay.delayTime.value = 0.27;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.38;
  const damp = ctx.createBiquadFilter();
  damp.type = "lowpass";
  damp.frequency.value = 2600;
  const echoOut = ctx.createGain();
  echoOut.gain.value = 0.5;
  echo.connect(delay);
  delay.connect(damp).connect(feedback).connect(delay);
  damp.connect(echoOut).connect(master);
  const echoToHall = ctx.createGain();
  echoToHall.gain.value = 0.25;
  echoOut.connect(echoToHall).connect(reverb);

  // One second of white noise, reused by every noisy sound.
  const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  core = { ctx, master, sfx, music, voice, reverb, echo, noise: noiseBuffer, ducker };
  applySettings();

  // Go quiet while the tab is hidden.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (!silent()) ctx.resume().catch(() => {});
  });
  listeners.forEach((fn) => fn(core));
  return core;
}

/**
 * A stereo impulse response: a handful of early reflections, then decorrelated
 * noise decaying exponentially, low-passed harder the later it gets.
 */
function impulse(ctx, seconds, decay) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(2, length, rate);
  const taps = [0.007, 0.013, 0.021, 0.029, 0.041, 0.053, 0.067];
  for (let ch = 0; ch < 2; ch++) {
    const d = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      // the tail loses its highs: a one-pole low-pass that closes over time
      const k = 0.85 - 0.75 * t;
      lp += k * ((Math.random() * 2 - 1) - lp);
      d[i] = lp * env * 0.9;
    }
    taps.forEach((s, n) => {
      const at = Math.floor((s + ch * 0.0017 * (n % 3)) * rate);
      if (at < length) d[at] += (n % 2 ? -1 : 1) * (0.7 - n * 0.08);
    });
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
  if (!VOICE_MODES.includes(settings.voiceMode)) settings.voiceMode = DEFAULT_SOUND.voiceMode;
  applySettings();
  settingListeners.forEach((fn) => fn({ ...settings }));
}

export const soundSettings = () => ({ ...settings });

/** Calls `fn(settings)` whenever the sound settings change. */
export function onSettings(fn) {
  settingListeners.add(fn);
  return () => settingListeners.delete(fn);
}

function applySettings() {
  if (!core) return;
  const t = core.ctx.currentTime;
  const set = (param, v) => param.setTargetAtTime(v, t, 0.05);
  set(core.master.gain, settings.muted ? 0 : 1);
  set(core.sfx.gain, settings.sfxVolume ** 2);
  set(core.music.gain, settings.musicVolume ** 2 * 0.8);
  set(core.voice.gain, settings.voiceMode === "off" ? 0 : settings.voiceVolume ** 2);
  // With nothing to hear, stop the audio engine altogether (it costs CPU even
  // when silent); it starts again as soon as a volume is turned up.
  if (silent()) core.ctx.suspend().catch(() => {});
  else if (core.ctx.state === "suspended" && !document.hidden) core.ctx.resume().catch(() => {});
}

const voiceOff = () => settings.voiceMode === "off" || settings.voiceVolume === 0;
const silent = () => settings.muted || (settings.sfxVolume === 0 && settings.musicVolume === 0 && voiceOff());

export const sfxAudible = () => Boolean(core) && !settings.muted && settings.sfxVolume > 0;
export const musicAudible = () => !settings.muted && settings.musicVolume > 0;
/** Voices can be heard (they don't need the audio graph: spoken lines use the browser's speech). */
export const voiceAudible = () => !settings.muted && !voiceOff();

// ---- ducking: the music dips while someone speaks ------------------------------------

let ducks = 0;
/** Starts a duck; call the returned function when the voice ends. Nested ducks are counted. */
export function duck(depth = 0.4) {
  ducks += 1;
  if (core) core.ducker.gain.setTargetAtTime(depth, core.ctx.currentTime, 0.08);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    ducks = Math.max(0, ducks - 1);
    if (core && ducks === 0) core.ducker.gain.setTargetAtTime(1, core.ctx.currentTime, 0.35);
  };
}

// ---- building blocks shared by the effects, the music and the voices ----------------

/** Note number (A4 = 69) → frequency. */
export const hz = (note) => 440 * Math.pow(2, (note - 69) / 12);

const curves = new Map();
/** A soft-clipping curve for a WaveShaper; `drive` 1 is warm, 10 is fuzz. */
export function driveCurve(drive) {
  const key = Math.round(drive * 10);
  if (curves.has(key)) return curves.get(key);
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  curves.set(key, curve);
  return curve;
}

/**
 * A single enveloped voice. `freq` may glide to `to`; `filter` adds a
 * low/high/band-pass (whose cutoff may glide too); `wet` sends some to the
 * reverb and `echo` to the echo; `drive` saturates it; `fm` ({ ratio, index })
 * frequency-modulates it for bells and metal; `vibrato` ({ rate, depth } in
 * cents) wobbles it; `sustain` holds the level before the decay.
 */
export function tone(c, out, { at = 0, type = "sine", freq = 440, to, attack = 0.005, sustain = 0, decay = 0.3, gain = 0.2, wet = 0, echo = 0, detune = 0, filter, pan = 0, drive = 0, fm, vibrato }) {
  const { ctx } = c;
  const start = ctx.currentTime + at;
  const end = start + attack + sustain + decay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), end);
  osc.detune.value = detune;
  const extras = [];
  if (fm) {
    const mod = ctx.createOscillator();
    mod.frequency.setValueAtTime(freq * fm.ratio, start);
    if (to) mod.frequency.exponentialRampToValueAtTime(Math.max(1, to * fm.ratio), end);
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(freq * fm.index, start);
    depth.gain.exponentialRampToValueAtTime(Math.max(0.01, freq * fm.index * (fm.decay ?? 0.1)), end);
    mod.connect(depth).connect(osc.frequency);
    extras.push(mod);
  }
  if (vibrato) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = vibrato.rate;
    const depth = ctx.createGain();
    depth.gain.value = vibrato.depth;
    lfo.connect(depth).connect(osc.detune);
    extras.push(lfo);
  }
  voice(c, out, osc, { start, end, attack, sustain, gain, wet, echo, filter, pan, drive, extras });
}

/** A burst of filtered noise (whooshes, hits, sizzles). */
export function noise(c, out, { at = 0, attack = 0.005, sustain = 0, decay = 0.2, gain = 0.2, wet = 0, echo = 0, filter = { type: "lowpass", freq: 2000 }, pan = 0, panTo, drive = 0 }) {
  const { ctx } = c;
  const start = ctx.currentTime + at;
  const end = start + attack + sustain + decay;
  const src = ctx.createBufferSource();
  src.buffer = c.noise;
  src.loop = true;
  // start somewhere random in the buffer so repeated noises don't sound identical
  src.playbackRate.value = 0.9 + Math.random() * 0.2;
  voice(c, out, src, { start, end, attack, sustain, gain, wet, echo, filter, pan, panTo, drive, offset: Math.random() * 0.9 });
}

function voice(c, out, source, { start, end, attack, sustain = 0, gain, wet, echo = 0, filter, pan, panTo, drive, extras = [], offset = 0 }) {
  const { ctx } = c;
  let node = source;
  if (drive > 0) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = driveCurve(drive);
    shaper.oversample = "2x";
    node.connect(shaper);
    node = shaper;
  }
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
  if (sustain > 0) env.gain.setValueAtTime(Math.max(gain, 0.0002), start + attack + sustain);
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  node.connect(env);
  let last = env;
  if ((pan || panTo !== undefined) && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(pan, start);
    if (panTo !== undefined) p.pan.linearRampToValueAtTime(panTo, end);
    env.connect(p);
    last = p;
  }
  last.connect(out);
  if (wet > 0) {
    const send = ctx.createGain();
    send.gain.value = wet;
    last.connect(send).connect(c.reverb);
  }
  if (echo > 0) {
    const send = ctx.createGain();
    send.gain.value = echo;
    last.connect(send).connect(c.echo);
  }
  if (source.buffer) source.start(start, offset);
  else source.start(start);
  source.stop(end + 0.05);
  extras.forEach((x) => {
    x.start(start);
    x.stop(end + 0.05);
  });
}
