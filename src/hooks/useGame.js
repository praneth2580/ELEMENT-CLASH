import { useCallback, useEffect, useState } from "react";
import GameEngine from "../scripts/GameEngine";

/**
 * Connects a GameEngine to React. The engine holds the real (mutable) game;
 * React only ever sees immutable snapshots from engine.getState().
 *
 * engineConfig: passed to `new GameEngine()` once (decks, opponent).
 * aiDelay: how long the AI "thinks" before each card it plays, in ms.
 * paused: while true, the AI waits.
 */
export default function useGame({ engineConfig, aiDelay = 1100, paused = false } = {}) {
  const [engine] = useState(() => new GameEngine(engineConfig));
  const [state, setState] = useState(() => engine.getState());

  const sync = useCallback(() => setState(engine.getState()), [engine]);

  /** Plays the card at `index` from your hand. Returns false if you can't (not your turn, not enough aura). */
  const playCard = useCallback(
    (index) => {
      const ok = engine.playerPlay(index);
      if (ok) sync();
      return ok;
    },
    [engine, sync]
  );

  const endTurn = useCallback(() => {
    if (engine.playerEndTurn()) sync();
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

  // On the AI's turn it plays one card per step (so you can follow along),
  // then ends its turn. Each state change schedules the next step.
  useEffect(() => {
    if (paused || state.turn !== "ai" || state.winner) return;
    const timer = setTimeout(() => {
      engine.aiStep();
      sync();
    }, aiDelay);
    return () => clearTimeout(timer);
  }, [paused, state, aiDelay, engine, sync]);

  return { state, playCard, endTurn, restart, forfeit, engine };
}
