import React from "react";
import Card from "../components/Card";
import { BattleLog, ElementLegend, StatusPanel } from "../components/GameUI";
import useGame from "../hooks/useGame";
import AI from "../scripts/Ai";
import "../Card.css";

/**
 * Debug view: both hands are visible, the AI's evaluation of each of its cards
 * is shown, and you can let the AI play your turn for you.
 */
export default function GameDev() {
  const { state, playCard, restart, engine } = useGame({ aiDelay: 600 });
  const { player, ai, turn, round, winner, log } = state;

  // Cheap (one simulation per card), so just recompute on every render.
  const aiScores = engine.ai.evaluateHand(engine.player);
  // What the AI would play in the player's seat.
  const suggestion = Object.assign(Object.create(AI.prototype), engine.player).chooseCard(engine.ai);

  const playerTurn = turn === "player" && !winner;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Element Clash · Dev</h1>
          <ElementLegend />
          <div className="flex items-center gap-3 text-sm">
            <span>
              Round {round} · Turn: <strong>{winner ? `over (${winner})` : turn}</strong>
            </span>
            <button
              onClick={() => playCard(suggestion)}
              disabled={!playerTurn}
              className="rounded bg-sky-600 px-3 py-1 font-semibold disabled:opacity-40"
            >
              Auto-play my turn
            </button>
            <button onClick={restart} className="rounded bg-slate-700 px-3 py-1 font-semibold">
              Restart
            </button>
          </div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1fr_1fr_22rem]">
          <StatusPanel stats={player} title="🧙 Player" active={playerTurn}>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {player.hand.map((card, index) => (
                <button
                  key={card.uid}
                  onClick={() => playCard(index)}
                  disabled={!playerTurn}
                  className={`card-mini rounded-2xl ${
                    index === suggestion && playerTurn ? "ring-2 ring-sky-400" : ""
                  } ${playerTurn ? "" : "opacity-50"}`}
                >
                  <Card {...card} specialReady={Boolean(card.special) && player.aura >= card.cost} />
                </button>
              ))}
            </div>
          </StatusPanel>

          <StatusPanel stats={ai} title="🤖 AI" active={turn === "ai" && !winner}>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              {aiScores.map(({ card, score }) => (
                <div key={card.uid} className="flex flex-col items-center gap-1">
                  <div className="card-mini">
                    <Card {...card} specialReady={Boolean(card.special) && ai.aura >= card.cost} />
                  </div>
                  <span className="font-mono text-xs text-slate-400">score {score.toFixed(1)}</span>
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
