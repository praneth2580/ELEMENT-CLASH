// Bot players for the balance simulations.

import GameEngine from "../../src/scripts/GameEngine";
import { enumeratePlans, evaluatePosition, DEFAULT_STYLE } from "../../src/scripts/Ai";
import { canAfford, resolveCard } from "../../src/scripts/rules";

const best = (plans) => plans.reduce((a, b) => (b.score > a.score ? b : a));

/** Plays the given card uids in order; returns how many were played. */
function playUids(g, uids) {
  let plays = 0;
  for (const uid of uids) {
    const i = g.player.hand.findIndex((c) => c.uid === uid);
    if (i >= 0 && g.playerPlay(i)) plays++;
    if (g.winner) break;
  }
  return plays;
}

/** Looks one turn ahead: tries its best few lines and keeps the one that holds up best after the AI's best reply. */
function smartPlan(g) {
  const candidates = enumeratePlans(g.player, g.ai, DEFAULT_STYLE)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  let pick = null;
  for (const plan of candidates) {
    const m = g.player.cloneForSimulation();
    const a = g.ai.cloneForSimulation();
    for (const uid of plan.uids) {
      const i = m.hand.findIndex((c) => c.uid === uid);
      if (i >= 0 && canAfford(m.hand[i], m)) resolveCard(m.takeCard(i), m, a);
    }
    let score;
    if (a.isDefeated()) score = 1e6;
    else {
      a.startTurn();
      const reply = best(enumeratePlans(a, m, DEFAULT_STYLE)).uids;
      for (const uid of reply) {
        const i = a.hand.findIndex((c) => c.uid === uid);
        if (i >= 0 && canAfford(a.hand[i], a)) resolveCard(a.takeCard(i), a, m);
      }
      score = evaluatePosition(m, a, DEFAULT_STYLE);
    }
    if (!pick || score > pick.score) pick = { uids: plan.uids, score };
  }
  return pick ? pick.uids : [];
}

/** Plays random affordable cards until none are left. */
function randomTurn(g) {
  let plays = 0;
  for (;;) {
    const options = g.player.hand.map((c, i) => ({ c, i })).filter((o) => canAfford(o.c, g.player));
    if (!options.length || g.winner) return plays;
    g.playerPlay(options[Math.floor(Math.random() * options.length)].i);
    plays++;
  }
}

export const POLICIES = {
  smart: (g) => playUids(g, smartPlan(g)),
  greedy: (g) => playUids(g, best(enumeratePlans(g.player, g.ai, DEFAULT_STYLE)).uids),
  random: randomTurn,
};

/** Runs one duel to the end with the given player policy. */
export function playDuel(config, policy = "greedy") {
  const g = new GameEngine(config);
  const stats = { plays: 0, turns: 0 };
  let guard = 0;
  while (!g.winner && guard++ < 500) {
    if (g.turn === "player") {
      stats.plays += POLICIES[policy](g);
      stats.turns++;
      if (!g.winner) g.playerEndTurn();
    } else g.aiPlay();
  }
  return {
    winner: g.winner,
    won: g.winner === "Player",
    result: g.winner === "Player" ? "win" : g.winner === "AI" ? "loss" : "draw",
    rounds: g.round,
    hpLeft: g.player.HP,
    winnerHP: g.winner === "Player" ? g.player.HP : g.ai.HP,
    synergies: g.log.filter((l) => l.text.includes("🌀")).length,
    fatigue: g.log.some((l) => l.text.includes("Fatigue")),
    ...stats,
  };
}

export const pct = (n, total) => `${((100 * n) / Math.max(1, total)).toFixed(0)}%`;
export const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
