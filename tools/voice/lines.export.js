// Writes tools/voice/lines.json: every line a character can say aloud, with the
// recorded voice it belongs to (voiceKeyFor) and the text to record. Lines
// that use the player's name are recorded without it, and matched at runtime
// by their template.
import fs from "fs";
import path from "path";
import { CHAPTERS } from "../../src/story/chapters";
import { OPPONENTS } from "../../src/scripts/opponents";
import { LINES } from "../../src/scripts/encounters";
import { MACHINE_SPECIES, VOICE_PROFILES, VOICE_SAMPLES, voiceKeyFor } from "../../src/audio/voice/profiles";

const isStageDirection = (text) => /^\s*\*.*\*\s*$/.test(text);

/** The text as recorded: the player's name taken out, with the punctuation around it. */
export function recordable(text) {
  return text
    .replace(/^\{name\}[.,!?]?\s*/, "")
    .replace(/,\s*\{name\}(?=[.,!?])/g, "")
    .replace(/\{name\}/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

test("export the lines", () => {
  const out = new Map();
  const add = (voice, text) => {
    if (typeof text !== "string" || !text.trim() || isStageDirection(text)) return;
    const key = `${voice}|${text}`;
    if (!out.has(key)) out.set(key, { key, voice, text, record: recordable(text), template: text.includes("{name}") });
  };

  // The story: [speaker, text, art?] wherever it appears (scenes, replies, duel intros).
  const walk = (x) => {
    if (Array.isArray(x) && typeof x[0] === "string" && typeof x[1] === "string" && x.length <= 3 && (VOICE_PROFILES[x[0]] || x[0] === "narrator")) add(voiceKeyFor(x[0]), x[1]);
    else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === "object") Object.values(x).forEach(walk);
  };
  walk(CHAPTERS);

  // The rivals' battle lines, and the Settings previews.
  for (const o of OPPONENTS) for (const list of Object.values(o.lines ?? {})) for (const t of [].concat(list)) add(voiceKeyFor(o.id), t);
  for (const [id, t] of Object.entries(VOICE_SAMPLES)) add(id, t);

  // Road foes by species — not beasts (they make noises) or machines (they keep a synthesised voice).
  for (const [kind, bySpecies] of Object.entries(LINES)) {
    if (kind === "beast") continue;
    for (const [species, events] of Object.entries(bySpecies)) {
      if (MACHINE_SPECIES.has(species)) continue;
      for (const list of Object.values(events)) for (const t of [].concat(list)) add(voiceKeyFor({ kind, species }), t);
    }
  }

  const lines = [...out.values()];
  fs.writeFileSync(path.join(__dirname, "lines.json"), JSON.stringify(lines, null, 1));
  const byVoice = lines.reduce((m, l) => ({ ...m, [l.voice]: (m[l.voice] ?? 0) + 1 }), {});
  console.log(lines.length, "lines", JSON.stringify(byVoice), lines.filter((l) => l.template).map((l) => l.record));
});
