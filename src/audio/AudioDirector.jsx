// Connects the sound engine to the app: applies the volume settings, unlocks
// audio on the first tap, gives every button a click, and picks the music for
// the current screen.

import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useProfile } from "../state/ProfileContext";
import { configureSound, unlock } from "./engine";
import { configureHaptics } from "./haptics";
import { refreshMusic, setMusic } from "./music";
import { sfx } from "./sfx";

// Screens that set their own music (see useMusic) aren't listed.
const MOOD_BY_PATH = [
  ["/story", "story"],
  ["/rift", "rift"],
  ["/battle", null],
];

function onTap(event) {
  unlock();
  if (event.type !== "click") return;
  const el = event.target.closest?.("button, a[href], summary, [role='button']");
  if (!el || el.disabled || el.getAttribute("aria-disabled") === "true") return;
  const name = el.closest("[data-sfx]")?.dataset.sfx ?? "click";
  if (name !== "none") sfx(name);
}

export default function AudioDirector() {
  const { profile } = useProfile();
  const { sfxVolume, musicVolume, voiceVolume, voiceMode, muted, haptics } = profile.settings;
  const { pathname } = useLocation();

  useEffect(() => {
    configureSound({ sfxVolume, musicVolume, voiceVolume, voiceMode, muted });
    refreshMusic();
  }, [sfxVolume, musicVolume, voiceVolume, voiceMode, muted]);

  useEffect(() => {
    configureHaptics({ haptics });
  }, [haptics]);

  useEffect(() => {
    window.addEventListener("pointerdown", onTap, true);
    window.addEventListener("keydown", onTap, true);
    window.addEventListener("click", onTap);
    return () => {
      window.removeEventListener("pointerdown", onTap, true);
      window.removeEventListener("keydown", onTap, true);
      window.removeEventListener("click", onTap);
    };
  }, []);

  useEffect(() => {
    const match = MOOD_BY_PATH.find(([prefix]) => pathname.startsWith(prefix));
    if (match?.[1] === null) return; // the screen picks
    setMusic(match ? match[1] : "menu");
  }, [pathname]);

  return null;
}

/** For screens that pick their own music: sets it while mounted. `boss`: an opponent id that may have its own theme. */
export function useMusic(mood, element, boss = null) {
  useEffect(() => {
    setMusic(mood, element, boss);
  }, [mood, element, boss]);
}
