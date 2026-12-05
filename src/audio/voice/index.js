// Voiceovers. say(speaker, text) speaks a line in the speaker's voice:
//
//   "spoken" mode — the line as recorded in the character's own voice (see
//                   recorded.js; every story, rival and road-foe line has one).
//                   A line with no recording falls back to the browser's
//                   speech voices, cast per character.
//   "babble" mode — a synthesised character voice with effects on it. Also the
//                   fallback when the browser has no English speech voices.
//   "off"         — silence.
//
// Beasts never talk: their narrated lines ("*growls*") become noises in any
// mode. Machines (golems) always use the synthesised voice: they're the only
// ones meant to sound mechanical. One line plays at a time — a new line cuts the last one off — and the
// music ducks under it. Screens can wait for a line with useVoiceSpeaking().

import { useSyncExternalStore } from "react";
import { duck, getCore, onSettings, soundSettings, voiceAudible } from "../engine";
import { aura, babble, creature } from "./babble";
import { VOICE_PROFILES, VOICE_SAMPLES, deliveryFor, isBeast, isMachine, voiceKeyFor, voiceProfileFor } from "./profiles";
import { findClip, playClip, prefetchClips } from "./recorded";
import { englishVoices, estimateMs, hush, onVoicesChanged, speakLine, ttsSupported } from "./speech";
import { getOpponent } from "../../scripts/opponents";

const isNarration = (text) => /^\s*\*.*\*\s*$/.test(String(text ?? ""));

let current = null; // { id, cancel }
let lineId = 0;
let speaking = false;
const subscribers = new Set();

function setSpeaking(on) {
  if (speaking === on) return;
  speaking = on;
  subscribers.forEach((fn) => fn());
}

/** Stops the line being spoken, if any. */
export function stopVoice() {
  const line = current;
  current = null;
  line?.cancel();
  setSpeaking(false);
}

/** Whether the browser can speak lines aloud (spoken mode); otherwise character voices are used. */
export const spokenAvailable = () => ttsSupported() && englishVoices().length > 0;

/** spokenAvailable(), kept up to date as the browser loads its voices. */
export function useSpokenAvailable() {
  return useSyncExternalStore(onVoicesChanged, spokenAvailable, () => false);
}

/**
 * Speaks a line. `speaker`: a speaker id ("narrator", "player", "sel", a
 * rival id) or an opponent object. `mood`: the speaker's mood (temperament.js)
 * — how much it shows depends on their temperament. Returns the line's id, or
 * null if nothing is said.
 */
