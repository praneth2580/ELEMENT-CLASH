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

/** Like the AI, but also reads the AI's revealed intent and scores each line after that reply. */
function smartPlan(g) {
  const intent = g.aiPlan || [];
  const plans = [];
  const visit = (me, foe, uids) => {
    const a = foe.cloneForSimulation();
    const m = me.cloneForSimulation();
    a.startTurn();
    for (const uid of intent) {
      const i = a.hand.findIndex((c) => c.uid === uid);
      if (i >= 0 && canAfford(a.hand[i], a)) resolveCard(a.takeCard(i), a, m);
    }
    plans.push({ uids, score: evaluatePosition(m, a, DEFAULT_STYLE) + (foe.isDefeated() ? 1e6 : 0) });
    if (foe.isDefeated()) return;
    me.hand.forEach((c, i) => {
      if (!canAfford(c, me)) return;
      const m2 = me.cloneForSimulation();
      const f2 = foe.cloneForSimulation();
      resolveCard(m2.takeCard(i), m2, f2);
      visit(m2, f2, [...uids, c.uid]);
    });
  };
  visit(g.player.cloneForSimulation(), g.ai.cloneForSimulation(), []);
  return best(plans).uids;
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
