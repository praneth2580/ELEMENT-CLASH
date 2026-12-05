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

import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const PUBLIC = join(ROOT, "public");
const LOGO = pathToFileURL(join(PUBLIC, "logo.svg")).href;
const LOGO_SMALL = pathToFileURL(join(PUBLIC, "logo-small.svg")).href;
const BACKDROP = "#1f6fe0";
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
<link href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@800;900&display=block" rel="stylesheet">
<div style="position:relative;width:1200px;height:630px;overflow:hidden;box-sizing:border-box;display:flex;align-items:center;gap:70px;padding:0 90px;font-family:Nunito,system-ui,sans-serif;background:linear-gradient(180deg,#2b84f3 0%,#1f6fe0 45%,#1450c4 100%)">
  <div style="position:absolute;inset:0;background:radial-gradient(circle at 15% 20%,rgba(255,255,255,.08) 0 120px,transparent 121px),radial-gradient(circle at 88% 85%,rgba(255,255,255,.06) 0 160px,transparent 161px)"></div>
  <img src="${LOGO}" style="position:relative;flex:none;width:340px;height:340px;filter:drop-shadow(0 10px 0 rgba(11,27,69,.55))">
  <div style="position:relative">
    <span style="display:inline-block;padding:6px 18px;border:4px solid #0b1b45;border-radius:999px;background:#0e2356;color:#fac602;font-weight:900;font-size:22px;letter-spacing:.08em;text-transform:uppercase">Free elemental card battler</span>
    <div style="margin-top:18px;font:400 132px/0.95 'Lilita One',sans-serif;color:#fff;text-shadow:0 6px 0 #0b1b45,4px 4px 0 #0b1b45,-4px 4px 0 #0b1b45,4px -4px 0 #0b1b45,-4px -4px 0 #0b1b45,0 10px 0 #0b1b45">Elementide</div>
    <div style="margin-top:26px;max-width:620px;color:#d8e6ff;font-weight:800;font-size:31px;line-height:1.35">Duel with fire, water, earth and air. A story, voiced rivals and an endless Rift.</div>
    <div style="display:inline-block;margin-top:30px;padding:16px 30px;border:4px solid #0b1b45;border-radius:18px;background:#fac602;box-shadow:inset 0 -7px 0 #d48a00,inset 0 4px 0 rgba(255,255,255,.45),0 7px 0 #0b1b45;font:400 32px/1 'Lilita One',sans-serif;color:#fff;text-shadow:0 3px 0 #0b1b45;letter-spacing:.03em;text-transform:uppercase">Play free in your browser</div>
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
  for (const size of [192, 512]) jobs.push(() => render(emblem(size, size, { scale: 0.8, backdrop: true }), size, size, join(PUBLIC, `logos/maskable-${size}.png`)));
  jobs.push(() => render(emblem(1024, 1024), 1024, 1024, join(PUBLIC, "logo.png")));
  const favicons = [16, 32, 48].map((size) => ({ size, file: join(tmp, `favicon-${size}.png`) }));
  for (const f of favicons) jobs.push(() => render(emblem(f.size, f.size), f.size, f.size, f.file));
  jobs.push(() => render(OG, 1200, 630, join(PUBLIC, "og-image.png"), { settle: 4000 }));

  // One render first, so a missing Chrome fails fast.
  await jobs.shift()();
  await pool(jobs);
  writeFileSync(join(PUBLIC, "favicon.ico"), ico(favicons.map((f) => ({ size: f.size, data: readFileSync(f.file) }))));
  rmSync(tmp, { recursive: true, force: true });
  const version = stampIconUrls();
  console.log(`Stamped icon URLs in manifest.json, index.html and landing.html with ?v=${version}.`);
  console.log(`Built ${icons.length} icons, 2 maskable icons, logo.png, favicon.ico and og-image.png with ${chrome}.`);
}

// ---- cache busting ----------------------------------------------------------------
// Installed apps keep their launcher icon until the manifest points at NEW icon
// URLs, so every icon URL carries ?v=<hash of the emblem sources>. Re-running
// this script after changing the emblem changes the hash and the URLs.

const ICON_URL = /((?:logos\/[^"?]+|logo(?:-small)?\.(?:svg|png)|favicon\.ico))(?:\?v=[0-9a-f]+)?(?=")/g;

function stampIconUrls() {
  const hash = createHash("sha256");
  for (const f of ["logo.svg", "logo-small.svg"]) hash.update(readFileSync(join(PUBLIC, f)));
  const version = hash.digest("hex").slice(0, 8);
  const manifestPath = join(PUBLIC, "manifest.json");
  // Every icon in the manifest (app icons and shortcut icons; screenshots don't match).
  writeFileSync(manifestPath, readFileSync(manifestPath, "utf8").replace(ICON_URL, `$1?v=${version}`));
  const htmlPath = join(PUBLIC, "index.html");
  const html = readFileSync(htmlPath, "utf8").replace(
    /(href|src)="(%PUBLIC_URL%\/)((?:logos\/[^"?]+|logo(?:-small)?\.(?:svg|png)|favicon\.ico))(?:\?v=[0-9a-f]+)?"/g,
    `$1="$2$3?v=${version}"`
  );
  writeFileSync(htmlPath, html);
  // The landing page (public/landing.html) links the same icons, by relative URL.
  const landingPath = join(PUBLIC, "landing.html");
  const landing = readFileSync(landingPath, "utf8").replace(
    /(href|src)="((?:logos\/[^"?]+|logo(?:-small)?\.(?:svg|png)|favicon\.ico))(?:\?v=[0-9a-f]+)?"/g,
    `$1="$2?v=${version}"`
  );
  writeFileSync(landingPath, landing);
  return version;
}

main().catch((err) => {
  rmSync(tmp, { recursive: true, force: true });
  console.error(err.message);
  process.exit(1);
});