export function say(speaker, text, { mood = "focused" } = {}) {
  if (!voiceAudible() || !text) return null;
  // The same line asked for again straight away (a re-render) carries on rather than restarting.
  const key = `${typeof speaker === "string" ? speaker : speaker?.id}|${text}`;
  if (current?.key === key && Date.now() - current.at < 500) return current.id;
  stopVoice();
  const id = ++lineId;
  const at = Date.now();
  const mine = () => current?.id === id;
  const end = () => {
    if (!mine()) return;
    current = null;
    setSpeaking(false);
  };

  // Beasts and stage directions: a noise, not words.
  if (isNarration(text) || isBeast(speaker)) {
    const sound = creature(text, typeof speaker === "object" ? speaker.species : null);
    if (!sound) return null;
    const timer = setTimeout(end, sound.ms);
    current = { id, key, at, cancel: () => clearTimeout(timer) };
    setSpeaking(true);
    return id;
  }

  const profile = voiceProfileFor(speaker);
  const delivery = deliveryFor(text, mood, profile.swing);
  const { voiceMode, voiceVolume } = soundSettings();
  const machine = isMachine(speaker);

  // The recorded line, in the character's own voice.
  const clip = !machine && voiceMode === "spoken" && getCore() ? findClip(voiceKeyFor(speaker), text) : null;
  if (clip) {
    let release = null;
    const handle = playClip(clip, {
      rate: recordedRate(speaker, delivery),
      volume: delivery.volume,
      // A natural room around the voice (a hall for the Sovereign, a shrine for Mara), no effects on it.
      reverb: (profile.fx?.reverb ?? 0.15) * 0.6,
      echo: (profile.fx?.echo ?? 0) * 0.3,
      onStart: () => {
        if (mine()) release = duck(0.35);
      },
      onEnd: () => {
        release?.();
        release = null;
        end();
      },
    });
    if (handle) {
      current = { id, key, at, cancel: handle.cancel };
      setSpeaking(true);
      return id;
    }
  }

  if (!machine && voiceMode === "spoken" && spokenAvailable()) {
    let release = null;
    let stopAura = null;
    const cleanup = () => {
      release?.();
      stopAura?.();
      release = stopAura = null;
    };
    const handle = speakLine(text, {
      profile,
      delivery,
      volume: voiceVolume,
      onStart: () => {
        if (!mine()) return;
        release = duck(0.35);
        stopAura = aura(profile.aura, estimateMs(text, profile.rate * delivery.rate) / 1000);
      },
      onEnd: () => {
        cleanup();
        end();
      },
    });
    if (!handle) return null;
    current = {
      id,
      key,
      at,
      cancel: () => {
        cleanup();
        handle.cancel();
      },
    };
    setSpeaking(true);
    return id;
  }

  const line = babble(text, profile, delivery);
  if (!line) return null;
  const release = duck(0.5);
  const timer = setTimeout(() => {
    release();
    end();
  }, line.ms);
  current = {
    id,
    key,
    at,
    cancel: () => {
      clearTimeout(timer);
      release();
      line.cancel();
    },
  };
  setSpeaking(true);
  return id;
}

/**
 * Playback speed for a recorded line: the mood nudges it (a nervous Pip a
 * little quicker, a confident Ignis a little slower), and road foes of one
 * species each sound slightly different.
 */
function recordedRate(speaker, delivery) {
  const mood = Math.min(1.08, Math.max(0.94, 1 + (delivery.rate - 1) * 0.4 + delivery.pitch * 0.15));
  const id = typeof speaker === "object" && speaker && !VOICE_PROFILES[speaker.id] ? String(speaker.id ?? speaker.name ?? "") : "";
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  const foe = id ? 1 + ((Math.abs(h) % 7) - 3) * 0.012 : 1; // ±3.6%
  return mood * foe;
}

/** Starts loading the recordings of lines about to be said ([[speaker, text], …]). */
export function prefetchLines(lines) {
  if (soundSettings().voiceMode !== "spoken") return;
  prefetchClips(lines.map(([speaker, text]) => (speaker && text ? findClip(voiceKeyFor(speaker), text) : null)));
}

// Muting (or turning voices off) stops the line in progress.
onSettings(() => {
  if (!voiceAudible() && current) {
    stopVoice();
    hush();
  }
});

const subscribe = (fn) => {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
};
const snapshot = () => speaking;

/** True while a line is being spoken (screens wait for it before moving on). */
export function useVoiceSpeaking() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}

// ---- the voice preview in Settings ---------------------------------------------------

/** Characters you can hear in Settings, in story order. */
export const VOICE_CAST = ["narrator", "pip", "mara", "brakk", "zephyra", "ignis", "nyx", "sovereign", "sel"];

/** A character's name, their voice's description and a line to say. */
export function voiceSample(id) {
  const profile = VOICE_PROFILES[id];
  if (VOICE_SAMPLES[id]) return { id, name: id === "narrator" ? "Narrator" : id === "sel" ? "Archivist Sel" : "You", label: profile.label, line: VOICE_SAMPLES[id] };
  const o = getOpponent(id);
  return { id, name: o.shortName ?? o.name, label: profile.label, line: o.lines?.intro?.[0] ?? "Let's duel." };
}

/** Plays a character's sample line. */
export function previewVoice(id) {
  const sample = voiceSample(id);
  return say(id, sample.line);
}
