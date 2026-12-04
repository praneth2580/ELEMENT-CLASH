import React from "react";
import Card from "../components/Card";
import { BattleLog, ElementLegend, StatusPanel } from "../components/GameUI";
import useGame from "../hooks/useGame";
import { DEFAULT_STYLE, enumeratePlans } from "../scripts/Ai";
import { canAfford } from "../scripts/rules";
import { Button } from "../components/ui";
import "../Card.css";

/** The best turn for `me` (uids in order), scored the way the AI scores its own. */
function bestPlan(me, them) {
  const plans = enumeratePlans(me, them, DEFAULT_STYLE);
  const best = plans.reduce((top, plan) => (plan.score > top.score ? plan : top), plans[0]);
  return { ...best, uids: best.steps.map((step) => step.uid) };
}

/**
 * Debug view: both hands are visible, the AI's planned turn is highlighted,
 * and you can let the AI play your turn for you.
 */
export default function GameDev() {
  const { state, playCard, endTurn, restart, engine } = useGame({ aiDelay: 500 });
  const { player, ai, turn, round, winner, log } = state;
  const playerTurn = turn === "player" && !winner;

  // At most a few hundred simulations; fine to recompute on every render.
  const suggestion = playerTurn ? bestPlan(engine.player, engine.ai) : null;

  function autoPlay() {
    for (const uid of suggestion?.uids ?? []) {
      const index = engine.player.hand.findIndex((c) => c.uid === uid);
      if (index >= 0) playCard(index);
    }
    endTurn();
  }

  return (
    <div className="min-h-screen text-slate-100">
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <header className="ec-panel flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
          <h1 className="ec-title text-xl sm:text-2xl">Element Clash · Dev</h1>
          <ElementLegend />
          <div className="flex items-center gap-3 text-sm">
            <span className="tabular font-extrabold text-slate-200">
              Round {round} · Turn: <strong className="font-black text-amber-400">{winner ? `over (${winner})` : turn}</strong>
            </span>
            <Button size="sm" onClick={autoPlay} disabled={!playerTurn}>
              Auto-play my turn
            </Button>
            <Button size="sm" variant="primary" onClick={endTurn} disabled={!playerTurn}>
              End turn
            </Button>
            <Button size="sm" variant="neutral" onClick={restart}>
              Restart
            </Button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_22rem]">
          <StatusPanel stats={player} title="Player" active={playerTurn}>
            {suggestion && (
              <p className="mt-2 font-mono text-xs text-slate-300">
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
                    className={`card-mini relative rounded-2xl transition-transform active:scale-95 ${step >= 0 ? "ring-[3px] ring-amber-400" : ""} ${
                      playerTurn && canAfford(card, player) ? "" : "opacity-50"
                    }`}
                  >
                    {step >= 0 && (
                      <span className="tabular absolute -top-2.5 left-1 z-10 flex h-6 min-w-[1.5rem] items-center justify-center rounded-full border-2 border-outline bg-amber-400 px-1 font-display text-xs text-white shadow-[inset_0_-2px_0_#d48a00]">
                        {step + 1}
                      </span>
                    )}
                    <Card {...card} />
                  </button>
                );
              })}
            </div>
          </StatusPanel>

          <StatusPanel stats={ai} title="AI" active={turn === "ai" && !winner}>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {ai.hand.map((card) => (
                <div key={card.uid} className="card-mini rounded-2xl">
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
