import { useSyncExternalStore } from "react";
import { installGuide, installMode, isInstalled, openInstallGuide, promptInstall, subscribe } from "../pwa";

// One string, so React only re-renders when something actually changed.
const snapshot = () => `${installMode() ?? ""}|${isInstalled() ? 1 : 0}|${installGuide() ?? ""}`;

/**
 * Everything an "Install app" button needs:
 *   mode       how this browser installs (see pwa.js), null if it can't or already did
 *   installed  playing from (or already installed) the app
 *   guide      the install sheet is open: "button" | "suggestion" | null
 *   install()  one tap: the browser's own dialog where there is one, else our step-by-step sheet
 */
export default function useInstallPrompt() {
  const [mode, installed, guide] = useSyncExternalStore(subscribe, snapshot, () => "||").split("|");
  return {
    mode: mode || null,
    installed: installed === "1",
    guide: guide || null,
    install: () => (mode === "prompt" ? promptInstall() : openInstallGuide("button")),
  };
}
