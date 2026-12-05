// The background music: real recordings (public/music, all CC0 from
// OpenGameArt — see public/music/CREDITS.md), streamed and mixed live.
//
// Each place in the game has a mix of one or more tracks. A track can be
// played as-is or "remixed" on the fly: slowed like tape (lower and darker),
// filtered, or layered over another. A battle takes its colour from the
// opponent's element, Nyx and the Sovereign have remixes of their own, and
// setMusicIntensity(0–1) opens the mix up as a duel gets close — brighter and
// louder, and for Nyx the battle drums rise out of the dark. Tracks loop with
// a crossfade, and switching places crossfades too.

import { musicAudible, onReady } from "./engine";

const BASE = `${process.env.PUBLIC_URL ?? ""}/music/`;
const LOOP_FADE = 4; // seconds of crossfade where a track wraps round
const SWITCH_FADE = 2.5; // seconds to fade a place's music in or out

// layers: [{ src, rate (1 = as recorded; lower is slower and deeper), level, heat (level added at full intensity) }]
// heat: the mix opens up with intensity · reverb: how much hall it gets
const MIXES = {
  menu: { layers: [{ src: "tavern.mp3", level: 0.9 }], reverb: 0.1 },
  story: { layers: [{ src: "bards-tale.mp3", level: 0.9 }], reverb: 0.15 },
  // The Rift: the forest theme slowed into something deeper and stranger.
  rift: { layers: [{ src: "dark-forest.mp3", rate: 0.92, level: 0.95 }], reverb: 0.3 },
  battle: { layers: [{ src: "battle.mp3", level: 0.85 }], heat: true, reverb: 0.12 },
  // Nyx: the cold drone, with the battle theme slowed and buried in it — rising as the duel tightens.
  nyx: {
    layers: [
      { src: "cold-silence.mp3", level: 0.9 },
      { src: "battle.mp3", rate: 0.9, level: 0.15, heat: 0.5 },
    ],
    heat: true,
    reverb: 0.3,
  },
  // The Sovereign: the orchestral theme slowed into something vast, over the drone.
  sovereign: {
    layers: [
      { src: "orchestral-theme.mp3", rate: 0.84, level: 0.95 },
      { src: "cold-silence.mp3", rate: 0.8, level: 0.3 },
    ],
    heat: true,
    reverb: 0.35,
  },
};

// A battle against one element recolours the battle mix: a touch faster and
// brighter for Fire, softer for Water, slower and heavier for Earth, airier for Air.
const ELEMENT_COLOUR = {
  Fire: { rate: 1.04, eq: { type: "highshelf", freq: 3000, gain: 3 } },
  Water: { rate: 0.97, eq: { type: "lowpass", freq: 6500, gain: 0 }, reverb: 0.25 },
  Earth: { rate: 0.95, eq: { type: "lowshelf", freq: 220, gain: 4 } },
  Air: { rate: 1.02, eq: { type: "highshelf", freq: 6000, gain: 2.5 }, reverb: 0.22 },
};

const BOSS_MIXES = { nyx: "nyx", sovereign: "sovereign" };

export const MUSIC_MOODS = Object.keys(MIXES).filter((k) => !Object.values(BOSS_MIXES).includes(k));

let wanted = null; // { mood, element, boss }
let playing = null; // { key, stop }
let waiting = false;
let intensity = 0;

const keyOf = (w) => (w ? `${w.mood}:${w.element ?? ""}:${w.boss ?? ""}` : null);

/** Sets the music for a place ("menu", "story", "rift", "battle"); battles take the opponent's element and boss. */
export function setMusic(mood, element = null, boss = null) {
  wanted = MIXES[mood] ? { mood, element, boss: BOSS_MIXES[boss] ?? null } : null;
  if (mood !== "battle") intensity = 0;
  refreshMusic();
}

/** How hard the music pushes, 0 (calm) to 1 (everything on the line). */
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
    playing = { key: nowKey, stop: startMix(core, mixFor(wanted)) };
  });
}

function mixFor(w) {
  if (w.boss) return MIXES[w.boss];
  const mix = MIXES[w.mood];
  const colour = w.mood === "battle" ? ELEMENT_COLOUR[w.element] : null;
  if (!colour) return mix;
  return { ...mix, eq: colour.eq, reverb: colour.reverb ?? mix.reverb, layers: mix.layers.map((l) => ({ ...l, rate: (l.rate ?? 1) * colour.rate })) };
}

const ramp = (param, value, seconds, ctx) => {
  param.cancelScheduledValues(ctx.currentTime);
  param.setTargetAtTime(value, ctx.currentTime, Math.max(0.01, seconds / 3));
};

