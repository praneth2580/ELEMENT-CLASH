// Builds every icon and image from the vector emblem:
//
//   public/logo.svg        the emblem (sizes above 48px)
//   public/logo-small.svg  the pared-down emblem (48px and below)
//
// and writes:
//   public/logos/**         every icon listed in public/logos/icons.json
//                           (Android, iOS, Windows tiles and splash screens)
//   public/logos/maskable-{192,512}.png   full-bleed icons for Android's adaptive shapes
//   public/logo.png         the emblem at 1024px
//   public/favicon.ico      16, 32 and 48px in one file
//   public/og-image.png     1200×630 preview for links shared on social media and chats
//
// Rendering is done by headless Chrome (set CHROME=/path/to/chrome if it isn't
// on the PATH as google-chrome or chromium). Run: npm run icons
// (or `npm run icons -- og` for just the social preview).

import { execFile } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PUBLIC = join(ROOT, "public");
const LOGO = pathToFileURL(join(PUBLIC, "logo.svg")).href;
const LOGO_SMALL = pathToFileURL(join(PUBLIC, "logo-small.svg")).href;
const BACKDROP = "radial-gradient(circle at 50% 40%, #1a2030, #090b10 75%)";
const tmp = mkdtempSync(join(tmpdir(), "ec-icons-"));

// ---- rendering ------------------------------------------------------------------

const CHROMES = [process.env.CHROME, "google-chrome", "google-chrome-stable", "chromium", "chromium-browser"].filter(Boolean);
let chrome = null;

function run(bin, args) {
  return new Promise((ok, fail) => execFile(bin, args, { timeout: 60000 }, (err) => (err ? fail(err) : ok())));
}

/** Renders an HTML page of width×height to a PNG (transparent where the page is). */
async function render(html, width, height, out, { settle = 0 } = {}) {
  const page = join(tmp, `${Math.random().toString(36).slice(2)}.html`);
  writeFileSync(page, `<!doctype html><html><body style="margin:0;width:${width}px;height:${height}px;overflow:hidden;background:transparent">${html}</body></html>`);
  const args = [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--default-background-color=00000000",
    `--window-size=${width},${height}`,
    `--screenshot=${out}`,
    ...(settle ? [`--virtual-time-budget=${settle}`] : []),
    pathToFileURL(page).href,
  ];
  if (!chrome) {
    for (const bin of CHROMES) {
      try {
        await run(bin, args);
        chrome = bin;
        return;
      } catch {
        // try the next one
      }
    }
    throw new Error("Headless Chrome not found: set CHROME=/path/to/chrome");
  }
  await run(chrome, args);
}

/** The emblem on a canvas: `scale` of the shorter side, optionally on the dark backdrop. */
function emblem(width, height, { scale = 1, backdrop = false } = {}) {
  const side = Math.round(Math.min(width, height) * scale);
  const src = Math.min(width, height) <= 48 ? LOGO_SMALL : LOGO;
  return `<div style="width:${width}px;height:${height}px;display:flex;align-items:center;justify-content:center;${backdrop ? `background:${BACKDROP}` : ""}">
    <img src="${src}" style="width:${side}px;height:${side}px;display:block">
  </div>`;
}

/** How each kind of icon is framed. */
function framing(src, w, h) {
  if (src.startsWith("ios/")) return { scale: 0.9, backdrop: true }; // iOS fills transparency with black: use our own backdrop
  if (/SplashScreen|Wide310x150/.test(src)) return { scale: 0.78 };
  if (/LargeTile|Square150x150|SmallTile/.test(src)) return { scale: 0.8 };
  return { scale: w <= 48 ? 1 : 0.96 };
}

// ---- the social preview ----------------------------------------------------------

