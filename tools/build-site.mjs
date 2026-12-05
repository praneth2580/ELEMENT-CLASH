// Runs after every production build (npm "postbuild", after stamp-build):
// lays the site out as two pages.
//
//   build/index.html        the marketing landing page (from public/landing.html),
//                           with %SITE_URL% filled in from REACT_APP_SITE_URL
//   build/play/index.html   the game (CRA's index.html; its assets use absolute
//                           /ELEMENT-CLASH/… URLs, so it works from play/ unchanged)
//   build/sitemap.xml       the landing page, dated today
//
// Installed apps start at play/ (manifest start_url) and the landing page sends
// installed apps and old #/ game links on to play/, so it never shows in the game.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BUILD = join(ROOT, "build");

function siteUrl() {
  if (process.env.REACT_APP_SITE_URL) return process.env.REACT_APP_SITE_URL;
  for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
    const path = join(ROOT, file);
    if (!existsSync(path)) continue;
    const match = readFileSync(path, "utf8").match(/^\s*REACT_APP_SITE_URL\s*=\s*(.+?)\s*$/m);
    if (match) return match[1].replace(/^["']|["']$/g, "");
  }
  throw new Error("build-site: REACT_APP_SITE_URL is not set (see .env)");
}

const url = siteUrl().replace(/\/+$/, "");
const landingSrc = join(BUILD, "landing.html");
const gameSrc = join(BUILD, "index.html");
if (!existsSync(landingSrc)) throw new Error("build-site: build/landing.html is missing (public/landing.html)");

// The game → play/
mkdirSync(join(BUILD, "play"), { recursive: true });
renameSync(gameSrc, join(BUILD, "play", "index.html"));

// The landing page → the root
const landing = readFileSync(landingSrc, "utf8").replaceAll("%SITE_URL%", url);
if (landing.includes("%SITE_URL%")) throw new Error("build-site: unfilled %SITE_URL% in the landing page");
writeFileSync(gameSrc, landing);
rmSync(landingSrc);

// The sitemap: just the landing page (the game is noindex; its screens live after the #).
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(BUILD, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${url}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`
);
console.log(`Site laid out: landing page at ${url}/, game at ${url}/play/.`);
