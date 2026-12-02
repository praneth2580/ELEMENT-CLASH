// Installable-app (PWA) support: registers the service worker in production
// builds and keeps the browser's install prompt so the UI can offer an
// "Install app" button. The prompt event can fire before React mounts, so it
// is captured here at startup.

let deferredPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

export function initPwa() {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // we show our own button instead of the mini-infobar
    deferredPrompt = event;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
  if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register(`${process.env.PUBLIC_URL}/service-worker.js`).catch(() => {
        // Offline support is optional; the game works without it.
      });
    });
  }
}

export const canInstall = () => Boolean(deferredPrompt);

export async function promptInstall() {
  if (!deferredPrompt) return "unavailable";
  const prompt = deferredPrompt;
  deferredPrompt = null;
  prompt.prompt();
  const { outcome } = await prompt.userChoice;
  notify();
  return outcome; // "accepted" | "dismissed"
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isStandalone() {
  return (typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches) || Boolean(navigator.standalone);
}

/** iOS Safari has no install prompt: players use Share → Add to Home Screen. */
export function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
