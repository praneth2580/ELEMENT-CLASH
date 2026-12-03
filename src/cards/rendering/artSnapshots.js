// Card art as pictures, for long card grids.
//
// A card's illustration is ~250 SVG elements (gradients, masks, filters,
// textures). Drawing one is fine; scrolling a grid that builds them a dozen at a
// time was not — every new card cost the page tens of milliseconds of styling,
// layout and painting on a phone. In grids the art is shown as a picture
// instead, made once per card and reused, like a phone app's image cache:
//
//   1. render the SVG with React into a detached element (never in the page,
//      so no page styling or layout happens),
//   2. inline the PNG textures and subjects it links to (a picture can't load
//      outside files),
//   3. draw it to a canvas and keep the result as a WebP (or the SVG itself if
//      the canvas can't be read back),
//   4. save it in the browser's cache, so later visits skip steps 1–3. Saved
//      pictures belong to one build of the game; a new build draws afresh.
//
// Pictures asked for by cards on screen are made first, newest request first
// (so a fast scroll doesn't wait on cards already gone by), one per frame.
// Prefetched ones (the rest of a grid) are made when the browser is idle.

import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

export const snapshotsSupported =
  typeof window !== "undefined" && typeof createImageBitmap === "function" && typeof HTMLCanvasElement !== "undefined" && "toBlob" in HTMLCanvasElement.prototype;

// The art's viewBox is 200×150. In a grid card its window is ~130 CSS pixels
// wide, so draw at 0.7× the screen's pixel density: as sharp as the card
// shows it, and no bigger — drawing time grows with the pixels (on a phone a
// picture takes ~25ms; at the old full size, three times that). A full-art
// card's art fills the whole card, cropped from the sides: it needs twice that.
const DENSITY = snapshotsSupported ? Math.min(3, Math.max(1, window.devicePixelRatio || 1)) : 1;
const sizeFor = (tall) => {
  const scale = Math.max(1, DENSITY * (tall ? 1.4 : 0.7));
  return { width: Math.round(200 * scale), height: Math.round(150 * scale) };
};

const urls = new Map(); // art key → object URL (null: couldn't be drawn)
const pending = new Map(); // art key → job, for cards on screen; newest last
const background = new Map(); // art key → job, prefetched; first in first out
const listeners = new Set();
let working = false;

export const snapshotUrl = (key) => urls.get(key);

