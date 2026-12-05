// Sound for Elementide — all synthesised in the browser (see engine.js).
//
//   sfx("chest")                 a sound effect (sfx.js lists them all)
//   setMusic("battle", "Fire")   the background music's piece (music.js)
//   say("mara", "The tide…")     a character speaks a line (voice/)
//   <AudioDirector />            wires them to the profile's settings and the current screen
//
// Buttons click by themselves; give one `data-sfx="choice"` for another sound,
// or `data-sfx="none"` for silence.

export { DEFAULT_SOUND, VOICE_MODES, audioSupported, configureSound, unlock } from "./engine";
export { sfx, SFX_NAMES } from "./sfx";
export { haptic, hapticsSupported } from "./haptics";
export { setMusic, setMusicIntensity, refreshMusic, MUSIC_MOODS } from "./music";
export { say, stopVoice, useVoiceSpeaking, useSpokenAvailable, previewVoice, voiceSample, VOICE_CAST, spokenAvailable, prefetchLines } from "./voice";
export { default as AudioDirector, useMusic } from "./AudioDirector";
export { default as useBattleSounds } from "./useBattleSounds";
