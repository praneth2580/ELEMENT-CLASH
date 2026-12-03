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
  <b className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-600 bg-slate-900 px-1.5 py-0.5 text-[0.85em] text-slate-100">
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
        <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-slate-300">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-amber-500/60 font-display text-xs font-bold text-amber-200">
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
        <img src={`${process.env.PUBLIC_URL}/logo.svg`} alt="" className="h-16 w-16 shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,.6)]" />
        <ul className="space-y-1.5 text-sm text-slate-300">
          {PERKS.map(([icon, text]) => (
            <li key={text} className="flex items-center gap-2">
              <Icon name={icon} className="shrink-0 text-amber-300" /> {text}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-3 text-xs text-slate-500">Free, no store, nothing to sign up for. Your progress stays on this device.</p>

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
          <Button onClick={() => close("later")}>Not now</Button>
        </div>
      ) : (
        <>
          <div className="mt-5 rounded-lg border border-slate-700/80 bg-slate-950/60 p-3">
            <InstallSteps mode={mode} />
          </div>
          <Button variant="primary" className="mt-4 w-full" onClick={() => close("later")}>
            Got it
          </Button>
        </>
      )}
      {suggested && (
        <button type="button" className="mx-auto mt-3 block text-xs text-slate-500 underline hover:text-slate-300" onClick={() => close("never")}>
          Don't ask again
        </button>
      )}
    </Modal>
  );
}