export function subscribeSnapshots(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** A picture of the art `render()` draws, for a card on screen; listeners hear when it's ready. */
export function requestSnapshot(key, render, { tall = false } = {}) {
  if (!snapshotsSupported || urls.has(key)) return;
  pending.delete(key); // re-queue as the newest
  pending.set(key, { render, tall });
  start();
}

/** Pictures to make in idle time, ahead of being scrolled to. `jobs`: [{ key, render, tall }]. */
export function prefetchSnapshots(jobs) {
  if (!snapshotsSupported) return;
  for (const { key, render, tall = false } of jobs) if (!urls.has(key) && !background.has(key)) background.set(key, { render, tall });
  start();
}

function start() {
  if (working) return;
  working = true;
  setTimeout(work, 0);
}

async function work() {
  for (;;) {
    let key;
    let job;
    if (pending.size) {
      [key, job] = [...pending].pop();
      pending.delete(key);
    } else if (background.size) {
      await idle();
      if (pending.size) continue; // a card scrolled into view meanwhile: it goes first
      [key, job] = background.entries().next().value;
    } else break;
    background.delete(key);
    if (urls.has(key)) continue;
    const size = sizeFor(job.tall);
    let url = await stored(key, size);
    if (url === undefined) {
      try {
        const blob = await snapshot(job.render, size);
        url = URL.createObjectURL(blob);
        store(key, size, blob);
      } catch {
        url = null; // shown live instead
      }
      urls.set(key, url);
      listeners.forEach((fn) => fn());
      await nextFrame(); // let the page draw between pictures
    } else {
      urls.set(key, url);
      listeners.forEach((fn) => fn());
    }
  }
  working = false;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
const idle = () =>
  new Promise((resolve) => (window.requestIdleCallback ? window.requestIdleCallback(resolve, { timeout: 1500 }) : setTimeout(resolve, 120)));

// ---- the saved pictures ---------------------------------------------------------------

const CACHE = "ec-card-art";
// The build: the hashed name of the game's script (none while developing — nothing is saved).
const BUILD = typeof document !== "undefined" ? document.querySelector('script[src*="/static/js/main."]')?.src.match(/main\.(\w+)\.js/)?.[1] : null;
const persistent = Boolean(BUILD && snapshotsSupported && window.caches);
let cachePromise = null;

function openCache() {
  if (!cachePromise) {
    cachePromise = caches.open(CACHE).then((cache) => {
      // Pictures from older builds are dropped (in the background).
      cache.keys().then((requests) => requests.forEach((r) => !r.url.includes(`/${BUILD}/`) && cache.delete(r)));
      return cache;
    });
    cachePromise.catch(() => {});
  }
  return cachePromise;
}

function hash(text, seed) {
  let h = seed;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
const address = (key, { width }) => new URL(`__card-art/${BUILD}/${hash(key, 2166136261)}${hash(key, 374761393)}-${width}`, document.baseURI).href;

/** The saved picture's object URL, or undefined. */
async function stored(key, size) {
  if (!persistent) return undefined;
  try {
    const hit = await (await openCache()).match(address(key, size));
    return hit ? URL.createObjectURL(await hit.blob()) : undefined;
  } catch {
    return undefined;
  }
}

function store(key, size, blob) {
  if (!persistent) return;
  openCache()
    .then((cache) => cache.put(address(key, size), new Response(blob, { headers: { "Content-Type": blob.type } })))
    .catch(() => {}); // e.g. storage full: the picture is simply made again next time
}

// ---- one picture ------------------------------------------------------------------

// Each picture carries its own copies of the textures and subjects, and the
// browser reads them all again for every picture — so they're made small first:
// re-encoded once as WebP (a fraction of the PNG's size).
const dataUrls = new Map(); // file URL → promise of a data: URL

const readAsDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

async function shrink(blob) {
  try {
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    bitmap.close?.();
    const webp = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.8));
    return webp && webp.type === "image/webp" && webp.size < blob.size ? webp : blob;
  } catch {
    return blob;
  }
}

function inline(href) {
  if (!dataUrls.has(href)) {
    dataUrls.set(
      href,
      fetch(href)
        .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(res.statusText))))
        .then(shrink)
        .then(readAsDataUrl)
    );
  }
  return dataUrls.get(href);
}

/** The art drawn to a picture (a Blob). */
async function snapshot(render, { width, height }) {
  // 1. The SVG, rendered off the page.
  const host = document.createElement("div");
  const root = createRoot(host);
  flushSync(() => root.render(render()));
  const svg = host.querySelector("svg");
  if (!svg) {
    root.unmount();
    throw new Error("no art");
  }
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  svg.setAttribute("width", width);
  svg.setAttribute("height", height);
  svg.removeAttribute("class");

  // 2. Linked images inlined.
  const images = [...svg.querySelectorAll("image")];
  const hrefs = await Promise.all(images.map((image) => image.getAttribute("href")).map((href) => (href && !href.startsWith("data:") ? inline(href) : href)));
  images.forEach((image, i) => hrefs[i] && image.setAttribute("href", hrefs[i]));
  const markup = new XMLSerializer().serializeToString(svg);
  root.unmount();
  const svgBlob = new Blob([markup], { type: "image/svg+xml;charset=utf-8" });

  // 3. Drawn to a bitmap.
  const svgUrl = URL.createObjectURL(svgBlob);
  try {
    const img = new Image();
    img.src = svgUrl;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(img, 0, 0, width, height);
    const blob = await new Promise((resolve) => {
      try {
        canvas.toBlob(resolve, "image/webp", 0.86);
      } catch {
        resolve(null); // a browser that won't read an SVG back from a canvas
      }
    });
    return blob ?? svgBlob;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
