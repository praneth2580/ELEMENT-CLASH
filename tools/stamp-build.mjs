// Runs after every production build (npm "postbuild"): stamps the app version
// from package.json into the build.
//   build/service-worker.js  const VERSION = "v<version>"  → fresh caches per release
//   build/version.json       { "version", "builtAt" }      → the app polls it to offer updates
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BUILD = join(ROOT, "build");
const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));

const swPath = join(BUILD, "service-worker.js");
const sw = readFileSync(swPath, "utf8");
const stamped = sw.replace(/const VERSION = "[^"]*";/, `const VERSION = "v${version}";`);
if (stamped === sw) throw new Error("stamp-build: no `const VERSION = \"…\";` line found in build/service-worker.js");
writeFileSync(swPath, stamped);

writeFileSync(join(BUILD, "version.json"), JSON.stringify({ version, builtAt: new Date().toISOString() }, null, 2) + "\n");
console.log(`Stamped build with version ${version}.`);