/** A streamed copy of a track, routed into `out` through its own fader. Slowed tracks drop in pitch, like tape. */
function deck(core, out, src, rate) {
  const el = new Audio();
  el.preload = "auto";
  el.src = BASE + src;
  const setRate = () => {
    el.preservesPitch = false;
    el.mozPreservesPitch = false;
    el.webkitPreservesPitch = false;
    el.playbackRate = rate;
  };
  setRate();
  el.addEventListener("loadedmetadata", setRate);
  el.addEventListener("play", setRate);
  const node = core.ctx.createMediaElementSource(el);
  const fader = core.ctx.createGain();
  fader.gain.value = 0;
  node.connect(fader).connect(out);
  return { el, fader, node };
}

/**
 * One looping layer: two decks taking turns, crossfading where the track
 * wraps round. Returns { setLevel(level, seconds), stop(seconds) }.
 */
function loopLayer(core, out, { src, rate = 1 }) {
  const { ctx } = core;
  const decks = [deck(core, out, src, rate), deck(core, out, src, rate)];
  let active = 0;
  let level = 0;
  let stopped = false;

  const play = (d) => d.el.play().catch(() => {});
  play(decks[0]);

  // Near the end of the active deck, bring the other one in from the top.
  const timer = setInterval(() => {
    const d = decks[active];
    if (stopped || !d.el.duration || !Number.isFinite(d.el.duration)) return;
    const left = (d.el.duration - d.el.currentTime) / rate;
    if (left > LOOP_FADE) return;
    const nextDeck = decks[1 - active];
    nextDeck.el.currentTime = 0;
    play(nextDeck);
    ramp(nextDeck.fader.gain, level, LOOP_FADE, ctx);
    ramp(d.fader.gain, 0, LOOP_FADE, ctx);
    const old = d;
    setTimeout(() => !stopped && old.el.pause(), LOOP_FADE * 1000 + 300);
    active = 1 - active;
  }, 250);

  return {
    setLevel(next, seconds = 0.6) {
      level = next;
      ramp(decks[active].fader.gain, level, seconds, ctx);
    },
    stop(seconds = SWITCH_FADE) {
      stopped = true;
      clearInterval(timer);
      decks.forEach((d) => ramp(d.fader.gain, 0, seconds, ctx));
      setTimeout(() => {
        decks.forEach((d) => {
          d.el.pause();
          d.el.removeAttribute("src");
          d.el.load(); // let go of the stream
          d.node.disconnect();
          d.fader.disconnect();
        });
      }, seconds * 1000 + 500);
    },
  };
}

function startMix(core, mix) {
  const { ctx } = core;
  // layers -> [element EQ] -> heat filter -> mix fader -> music bus (+ a little hall)
  const fader = ctx.createGain();
  fader.gain.value = 1;
  fader.connect(core.music);
  const send = ctx.createGain();
  send.gain.value = mix.reverb ?? 0.12;
  fader.connect(send).connect(core.reverb);

  const heatFilter = ctx.createBiquadFilter();
  heatFilter.type = "lowpass";
  heatFilter.frequency.value = mix.heat ? 5000 : 20000;
  heatFilter.Q.value = 0.5;
  heatFilter.connect(fader);

  let input = heatFilter;
  let eq = null;
  if (mix.eq) {
    eq = ctx.createBiquadFilter();
    eq.type = mix.eq.type;
    eq.frequency.value = mix.eq.freq;
    eq.gain.value = mix.eq.gain;
    eq.connect(heatFilter);
    input = eq;
  }

  const layers = mix.layers.map((spec) => ({ spec, layer: loopLayer(core, input, spec) }));
  const levelFor = (spec, heat) => (spec.level ?? 1) + (spec.heat ?? 0) * heat;
  layers.forEach(({ spec, layer }) => layer.setLevel(levelFor(spec, intensity), SWITCH_FADE));

  // Follow the duel's intensity: the filter opens, the mix lifts, buried layers rise.
  let lastHeat = intensity;
  const heatTimer = mix.heat
    ? setInterval(() => {
        if (Math.abs(intensity - lastHeat) < 0.02) return;
        lastHeat = intensity;
        ramp(heatFilter.frequency, 5000 + intensity * 15000, 1.5, ctx);
        ramp(fader.gain, 0.85 + intensity * 0.15, 1.5, ctx);
        layers.forEach(({ spec, layer }) => spec.heat && layer.setLevel(levelFor(spec, intensity), 2));
      }, 400)
    : null;

  return function stop() {
    clearInterval(heatTimer);
    layers.forEach(({ layer }) => layer.stop(SWITCH_FADE));
    setTimeout(() => [fader, send, heatFilter, eq].forEach((n) => n?.disconnect()), SWITCH_FADE * 1000 + 800);
  };
}
