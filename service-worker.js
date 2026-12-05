/* Elementide service worker — makes the game installable and playable offline.
 *
 * Strategies:
 *  - Page loads (navigations): network first, falling back to the cached copy
 *    of that page when offline. There are two pages: the game (play/) and the
 *    marketing landing page at the root, which installed apps never show — if
 *    nothing is cached for a page, the game is served.
 *    New deploys are picked up on the next visit.
 *  - Hashed build files (/static/…): cache first — their names change on
 *    every build, so a cached copy is never stale.
 *  - The manifest and icons: network first (revalidated past the HTTP
 *    cache), cache only when offline. The browser checks the manifest for
 *    a new launcher icon, so it must never be handed a stale copy.
 *  - Other same-origin files (card art) and Google Fonts: stale-while-
 *    revalidate — instant from cache, refreshed in the background.
 *  - version.json: never cached — it's how the app learns a new version is out.
 *
 * Updates: a new worker installs in the background and WAITS; the app shows an
 * "Update" button, which sends SKIP_WAITING, and reloads once it takes over.
 *
 * VERSION is stamped from package.json at build time (tools/stamp-build.mjs),
 * so every deploy gets fresh caches and the old ones are dropped.
 */
const VERSION = "v1.2.0"; // replaced with "v<package version>" in build/service-worker.js
const SHELL_CACHE = `ec-shell-${VERSION}`;
const ASSET_CACHE = `ec-assets-${VERSION}`;
const SCOPE = self.registration.scope; // e.g. https://host/ELEMENT-CLASH/
// The game lives at play/ (its page is the CRA build's index.html, moved there
// by tools/build-site.mjs); the root is the landing page.
const GAME_PAGE = new URL("play/", SCOPE).href;
const SHELL = ["play/", "./", "manifest.json", "favicon.ico", "logo.svg", "logo-small.svg", "logos/android/android-launchericon-192-192.png"].map((p) => new URL(p, SCOPE).href);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // cache: "reload" skips the HTTP cache, so a new worker never stores an old icon.
      .then((cache) => cache.addAll(SHELL.map((url) => new Request(url, { cache: "reload" }))))
  );
});

// The app's "Update" button: take over now instead of when every tab closes.
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      // (The game's own picture cache, ec-card-art, manages itself.)
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE && k !== "ec-card-art").map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

/** The cache key for a page: its folder (play/index.html → play/, the root → ./), without query or hash. */
function pageKey(url) {
  const u = new URL(url);
  u.search = "";
  u.hash = "";
  u.pathname = u.pathname.replace(/index\.html$/, "");
  return u.href;
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  const key = pageKey(request.url);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) cache.put(key, response.clone());
    return response;
  } catch {
    return (await cache.match(key)) || (await cache.match(GAME_PAGE)) || Response.error();
  }
}

// The manifest and icons (icon URLs carry ?v=<hash>; offline, any cached copy of the file will do).
const ICON_FILE = /\/(manifest\.json|favicon\.ico|logo(-small)?\.(svg|png)|logos\/.+)$/;

async function networkFirstAsset(request) {
  const cache = await caches.open(ASSET_CACHE);
  try {
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (
      (await cache.match(request, { ignoreSearch: true })) ||
      (await caches.match(request, { ignoreSearch: true })) ||
      Response.error()
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSET_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSET_CACHE);
  const hit = await cache.match(request);
  const refresh = fetch(request)
    .then((response) => {
      if (response.ok || response.type === "opaque") cache.put(request, response.clone());
      return response;
    })
    .catch(() => hit);
  return hit || refresh;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.pathname.endsWith("/version.json")) return; // straight to the network
  // Music streams in with range requests, which a cached copy can't answer: the browser's own cache handles it.
  if (url.pathname.includes("/music/")) return;

  if (request.mode === "navigate" && url.href.startsWith(SCOPE)) {
    event.respondWith(networkFirst(request));
  } else if (url.origin === self.location.origin && url.href.startsWith(SCOPE)) {
    if (url.pathname.includes("/static/")) event.respondWith(cacheFirst(request));
    else if (ICON_FILE.test(url.pathname)) event.respondWith(networkFirstAsset(request));
    else event.respondWith(staleWhileRevalidate(request));
  } else if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request));
  }
});
