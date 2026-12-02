import React from "react";
import Card from "../components/Card";
import { BattleLog, ElementLegend, StatusPanel } from "../components/GameUI";
import useGame from "../hooks/useGame";
import { DEFAULT_STYLE, enumeratePlans } from "../scripts/Ai";
import { canAfford } from "../scripts/rules";
import "../Card.css";

/** The best turn for `me` (uids in order), scored the way the AI scores its own. */
function bestPlan(me, them) {
  const plans = enumeratePlans(me, them, DEFAULT_STYLE);
  return plans.reduce((best, plan) => (plan.score > best.score ? plan : best), plans[0]);
}

/**
 * Debug view: both hands are visible, the AI's planned turn is highlighted,
 * and you can let the AI play your turn for you.
 */
export default function GameDev() {
  const { state, playCard, endTurn, restart, engine } = useGame({ aiDelay: 500 });
  const { player, ai, turn, round, winner, log, intent, firstThisRound } = state;
  const playerTurn = turn === "player" && !winner;

  // At most a few hundred simulations; fine to recompute on every render.
  const suggestion = playerTurn ? bestPlan(engine.player, engine.ai) : null;
  const planned = new Set((intent?.cards ?? []).map((c) => c.uid));

  function autoPlay() {
    for (const uid of suggestion?.uids ?? []) {
      const index = engine.player.hand.findIndex((c) => c.uid === uid);
      if (index >= 0) playCard(index);
    }
    endTurn();
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Element Clash · Dev</h1>
          <ElementLegend />
          <div className="flex items-center gap-3 text-sm">
            <span>
              Round {round} ({firstThisRound} first) · Turn: <strong>{winner ? `over (${winner})` : turn}</strong>
            </span>
            <button onClick={autoPlay} disabled={!playerTurn} className="rounded bg-sky-600 px-3 py-1 font-semibold disabled:opacity-40">
              Auto-play my turn
            </button>
            <button onClick={endTurn} disabled={!playerTurn} className="rounded bg-amber-700 px-3 py-1 font-semibold disabled:opacity-40">
              End turn
            </button>
            <button onClick={restart} className="rounded bg-slate-700 px-3 py-1 font-semibold">
              Restart
            </button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_22rem]">
          <StatusPanel stats={player} title="Player" active={playerTurn}>
            {suggestion && (
              <p className="mt-2 font-mono text-xs text-slate-400">
                suggested: {suggestion.uids.length ? suggestion.uids.map((uid) => player.hand.find((c) => c.uid === uid)?.name).join(" → ") : "end turn"} · score{" "}
                {suggestion.score.toFixed(1)}
              </p>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {player.hand.map((card, index) => {
                const step = suggestion?.uids.indexOf(card.uid) ?? -1;
                return (
                  <button
                    key={card.uid}
                    onClick={() => playCard(index)}
                    disabled={!playerTurn || !canAfford(card, player)}
                    className={`card-mini relative rounded-2xl ${step >= 0 ? "ring-2 ring-sky-400" : ""} ${
                      playerTurn && canAfford(card, player) ? "" : "opacity-50"
                    }`}
                  >
                    {step >= 0 && <span className="absolute -top-2 left-1 z-10 rounded-full bg-sky-600 px-1.5 text-xs">{step + 1}</span>}
                    <Card {...card} />
                  </button>
                );
              })}
            </div>
          </StatusPanel>

          <StatusPanel stats={ai} title="AI" active={turn === "ai" && !winner}>
            <p className="mt-2 font-mono text-xs text-slate-400">
              intent: {intent?.cards.length ? intent.cards.map((c) => c.name).join(" → ") : "end turn"} · ≈{intent?.damage ?? 0} dmg to you
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {ai.hand.map((card) => (
                <div key={card.uid} className={`card-mini rounded-2xl ${planned.has(card.uid) ? "ring-2 ring-rose-400" : ""}`}>
                  <Card {...card} />
                </div>
              ))}
            </div>
          </StatusPanel>

          <BattleLog log={log} />
        </div>
      </div>
    </div>
  );
}