const OG = `
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&family=Inter:wght@500;600&display=block" rel="stylesheet">
<div style="position:relative;width:1200px;height:630px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#e8e4d8;
  background:radial-gradient(ellipse 70% 90% at 28% 50%, rgba(212,171,74,.18), transparent 60%), radial-gradient(circle at 80% 20%, #1b2232, #090b10 70%)">
  <div style="position:absolute;inset:18px;border:2px solid rgba(212,171,74,.45);border-radius:18px"></div>
  <div style="position:absolute;inset:26px;border:1px solid rgba(212,171,74,.18);border-radius:12px"></div>
  <img src="${LOGO}" style="position:absolute;left:70px;top:95px;width:440px;height:440px;filter:drop-shadow(0 20px 40px rgba(0,0,0,.7))">
  <div style="position:absolute;left:570px;top:118px;right:56px">
    <div style="font:600 18px Inter,sans-serif;letter-spacing:.22em;white-space:nowrap;text-transform:uppercase;color:#d4ab4a">A card duel of the four elements</div>
    <div style="margin-top:18px;font:800 92px/0.95 Cinzel,Georgia,serif;letter-spacing:.04em;text-transform:uppercase">
      <span style="background:linear-gradient(180deg,#f1f5f9,#94a3b8);-webkit-background-clip:text;color:transparent">Element</span><br>
      <span style="background:linear-gradient(180deg,#fef3c7,#d4ab4a);-webkit-background-clip:text;color:transparent">Clash</span>
    </div>
    <div style="margin-top:28px;height:4px;width:360px;border-radius:2px;background:linear-gradient(90deg,#f97316,#a5f3fc,#38bdf8,#84cc16)"></div>
    <div style="margin-top:24px;font:500 25px/1.45 Inter,sans-serif;color:#cbd5e1">Chain fire, water, earth and air into combos. A story campaign, rival duels and an endless Rift.</div>
    <div style="margin-top:18px;font:600 22px Inter,sans-serif;color:#fcd34d">Free · Plays in your browser</div>
  </div>
</div>`;

// ---- favicon.ico (PNG images inside an ICO container) -------------------------------

function ico(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // icon
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, data } of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4); // planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(e);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

// ---- build ----------------------------------------------------------------------

async function pool(jobs, size = 6) {
  let next = 0;
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < jobs.length) await jobs[next++]();
    })
  );
}

async function main() {
  if (process.argv.includes("og")) {
    await render(OG, 1200, 630, join(PUBLIC, "og-image.png"), { settle: 4000 });
    console.log("Built og-image.png");
    return;
  }
  const { icons } = JSON.parse(readFileSync(join(PUBLIC, "logos/icons.json"), "utf8"));
  const jobs = icons.map(({ src, sizes }) => async () => {
    const [w, h] = sizes.split("x").map(Number);
    const out = join(PUBLIC, "logos", src);
    mkdirSync(dirname(out), { recursive: true });
    await render(emblem(w, h, framing(src, w, h)), w, h, out);
  });
  // Maskable: Android may crop to a circle, squircle or square — keep the emblem in the safe zone.
  for (const size of [192, 512]) jobs.push(() => render(emblem(size, size, { scale: 0.74, backdrop: true }), size, size, join(PUBLIC, `logos/maskable-${size}.png`)));
  jobs.push(() => render(emblem(1024, 1024), 1024, 1024, join(PUBLIC, "logo.png")));
  const favicons = [16, 32, 48].map((size) => ({ size, file: join(tmp, `favicon-${size}.png`) }));
  for (const f of favicons) jobs.push(() => render(emblem(f.size, f.size), f.size, f.size, f.file));
  jobs.push(() => render(OG, 1200, 630, join(PUBLIC, "og-image.png"), { settle: 4000 }));

  // One render first, so a missing Chrome fails fast.
  await jobs.shift()();
  await pool(jobs);
  writeFileSync(join(PUBLIC, "favicon.ico"), ico(favicons.map((f) => ({ size: f.size, data: readFileSync(f.file) }))));
  rmSync(tmp, { recursive: true, force: true });
  console.log(`Built ${icons.length} icons, 2 maskable icons, logo.png, favicon.ico and og-image.png with ${chrome}.`);
}

main().catch((err) => {
  rmSync(tmp, { recursive: true, force: true });
  console.error(err.message);
  process.exit(1);
});
