// Bot players for the balance simulations.

import GameEngine from "../../src/scripts/GameEngine";
import { chooseAscension, enumeratePlans, evaluatePosition, simulate, DEFAULT_STYLE } from "../../src/scripts/Ai";
import { canAfford, resolveCard } from "../../src/scripts/rules";
import { canAscend } from "../../src/scripts/burst";

const best = (plans) => plans.reduce((a, b) => (b.score > a.score ? b : a));

/** Plays the given steps ({ uid, target }) in order, ascending a card the moment it can (then stops: the hand changed). */
function playSteps(g, steps) {
  let plays = 0;
  for (const { uid, target } of steps) {
    const i = g.player.hand.findIndex((c) => c.uid === uid);
    if (i >= 0 && g.playerPlay(i, { target })) plays++;
    if (g.winner) break;
    if (canAscend(g.player, g.ai)) {
      g.playerAscend(chooseAscension(g.player, g.ai));
      return { plays, burst: true };
    }
  }
  return { plays, burst: false };
}

/** Bots ascend their best card as soon as the meter is primed and sealed. */
function burstIfReady(g) {
  if (!g.winner && canAscend(g.player, g.ai)) g.playerAscend(chooseAscension(g.player, g.ai));
}

/** Plays a turn: the plan `plan(g)` returns, ascending whenever it can (and planning again after). */
const withBurst = (plan) => (g) => {
  let plays = 0;
  for (let pass = 0; pass < 5 && !g.winner; pass++) {
    burstIfReady(g);
    const steps = g.winner ? [] : plan(g);
    if (!steps.length) break;
    const done = playSteps(g, steps);
    plays += done.plays;
    if (!done.burst) break;
  }
  burstIfReady(g);
  return plays;
};

function applySteps(me, foe, steps) {
  for (const { uid, target } of steps) {
    const i = me.hand.findIndex((c) => c.uid === uid);
    if (i >= 0 && canAfford(me.hand[i], me)) resolveCard(me.takeCard(i), me, foe, { target });
  }
}

/** Looks one turn ahead: tries its best few lines and keeps the one that holds up best after the AI's best reply. */
function smartPlan(g) {
  const candidates = enumeratePlans(g.player, g.ai, DEFAULT_STYLE)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  let pick = null;
  for (const plan of candidates) {
    const [m, a] = simulate(g.player, g.ai);
    applySteps(m, a, plan.steps);
    let score;
    if (a.isDefeated()) score = 1e6;
    else {
      a.startTurn();
      applySteps(a, m, best(enumeratePlans(a, m, DEFAULT_STYLE)).steps);
      score = evaluatePosition(m, a, DEFAULT_STYLE);
    }
    if (!pick || score > pick.score) pick = { steps: plan.steps, score };
  }
  return pick ? pick.steps : [];
}

/** Plays random affordable cards until none are left. */
function randomTurn(g) {
  burstIfReady(g);
  let plays = 0;
  for (;;) {
    const options = g.player.hand.map((c, i) => ({ c, i })).filter((o) => canAfford(o.c, g.player));
    if (!options.length || g.winner) {
      burstIfReady(g);
      return plays;
    }
    g.playerPlay(options[Math.floor(Math.random() * options.length)].i);
    plays++;
  }
}

export const POLICIES = {
  smart: withBurst(smartPlan),
  greedy: withBurst((g) => best(enumeratePlans(g.player, g.ai, DEFAULT_STYLE)).steps),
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
    bursts: g.log.filter((l) => l.text.includes(" ascends ")).length,
    fatigue: g.log.some((l) => l.text.includes("Fatigue")),
    ...stats,
  };
}

export const pct = (n, total) => `${((100 * n) / Math.max(1, total)).toFixed(0)}%`;
export const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
