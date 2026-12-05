// npm run deploy [major|minor|patch]   (default: minor)
//
// Releases the game to GitHub Pages with a new version number:
//   1. bumps package.json's version (1.4.0 → 2.0.0 major, → 1.5.0 minor, → 1.4.1 patch)
//   2. builds (postbuild stamps the version into the service worker and version.json)
//   3. publishes build/ to the gh-pages branch
//   4. commits the bump as "Release vX.Y.Z", tags it vX.Y.Z and pushes both
// Installed apps and open tabs then see the new version and offer "Update".
//
// The working tree must be clean (so the tag matches what was published);
// pass --force to deploy anyway.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LEVELS = ["major", "minor", "patch"];
const args = process.argv.slice(2);
const force = args.includes("--force");
const level = args.find((a) => !a.startsWith("--")) ?? "minor";

// On Windows npm and npx are .cmd scripts, which Node only starts through a
// shell — so run those through one, quoting any argument with spaces.
const viaShell = (cmd) => process.platform === "win32" && (cmd === "npm" || cmd === "npx");
const quote = (a) => (/[\s"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);
const run = (cmd, cmdArgs, opts = {}) =>
  viaShell(cmd)
    ? execFileSync(cmd, cmdArgs.map(quote), { cwd: ROOT, stdio: "inherit", shell: true, ...opts })
    : execFileSync(cmd, cmdArgs, { cwd: ROOT, stdio: "inherit", ...opts });
const out = (cmd, cmdArgs) => execFileSync(cmd, cmdArgs, { cwd: ROOT, encoding: "utf8" }).trim();
const version = () => JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
const fail = (msg) => {
  console.error(`\n✖ ${msg}`);
  process.exit(1);
};

if (!LEVELS.includes(level)) fail(`Unknown version level "${level}". Use one of: ${LEVELS.join(", ")} (default minor).`);

const dirty = out("git", ["status", "--porcelain"]);
if (dirty && !force) fail(`Uncommitted changes — commit them first so the release tag matches what's published (or pass --force):\n${dirty}`);

const from = version();
run("npm", ["version", level, "--no-git-tag-version"], { stdio: "ignore" });
const to = version();
console.log(`\n▶ Releasing ${from} → ${to} (${level})\n`);

const undoBump = () => run("git", ["checkout", "--", "package.json", "package-lock.json"]);
try {
  run("npm", ["run", "build"]);
  run("npx", ["--no-install", "gh-pages", "-d", "build", "-m", `Deploy v${to}`]);
} catch {
  undoBump();
  fail(`Deploy failed — version left at ${from}.`);
}

try {
  run("git", ["add", "package.json", "package-lock.json"]);
  run("git", ["commit", "-m", `Release v${to}`]);
  run("git", ["tag", `v${to}`]);
  const branch = out("git", ["rev-parse", "--abbrev-ref", "HEAD"]);
  run("git", ["push", "origin", branch]);
  run("git", ["push", "origin", `v${to}`]);
} catch {
  console.warn(`\n⚠ Published v${to}, but committing, tagging or pushing the release failed — finish that by hand.`);
  process.exit(0);
}
console.log(`\n✔ v${to} is live. Open apps will offer "Update".`);
