// The install sheet: why install, and how — the browser's own dialog where it
// has one, otherwise the steps for this browser. It opens from the "Install"
// buttons, and on its own once a player has settled in (see
// shouldSuggestInstall in pwa.js): on the home screen, after a couple of duels,
// never during play, and less often each time it's turned down.

import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import useInstallPrompt from "../hooks/useInstallPrompt";
import { closeInstallGuide, installGuide, openInstallGuide, promptInstall, rememberInstallAnswer, shouldSuggestInstall } from "../pwa";
import { useProfile } from "../state/ProfileContext";
import Icon from "./Icon";
import { Button, Modal } from "./ui";

const PERKS = [
  ["phone", "Full screen, without the browser's bars"],
  ["play", "Opens in one tap, like any other app"],
  ["download", "Plays offline once it has loaded"],
];

const Key = ({ icon, children }) => (
  <b className="inline-flex items-center gap-1 whitespace-nowrap rounded-[0.5rem] border-2 border-outline bg-[#1f86ff] px-1.5 py-px text-[0.85em] font-black text-white shadow-[inset_0_-2px_0_#0b58c2]">
    {icon && <Icon name={icon} />}
    {children}
  </b>
);

/** The steps to install in this browser (for browsers without an install dialog). */
export function InstallSteps({ mode }) {
  const steps = {
    ios: [
      <>
        Tap <Key icon="share">Share</Key> — in Safari's toolbar, or Chrome's address bar.
      </>,
      <>
        Scroll down and tap <Key icon="addSquare">Add to Home Screen</Key>.
      </>,
      <>
        Tap <Key>Add</Key>. Element Clash is now on your home screen.
      </>,
    ],
    "mac-safari": [
      <>
        In the menu bar, choose <Key>File</Key> → <Key>Add to Dock</Key>.
      </>,
      <>
        Click <Key>Add</Key>. Element Clash opens from the Dock and Launchpad.
      </>,
    ],
    menu: [
      <>
        Open the browser menu <Key>⋮</Key>.
      </>,
      <>
        Tap <Key icon="download">Install</Key>, then <Key>Add</Key>.
      </>,
    ],
  }[mode];
  if (!steps) return null;
  return (
    <ol className="space-y-2.5">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-slate-200">
          <span className="tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[3px] border-outline bg-amber-400 font-display text-sm text-white shadow-[inset_0_-3px_0_#d48a00]">
            {i + 1}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

let suggestedThisVisit = false;

export default function InstallPrompt() {
  const { mode, guide } = useInstallPrompt();
  const { pathname } = useLocation();
  const { profile } = useProfile();
  const duelsPlayed = profile.stats?.played ?? 0;

  // Suggest it on the home screen, once per visit, when the player has settled in
  // and nothing else (a tip, a reward) is already open.
  useEffect(() => {
    if (pathname !== "/" || suggestedThisVisit || !shouldSuggestInstall({ duelsPlayed })) return undefined;
    const timer = setTimeout(() => {
      if (document.querySelector('[role="dialog"]') || installGuide()) return;
      suggestedThisVisit = true;
      openInstallGuide("suggestion");
    }, 2500);
    return () => clearTimeout(timer);
  }, [pathname, duelsPlayed, mode]);

  // Leaving the home screen (or the app becoming installed) closes a suggestion.
  useEffect(() => {
    if (guide === "suggestion" && (pathname !== "/" || !mode)) closeInstallGuide();
  }, [guide, pathname, mode]);

  if (!guide || !mode) return null;
  const suggested = guide === "suggestion";
  const close = (answer) => {
    if (suggested && answer) rememberInstallAnswer(answer);
    closeInstallGuide();
  };

  return (
    <Modal open onClose={() => close("later")} title="Install Element Clash">
      <div className="flex items-center gap-4">
        <img src={`${process.env.PUBLIC_URL}/logo.svg`} alt="" className="reward-pop h-16 w-16 shrink-0 drop-shadow-[0_3px_0_#0b1b45]" />
        <ul className="space-y-1.5 text-sm font-extrabold text-slate-100">
          {PERKS.map(([icon, text]) => (
            <li key={text} className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[0.55rem] border-2 border-outline bg-emerald-500 text-white shadow-[inset_0_-3px_0_#2f9a06]">
                <Icon name={icon} className="drop-shadow-[0_1px_0_#0b1b45]" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-xs font-extrabold text-slate-300">Free, no store, nothing to sign up for. Your progress stays on this device.</p>

      {mode === "prompt" ? (
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <Button
            variant="primary"
            onClick={async () => {
              const outcome = await promptInstall();
              close(outcome === "accepted" ? "never" : "later");
            }}
          >
            <Icon name="download" /> Install
          </Button>
          <Button variant="neutral" onClick={() => close("later")}>Not now</Button>
        </div>
      ) : (
        <>
          <div className="mt-5 rounded-[1rem] border-[3px] border-outline bg-slate-950 p-3">
            <InstallSteps mode={mode} />
          </div>
          <Button variant="primary" className="mt-4 w-full" onClick={() => close("later")}>
            Got it
          </Button>
        </>
      )}
      {suggested && (
        <button type="button" className="mx-auto mt-3 block min-h-[40px] text-xs font-extrabold text-slate-300 underline underline-offset-2 hover:text-white" onClick={() => close("never")}>
          Don't ask again
        </button>
      )}
    </Modal>
  );
}
