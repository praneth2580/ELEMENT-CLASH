// Balance reports. See jest.config.js for how to run them.

import { createProfile } from "../../src/scripts/progression";
import { buildThemedDeck } from "../../src/scripts/deckRules";
import { buildOpponentDeck, getOpponent } from "../../src/scripts/opponents";
import { startRun, recordRiftDuel, chooseBoon, riftFoe } from "../../src/scripts/rift";
import { storyFoe, storyTraits } from "../../src/scripts/story";
import { boonTraits } from "../../src/scripts/traits";
import { CHAPTERS } from "../../src/story/chapters";
import { avg, pct, playDuel } from "./bots";

const N = Number(process.env.N || 400);
const starterDeck = () => createProfile().decks[0].cards;
const report = (title, lines) => console.log([`== ${title} ==`, ...lines].join("\n"));

test("duel: bot policies vs Nyx with random themed decks", () => {
  const lines = [];
  for (const policy of ["smart", "greedy", "random"]) {
    const runs = Array.from({ length: N }, () => {
      const deck = buildThemedDeck();
      return playDuel({ opponent: "nyx", playerDeck: deck, createAiDeck: () => buildThemedDeck() }, policy);
    });
    const hist = {};
    runs.forEach((r) => (hist[r.rounds] = (hist[r.rounds] || 0) + 1));
    lines.push(
      `${policy.padEnd(6)} win ${pct(runs.filter((r) => r.won).length, N)}  draw ${pct(runs.filter((r) => r.winner === "draw").length, N)}` +
        `  rounds ${avg(runs.map((r) => r.rounds)).toFixed(1)}  winner HP ${avg(runs.map((r) => r.winnerHP)).toFixed(0)}` +
        `  cards/turn ${(avg(runs.map((r) => r.plays)) / avg(runs.map((r) => r.turns))).toFixed(2)}` +
        `  ascensions ${avg(runs.map((r) => r.bursts)).toFixed(1)}  fatigue ${pct(runs.filter((r) => r.fatigue).length, N)}`,
      `       rounds ${JSON.stringify(hist)}`
    );
  }
  report("Duel balance (greedy ≈ the AI; expect ~50%)", lines);
});

test("ladder: starter deck vs rivals and Rift foes", () => {
  const deck = starterDeck();
  const foes = [
    ["pip", () => getOpponent("pip")],
    ["mara", () => getOpponent("mara")],
    ["wild-4", () => getOpponent("wild-4")],
    ["rift d1", (i) => riftFoe(500 + i, 1)],
    ["rift d5", (i) => riftFoe(500 + i, 5)],
    ["rift d10", (i) => riftFoe(500 + i, 10)],
  ];
  const lines = foes.map(([name, make]) => {
    const runs = Array.from({ length: Math.min(N, 60) }, (_, i) => {
      const opponent = make(i);
      return playDuel({ opponent, playerDeck: deck, createAiDeck: () => buildOpponentDeck(opponent, deck) });
    });
    const wins = runs.filter((r) => r.won);
    return `${name.padEnd(9)} win ${pct(wins.length, runs.length).padStart(4)}  HP left on win ${avg(wins.map((r) => r.hpLeft)).toFixed(0)}`;
  });
  report("Ladder (greedy bot, starter deck)", lines);
});

test("rift: depth reached by a greedy bot with random boons", () => {
  const depths = [];
  for (let r = 0; r < Number(process.env.RUNS || 30); r++) {
    let profile = createProfile();
    const deck = profile.decks[0].cards;
    profile = startRun(profile, profile.decks[0].id, 1000 + r);
    for (;;) {
      const run = profile.rift.current;
      const opponent = riftFoe(run.seed, run.depth);
      const duel = playDuel({ opponent, playerDeck: deck, createAiDeck: () => buildOpponentDeck(opponent, deck), playerTraits: boonTraits(run.boons), playerHP: run.hp });
      const res = recordRiftDuel(profile, { result: duel.result, hpLeft: duel.hpLeft });
      profile = res.profile;
      if (res.reward.runOver) {
        depths.push(res.reward.summary.cleared);
        break;
      }
      const offer = profile.rift.current.offer;
      profile = chooseBoon(profile, offer[Math.floor(Math.random() * offer.length)]);
    }
  }
  depths.sort((a, b) => a - b);
  report("Rift depth (target median 3–4)", [
    `median ${depths[Math.floor(depths.length / 2)]}  mean ${avg(depths).toFixed(1)}  max ${depths[depths.length - 1]}`,
    `depths ${JSON.stringify(depths)}`,
  ]);
});

// Power scaling targets for a greedy bot with only the starter deck (players
// with packs and upgrades do better): power 1 ≈ 85%+, 2 ≈ 75%, 3 ≈ 60%, 4 ≈ 50%, 5 ≈ 40%.
const POWER_TARGET = { 1: "85%+", 2: "~75%", 3: "~60%", 4: "~50%", 5: "~40%" };

test("story: every story duel with the starter deck, at its battlefield, with allies where the story gives them", () => {
  const deck = starterDeck();
  const lines = [];
  for (const flags of [{ ally: "mara", zephyra: "spared" }, { ally: "ignis", zephyra: "captured" }]) {
    lines.push(`-- ally ${flags.ally}, Zephyra ${flags.zephyra}`);
    CHAPTERS.forEach((chapter) => {
      chapter.beats.forEach((beat, index) => {
        if (beat.type !== "duel" || !Object.entries(beat.when ?? {}).every(([k, v]) => flags[k] === v)) return;
        const opponent = storyFoe(beat, chapter.id, index);
        const runs = Array.from({ length: Math.min(N, 80) }, () =>
          playDuel({ opponent, playerDeck: deck, createAiDeck: () => buildOpponentDeck(opponent, deck), playerTraits: storyTraits(beat, flags), arena: beat.arena })
        );
        lines.push(
          `${chapter.id.padEnd(6)} p${beat.power} ${opponent.name.padEnd(26)} ${String(beat.arena).padEnd(10)} win ${pct(runs.filter((r) => r.won).length, runs.length).padStart(4)}  (target ${POWER_TARGET[beat.power]})`
        );
      });
    });
  }
  report("Story duels (greedy bot, starter deck)", lines);
});
