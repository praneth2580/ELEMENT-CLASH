// Installable-app (PWA) support: registers the service worker in production
// builds, keeps the browser's install prompt for our own "Install" button, and
// works out how this browser installs apps at all:
//
//   "prompt"      Chrome, Edge, Samsung Internet…: one tap opens the browser's
//                 install dialog (the prompt event, kept from page load)
//   "ios"         iPhone / iPad: Share → Add to Home Screen
//   "mac-safari"  Safari 17+ on a Mac: File → Add to Dock
//   "menu"        Firefox on Android: browser menu → Install
//   null          can't install here (desktop Firefox, in-app browsers…) or
//                 already installed
//
// The prompt event can fire before React mounts, so it's captured at startup.

import { APP_VERSION } from "./version";

let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

const INSTALLED_KEY = "element-clash/installed";
const ASKED_KEY = "element-clash/install-asked";

export function initPwa() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // we show our own button instead of the mini-infobar
    deferredPrompt = event;
    // The browser offers to install, so the app isn't installed (any more).
    safeStorage("remove", INSTALLED_KEY);
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    safeStorage("set", INSTALLED_KEY, "1");
    notify();
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", notify);
  if (process.env.NODE_ENV === "production") {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register(`${process.env.PUBLIC_URL}/service-worker.js`)
          .then(watchRegistration)
          .catch(() => {
            // Offline support is optional; the game works without it.
          });
      });
      // The new worker took over after "Update": load the new version.
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (update.applying) window.location.reload();
      });
    }
    // Look for a new version now and then, and whenever the app comes back to the front.
    window.addEventListener("load", () => checkForUpdate());
    setInterval(() => checkForUpdate(), UPDATE_POLL_MS);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && Date.now() - update.checkedAt > 60 * 1000) checkForUpdate();
    });
  }
}

// ---- updates --------------------------------------------------------------------------
// Every deploy (npm run deploy) bumps the version and publishes version.json
// next to index.html. A newer version is "available" when version.json names
// another version than the running one, or a new service worker is installed
// and waiting. "Update" hands over to the waiting worker (if any) and reloads.

const UPDATE_POLL_MS = 30 * 60 * 1000;
const update = { registration: null, waiting: false, latest: null, checking: false, checkedAt: 0, applying: false };

function watchRegistration(registration) {
  update.registration = registration;
  if (registration.waiting && navigator.serviceWorker.controller) markWaiting();
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      // "installed" with a controller in place = an update waiting its turn
      // (on the very first install there's nothing to update).
      if (worker.state === "installed" && navigator.serviceWorker.controller) markWaiting();
    });
  });
}

function markWaiting() {
  update.waiting = true;
  notify();
}

/** { available, latest, checking, current } — `latest` is the newest version seen online. */
export function updateStatus() {
  return {
    current: APP_VERSION,
    latest: update.latest,
    available: update.waiting || Boolean(update.latest && update.latest !== APP_VERSION),
    checking: update.checking,
  };
}

/** Asks the server for the newest version. Resolves the new status. */
export async function checkForUpdate() {
  if (update.checking) return updateStatus();
  update.checking = true;
  notify();
  try {
    const [info] = await Promise.all([
      fetch(`${process.env.PUBLIC_URL}/version.json`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      update.registration?.update().catch(() => {}),
    ]);
    if (info?.version) update.latest = info.version;
  } catch {
    // offline: try again later
  } finally {
    update.checking = false;
    update.checkedAt = Date.now();
    notify();
  }
  return updateStatus();
}

/** Switches to the new version: activates the waiting service worker, then reloads. */
export function applyUpdate() {
  const waiting = update.registration?.waiting;
  update.applying = true;
  if (waiting) {
    waiting.postMessage({ type: "SKIP_WAITING" });
    // controllerchange reloads; this is the fallback if it never comes.
    setTimeout(() => window.location.reload(), 4000);
  } else {
    window.location.reload();
  }
}

function safeStorage(op, key, value) {
  try {
    if (op === "get") return localStorage.getItem(key);
    if (op === "set") localStorage.setItem(key, value);
    if (op === "remove") localStorage.removeItem(key);
  } catch {
    // private mode or storage blocked: nothing to remember
  }
  return null;
}

export const canInstall = () => Boolean(deferredPrompt);

// The install guide (a sheet with the steps for this browser) can be opened
// from anywhere: the home screen's button, Settings, or the suggestion.
let guide = null; // null | "button" | "suggestion"
export const installGuide = () => guide;
export function openInstallGuide(reason = "button") {
  guide = reason;
  notify();
}
export function closeInstallGuide() {
  guide = null;
  notify();
}

/** Opens the browser's install dialog. Resolves "accepted", "dismissed" or "unavailable". */
export async function promptInstall() {
  if (!deferredPrompt) return "unavailable";
  const prompt = deferredPrompt;
  deferredPrompt = null; // a prompt event can only be used once
  prompt.prompt();
  const { outcome } = await prompt.userChoice;
  if (outcome === "accepted") safeStorage("set", INSTALLED_KEY, "1");
  notify();
  return outcome;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Playing from the installed app (or, in a browser tab, the app was installed from here). */
export function isStandalone() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches || window.matchMedia?.("(display-mode: fullscreen)").matches || Boolean(navigator.standalone);
}
export const isInstalled = () => isStandalone() || safeStorage("get", INSTALLED_KEY) === "1";

/** iOS Safari has no install prompt: players use Share → Add to Home Screen. */
export function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** How this browser installs the app (see the top of this file). */
export function installMode() {
  if (typeof navigator === "undefined" || isInstalled()) return null;
  if (deferredPrompt) return "prompt";
  const ua = navigator.userAgent;
  // In-app browsers (Instagram, Facebook, TikTok…) can't install anything.
  if (/FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|; wv\)/i.test(ua)) return null;
  if (isIOS()) return "ios"; // Safari, and Chrome/Edge/Firefox on iOS 16.4+, all via the Share sheet
  if (/Macintosh/.test(ua) && /Version\/(\d+)/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) {
    return Number(ua.match(/Version\/(\d+)/)[1]) >= 17 ? "mac-safari" : null;
  }
  if (/Android/.test(ua) && /Firefox/.test(ua)) return "menu";
  return null; // Chrome-like browsers before their prompt arrives, desktop Firefox…
}

// ---- when to suggest installing -------------------------------------------------------
// Not on the first visit: once the player has finished a couple of duels, on
// the home screen, once per visit at most. "Not now" waits 3, then 7, then 21
// days; after a fourth, we stop asking (the home screen and Settings keep
// their install button).

const WAITS_DAYS = [3, 7, 21];
const DAY = 24 * 60 * 60 * 1000;

function askedState() {
  try {
    return JSON.parse(safeStorage("get", ASKED_KEY)) ?? { declined: 0, at: 0 };
  } catch {
    return { declined: 0, at: 0 };
  }
}

export function shouldSuggestInstall({ duelsPlayed }, now = Date.now()) {
  if (!installMode() || duelsPlayed < 2) return false;
  const { declined, at, done } = askedState();
  if (done || declined > WAITS_DAYS.length) return false;
  return !at || now - at >= WAITS_DAYS[Math.max(0, declined - 1)] * DAY;
}

/** Records the answer to the suggestion: "later" (wait, then ask again) or "never". */
export function rememberInstallAnswer(answer, now = Date.now()) {
  const state = askedState();
  safeStorage("set", ASKED_KEY, JSON.stringify(answer === "never" ? { ...state, done: true, at: now } : { declined: state.declined + 1, at: now }));
}
