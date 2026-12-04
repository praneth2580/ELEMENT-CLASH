// The tutorial coach: a panel that explains one thing at a time and a chunky
// yellow outline around the part of the screen it's talking about. See steps.js.

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Icon from "../../../components/Icon";
import { Button } from "../../../components/ui";
import { useProfile } from "../../../state/ProfileContext";
import { sfx } from "../../../audio";
import { TUTORIAL_STEPS } from "./steps";

/**
 * Tutorial progress. Call it before useGame: `holdAi` should pause the
 * opponent while an explanation is on screen.
 */
export function useTutorial(active) {
  const { updateSettings } = useProfile();
  const [index, setIndex] = useState(active ? 0 : -1);
  const step = TUTORIAL_STEPS[index] ?? null;

  const stop = useCallback(() => {
    setIndex(-1);
    updateSettings({ tutorialDone: true });
  }, [updateSettings]);

  const next = useCallback(() => {
    if (TUTORIAL_STEPS[index]?.last) stop();
    else setIndex((i) => i + 1);
  }, [index, stop]);

  return { step, index, holdAi: Boolean(step && !step.done), next, stop };
}

/** Where the target is on screen, kept up to date as the layout moves. */
function useTargetRect(target) {
  const [rect, setRect] = useState(null);
  useLayoutEffect(() => {
    if (!target) {
      setRect(null);
      return undefined;
    }
    const measure = () => {
      const el = document.querySelector(`[data-coach="${target}"]`);
      const r = el?.getBoundingClientRect();
      setRect((old) => {
        if (!r || r.width === 0) return null;
        const next = { top: r.top, left: r.left, width: r.width, height: r.height };
        return old && ["top", "left", "width", "height"].every((k) => Math.abs(old[k] - next[k]) < 1) ? old : next;
      });
    };
    measure();
    const timer = setInterval(measure, 300);
    window.addEventListener("resize", measure);
    return () => {
      clearInterval(timer);
      window.removeEventListener("resize", measure);
    };
  }, [target]);
  return rect;
}

export default function Coach({ tutorial, state, opponent, playerTurn, touch, hidden }) {
  const { step, index, next, stop } = tutorial;
  const rect = useTargetRect(step && !hidden ? step.target : null);

  // Steps that wait for you: remember the state they started from, move on once done.
  const start = useRef(null);
  useEffect(() => {
    start.current = null;
  }, [index]);
  useEffect(() => {
    if (!step?.done) return;
    if (step.needsTurn && !playerTurn && !start.current) return;
    if (!start.current) {
      start.current = state;
      return;
    }
    if (step.done(state, start.current)) {
      sfx("tick");
      next();
    }
  }, [step, state, playerTurn, next]);

  // The duel ended early: the tutorial has done its job.
  useEffect(() => {
    if (step && state.winner) stop();
  }, [step, state.winner, stop]);

  if (!step || hidden) return null;
  const fill = (text) => text.replaceAll("{foe}", opponent.shortName);
  const waiting = step.needsTurn && !playerTurn;
  const text = waiting ? `Wait for ${opponent.shortName} to finish their turn…` : fill((touch && step.touchText) || step.text);
  // Keep the panel clear of what it's pointing at.
  const panelAtTop = rect ? rect.top + rect.height / 2 > window.innerHeight / 2 : false;

  return (
    <>
      {rect && (
        <div
          className="coach-ring pointer-events-none fixed z-40"
          style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }}
          aria-hidden="true"
        />
      )}
      <div
        className={`coach-panel fixed inset-x-0 z-50 mx-auto w-[min(28rem,calc(100%-1.5rem))] ${panelAtTop ? "top-[calc(0.75rem+env(safe-area-inset-top))]" : "bottom-[calc(0.75rem+env(safe-area-inset-bottom))]"}`}
        role="dialog"
        aria-label="Tutorial"
        aria-live="polite"
      >
        <div className="ec-panel ec-panel-gold space-y-2 p-3 sm:p-4">
          <div className="flex items-baseline justify-between gap-2">
            <p className="ec-title flex items-center gap-1.5 text-base text-white">
              <Icon name="book" className="text-amber-400 drop-shadow-[0_2px_0_#0b1b45]" /> {step.title}
            </p>
            <span className="tabular shrink-0 rounded-full border-2 border-outline bg-slate-950 px-2 py-0.5 font-display text-xs text-white">
              {index + 1} / {TUTORIAL_STEPS.length}
            </span>
          </div>
          <p className="text-sm font-bold leading-snug text-slate-100">{text}</p>
          <div className="flex items-center justify-between gap-2">
            <button type="button" className="-my-2 py-2 text-xs font-extrabold text-slate-300 underline underline-offset-2 hover:text-white" onClick={stop}>
              Skip tutorial
            </button>
            {step.done ? (
              <span className="text-xs font-extrabold text-amber-400">{waiting ? "" : "Your move…"}</span>
            ) : (
              <Button size="sm" variant="primary" onClick={next} data-sfx="tick">
                {step.last ? "Let's go" : "Next"} <Icon name="forward" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
