// Sound for Element Clash — all synthesised in the browser (see engine.js).
//
//   sfx("chest")                 a sound effect (sfx.js lists them all)
//   setMusic("battle", "Fire")   the background music's mood (music.js)
//   <AudioDirector />            wires both to the profile's settings and the current screen
//
// Buttons click by themselves; give one `data-sfx="choice"` for another sound,
// or `data-sfx="none"` for silence.

export { DEFAULT_SOUND, audioSupported, configureSound, unlock } from "./engine";
export { sfx, SFX_NAMES } from "./sfx";
export { setMusic, refreshMusic, MUSIC_MOODS } from "./music";
export { default as AudioDirector, useMusic } from "./AudioDirector";
export { default as useBattleSounds } from "./useBattleSounds";
