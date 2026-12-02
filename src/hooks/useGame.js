import { useCallback, useEffect, useState } from "react";
import GameEngine from "../scripts/GameEngine";

/**
 * Connects a GameEngine to React. The engine holds the real (mutable) game;
 * React only ever sees immutable snapshots from engine.getState().
 *
 * engineConfig: passed to `new GameEngine()` once (decks, opponent).
 * aiDelay: how long the AI "thinks" before playing, in ms.
 * paused: while true, the AI waits.
 */
export default function useGame({ engineConfig, aiDelay = 1100, paused = false } = {}) {
  const [engine] = useState(() => new GameEngine(engineConfig));
  const [state, setState] = useState(() => engine.getState());

  const sync = useCallback(() => setState(engine.getState()), [engine]);

  const playCard = useCallback(
    (index) => {
      if (engine.playerPlay(index)) sync();
    },
    [engine, sync]
  );

  const skipTurn = useCallback(() => {
    if (engine.playerSkip()) sync();
  }, [engine, sync]);

  const restart = useCallback(() => {
    engine.reset();
    sync();
  }, [engine, sync]);

  const forfeit = useCallback(() => {
    engine.forfeit();
    const next = engine.getState();
    setState(next);
    return next;
  }, [engine]);

  // When it's the AI's turn, let it "think" for a moment, then play.
  useEffect(() => {
    if (paused || state.turn !== "ai" || state.winner) return;
    const timer = setTimeout(() => {
      engine.aiPlay();
      sync();
    }, aiDelay);
    return () => clearTimeout(timer);
  }, [paused, state.turn, state.winner, state.round, aiDelay, engine, sync]);

  return { state, playCard, skipTurn, restart, forfeit, engine };
}
