// Spoken lines through the browser's own speech voices (Web Speech API).
// Which voices exist depends on the device (Windows, macOS, Android and
// Chrome each ship their own), so every character is *cast*: the installed
// English voices are scored against the character's profile (register,
// accent, quality) and, where there are enough voices, no two main
// characters share one. Then pitch and rate tune it to the personality.

const synth = () =>
  typeof window !== "undefined" && window.speechSynthesis && typeof window.SpeechSynthesisUtterance === "function" ? window.speechSynthesis : null;

export const ttsSupported = () => Boolean(synth());

let voices = [];
let cast = new Map(); // casting key -> voice
const voiceListeners = new Set();

function loadVoices() {
  const s = synth();
  if (!s) return voices;
  const next = s.getVoices?.() ?? [];
  if (next.length !== voices.length) {
    cast = new Map(); // a new set of voices: recast
    voices = next;
    voiceListeners.forEach((fn) => fn());
  }
  return voices;
}

/** Calls `fn` when the browser's voices change (Chrome loads them a moment after start). */
export function onVoicesChanged(fn) {
  voiceListeners.add(fn);
  return () => voiceListeners.delete(fn);
}
if (synth()) {
  loadVoices();
  // Chrome loads its voices asynchronously.
  if (typeof synth().addEventListener === "function") synth().addEventListener("voiceschanged", loadVoices);
  else synth().onvoiceschanged = loadVoices;
}

/** The installed English voices (local ones first; they start speaking sooner and work offline). */
export function englishVoices(list = loadVoices()) {
  return list.filter((v) => /^en([-_]|$)/i.test(v.lang ?? ""));
}

// Name hints for a voice's register. Voice names are all we can go on; these
// cover the stock voices on Windows, macOS/iOS, Android and Chrome.
const HIGH = /zira|aria|jenny|libby|sonia|maisie|natasha|clara|emma|ava|michelle|ana\b|samantha|karen|moira|tessa|fiona|victoria|hazel|susan|serena|allison|kate|female|woman|girl|catherine|nicky|veena|heera|linda|heather|elsa|joanna|salli|kimberly|ivy|amy|olivia/i;
const LOW = /david|guy|ryan|mark|george|thomas|christopher|eric|roger|steffan|brian|andrew|william|james|daniel|alex\b|fred|arthur|oliver|aaron|male|man\b|rishi|gordon|lee\b|ravi|richard|sean|liam|matthew|justin|joey|russell/i;
const QUALITY = /natural|neural|online|enhanced|premium|google/i;
const NOVELTY = /bells|boing|bubbles|cellos|whisper|zarvox|trinoids|bahh|albert|jester|organ|superstar|wobble|bad news|good news|hysterical|pipe organ|deranged|princess/i;

const REGISTER_WANTS = { high: "high", mid: null, low: "low", deep: "low" };

/** How well a voice suits a profile (higher is better). */
export function scoreVoice(v, profile) {
  const name = `${v.name ?? ""} ${v.voiceURI ?? ""}`;
  if (NOVELTY.test(name)) return -10;
  let score = 0;
  const want = REGISTER_WANTS[profile.register];
  const high = HIGH.test(name);
  const low = LOW.test(name);
  if (want === "high") score += high ? 3 : low ? -2 : 0;
  else if (want === "low") score += low ? 3 : high ? -2 : 0;
  else score += high || low ? 0.5 : 0;
  if (QUALITY.test(name)) score += 1.5;
  const accent = profile.accent ?? [];
  const lang = String(v.lang ?? "").replace("_", "-").toLowerCase();
  const at = accent.findIndex((a) => lang.startsWith(a.toLowerCase()));
  if (at >= 0) score += 1.2 - at * 0.35;
  if (profile.prefer?.some((p) => name.toLowerCase().includes(p.toLowerCase()))) score += 4;
  if (v.localService) score += 0.3;
  return score;
}

/**
 * The voice cast for a profile. Each voice already cast counts against it, so
 * the cast spreads over the voices available (and stays the same all session).
 */
export function pickVoice(profile, list = englishVoices(), castMap = cast) {
  const key = profile.castKey ?? profile.id;
  if (castMap.has(key)) return castMap.get(key);
  if (!list.length) return null;
  const used = new Map();
  for (const v of castMap.values()) if (v) used.set(v, (used.get(v) ?? 0) + 1);
  let best = null;
  let bestScore = -Infinity;
  for (const v of list) {
    const s = scoreVoice(v, profile) - 2.2 * (used.get(v) ?? 0);
    if (s > bestScore) {
      best = v;
      bestScore = s;
    }
  }
  castMap.set(key, best);
  return best;
}

/** Text as it should be spoken: no stage directions, no emoji, capitals calmed down (shouts are delivered, not spelled). */
export function spokenText(text) {
  return String(text ?? "")
    .replace(/\*[^*]*\*/g, " ")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/…/g, "... ")
    .replace(/\b([A-Z][A-Z']+)\b/g, (w) => (w.length > 1 && w !== "I" ? w.charAt(0) + w.slice(1).toLowerCase() : w))
    .replace(/\s+/g, " ")
    .trim();
}

/** Roughly how long a line takes to say, in ms. */
export const estimateMs = (text, rate = 1) => (String(text).split(/\s+/).length * 330 + 400) / Math.max(0.3, rate);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * Speaks `text` in the profile's voice. Calls onStart when the voice actually
 * starts and onEnd when it stops (finished, cancelled or failed — with a
 * guard timer, since some browsers never fire the end event). Returns { cancel }.
 */
export function speakLine(text, { profile, delivery, volume = 1, onStart, onEnd }) {
  const s = synth();
  const words = spokenText(text);
  if (!s || !words) return null;
  const u = new window.SpeechSynthesisUtterance(words);
  const v = pickVoice(profile);
  if (v) {
    u.voice = v;
    u.lang = v.lang;
  }
  u.pitch = clamp(profile.pitch + delivery.pitch, 0, 2);
  u.rate = clamp(profile.rate * delivery.rate, 0.5, 1.8);
  u.volume = clamp(volume * delivery.volume, 0, 1);

  let ended = false;
  const guard = setTimeout(() => finish(), estimateMs(words, u.rate) * 2 + 3000);
  function finish() {
    if (ended) return;
    ended = true;
    clearTimeout(guard);
    onEnd?.();
  }
  u.onstart = () => onStart?.();
  u.onend = finish;
  u.onerror = finish;
  s.cancel();
  // Chrome sometimes leaves the queue paused after a cancel.
  s.resume?.();
  s.speak(u);
  return {
    cancel() {
      if (ended) return;
      finish();
      s.cancel();
    },
  };
}

/** Stops whatever the browser is saying. */
export function hush() {
  synth()?.cancel();
}
