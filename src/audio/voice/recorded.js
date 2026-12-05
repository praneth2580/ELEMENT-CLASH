// Recorded voices: every line a character says, recorded once in their own
// voice (tools/voice renders them with a neural text-to-speech model, cast by
// personality) and played back through the voice bus. public/voice/manifest.json
// maps "<voice>|<text>" to a clip; lines with the player's name were recorded
// without it and are matched by their template.

import { getCore } from "../engine";

const BASE = `${process.env.PUBLIC_URL ?? ""}/voice/`;
const MAX_CACHED = 48; // decoded clips kept in memory

let manifest = null; // { lines: { key: { f, ms } }, templates: [key] }
let templates = []; // [{ voice, re, key }]
let loading = null;
const buffers = new Map(); // file -> Promise<AudioBuffer>

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Loads the manifest once (in the background). */
export function loadVoiceManifest() {
  if (manifest || loading || typeof fetch !== "function") return loading;
  loading = fetch(`${BASE}manifest.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => {
      if (!m?.lines) return;
      manifest = m;
      templates = (m.templates ?? []).map((key) => {
        const [voice, ...rest] = key.split("|");
        const text = rest.join("|");
        return { voice, key, re: new RegExp(`^${text.split("{name}").map(escape).join(".+?")}$`) };
      });
    })
    .catch(() => {})
    .finally(() => {
      loading = null;
    });
  return loading;
}
if (typeof window !== "undefined") loadVoiceManifest();

/** The recorded clip for `voice` saying `text` ({ f, ms }), or null. */
export function findClip(voice, text) {
  if (!manifest) return null;
  const hit = manifest.lines[`${voice}|${text}`];
  if (hit) return hit;
  const t = templates.find((x) => x.voice === voice && x.re.test(text));
  return t ? manifest.lines[t.key] : null;
}

function decode(file) {
  if (buffers.has(file)) {
    const p = buffers.get(file);
    buffers.delete(file); // most recently used last
    buffers.set(file, p);
    return p;
  }
  const core = getCore();
  const p = fetch(BASE + file)
    .then((r) => {
      if (!r.ok) throw new Error(`voice clip ${file}: ${r.status}`);
      return r.arrayBuffer();
    })
    .then((data) => core.ctx.decodeAudioData(data));
  p.catch(() => buffers.delete(file));
  buffers.set(file, p);
  while (buffers.size > MAX_CACHED) buffers.delete(buffers.keys().next().value);
  return p;
}

/** Starts fetching clips that are about to be needed (the next lines of a scene). */
export function prefetchClips(clips) {
  if (!getCore()) return;
  for (const clip of clips) if (clip) decode(clip.f).catch(() => {});
}

/**
 * Plays a clip. `rate`: playback speed (a touch faster when nervous, slower
 * when calm), `volume`, and how much of it goes to the hall (`reverb`) and the
 * echo. Calls `onStart` when the sound begins and `onEnd` when it finishes.
 * Returns { cancel } — or null without Web Audio.
 */
export function playClip(clip, { rate = 1, volume = 1, reverb = 0, echo = 0, onStart, onEnd } = {}) {
  const core = getCore();
  if (!core || !clip) return null;
  let source = null;
  let cancelled = false;
  let ended = false;
  const finish = () => {
    if (ended) return;
    ended = true;
    onEnd?.();
  };
  decode(clip.f)
    .then((buffer) => {
      if (cancelled) return;
      const { ctx } = core;
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(core.voice);
      if (reverb > 0) {
        const send = ctx.createGain();
        send.gain.value = reverb;
        gain.connect(send).connect(core.reverb);
      }
      if (echo > 0) {
        const send = ctx.createGain();
        send.gain.value = echo;
        gain.connect(send).connect(core.echo);
      }
      source.onended = finish;
      onStart?.(buffer.duration / rate);
      source.start();
    })
    .catch(finish);
  return {
    cancel: () => {
      cancelled = true;
      try {
        source?.stop();
      } catch {
        // already stopped
      }
      finish();
    },
  };
}
