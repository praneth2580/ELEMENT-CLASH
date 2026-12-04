import { useCallback, useEffect, useState } from "react";
import GameEngine from "../scripts/GameEngine";
import { moodPace, within } from "../scripts/temperament";

// The AI's rhythm between steps, by what it just did (ms at normal speed).
// "think" and "consider" come from its temperament; "act" is the beat after a card lands.
const ACT = [650, 1000];
const NORMAL_SPEED = 1100; // AI_SPEEDS.normal

/**
 * Connects a GameEngine to React. The engine holds the real (mutable) game;
 * React only ever sees immutable snapshots from engine.getState().
 *
 * engineConfig: passed to `new GameEngine()` once (decks, opponent, battlefield).
 * aiDelay: the speed setting (AI_SPEEDS): how long the AI takes, scaled.
 * paused: while true, the AI waits.
 */
export default function useGame({ engineConfig, aiDelay = NORMAL_SPEED, paused = false } = {}) {
  const [engine] = useState(() => new GameEngine(engineConfig));
  const [state, setState] = useState(() => engine.getState());
  // What the AI waits for before its next step ("think" at the start of its turn).
  const [aiWait, setAiWait] = useState("think");

  const sync = useCallback(() => setState(engine.getState()), [engine]);
  const act = useCallback(
    (fn) => {
      const ok = fn();
      if (ok) sync();
      return ok;
    },
    [sync]
  );

  /** Plays the card at `index` from your hand, aimed at `target` (an enemy unit's uid). False if you can't. */
  const playCard = useCallback((index, options) => act(() => engine.playerPlay(index, options)), [engine, act]);
  const ascend = useCallback((uid) => act(() => engine.playerAscend(uid)), [engine, act]);
  const attune = useCallback((element) => act(() => engine.playerAttune(element)), [engine, act]);
  const swap = useCallback((index) => act(() => engine.playerSwap(index)), [engine, act]);
  const mulligan = useCallback((indices) => act(() => engine.playerMulligan(indices)), [engine, act]);
  const clash = useCallback(() => act(() => engine.playerClash()), [engine, act]);
  const endTurn = useCallback(() => {
    if (engine.playerEndTurn()) {
      setAiWait("think");
      sync();
    }
  }, [engine, sync]);

  const restart = useCallback(() => {
    engine.reset();
    setAiWait("think");
    sync();
  }, [engine, sync]);

  const forfeit = useCallback(() => {
    engine.forfeit();
    const next = engine.getState();
    setState(next);
    return next;
  }, [engine]);

  // On the AI's turn it takes one small step at a time — think, pick a card
  // up, play it — pausing between steps like a person would. How long depends
  // on its temperament, its mood and the speed setting.
  useEffect(() => {
    if (paused || state.turn !== "ai" || state.winner) return undefined;
    const t = engine.ai.temperament;
    const speed = (aiDelay / NORMAL_SPEED) * moodPace(state.aiMood);
    const range = aiWait === "think" ? t.think : aiWait === "consider" ? t.consider : ACT;
    const timer = setTimeout(() => {
      const next = engine.aiStep();
      setAiWait(next ?? "think");
      sync();
    }, within(range, speed));
    return () => clearTimeout(timer);
  }, [paused, state, aiWait, aiDelay, engine, sync]);

  return { state, playCard, ascend, attune, swap, mulligan, clash, endTurn, restart, forfeit, engine };
}
