import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Chip, Modal, Screen } from "../components/ui";
import { AI_SPEEDS } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";
import Icon from "../components/Icon";
import useInstallPrompt from "../hooks/useInstallPrompt";

export default function Settings() {
  const { profile, updateSettings, resetProgress, clearAllData, setPlayerName } = useProfile();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const app = useInstallPrompt();

  return (
    <Screen title="Settings">
      <div className="space-y-6">
        <section className="ec-panel p-4 sm:p-5">
          <label className="block">
            <span className="ec-title text-sm text-amber-200">Your name</span>
            <span className="mb-3 block text-sm text-slate-400">Shown in battles and on the Journey.</span>
            <input
              value={profile.playerName}
              maxLength={24}
              onChange={(e) => setPlayerName(e.target.value)}
              onBlur={(e) => !e.target.value.trim() && setPlayerName("Challenger")}
              className="ec-input sm:max-w-xs"
            />
          </label>
        </section>

        <section className="ec-panel p-4 sm:p-5">
          <h2 className="ec-title text-sm text-amber-200">Opponent speed</h2>
          <p className="mb-3 text-sm text-slate-400">How long the AI takes to play its card.</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(AI_SPEEDS).map(([key, ms]) => (
              <Chip key={key} active={profile.settings.aiSpeed === key} onClick={() => updateSettings({ aiSpeed: key })}>
                {key[0].toUpperCase() + key.slice(1)} ({(ms / 1000).toFixed(1)}s)
              </Chip>
            ))}
          </div>
        </section>

        <section className="ec-panel p-4 sm:p-5">
          <h2 className="ec-title text-sm text-amber-200">Install the app</h2>
          <p className="mb-3 text-sm text-slate-400">
            Play full-screen from your home screen or desktop, and offline once it has loaded. Progress stays on this device.
          </p>
          {app.installed ? (
            <p className="text-sm text-emerald-300">
              <Icon name="check" /> You're playing the installed app.
            </p>
          ) : app.installable ? (
            <Button variant="primary" className="w-full sm:w-auto" onClick={() => app.install()}>
              <Icon name="download" /> Install Element Clash
            </Button>
          ) : app.ios ? (
            <p className="text-sm text-slate-300">
              On iPhone or iPad: tap <b>Share</b>, then <b>Add to Home Screen</b>.
            </p>
          ) : (
            <p className="text-sm text-slate-500">Your browser hasn't offered installation yet — try Chrome or Edge, or use its menu's "Install" option.</p>
          )}
        </section>

        <section className="ec-panel p-4 sm:p-5">
          <h2 className="ec-title text-sm text-amber-200">Developer tools</h2>
          <p className="mb-3 text-sm text-slate-400">Debug views used while building the game.</p>
          <ul className="space-y-2 text-sm sm:space-y-1">
            <li>
              <Link to="/dev" className="text-amber-300 underline">Debug battle</Link> — both hands visible, AI card scores
            </li>
            <li>
              <Link to="/gen" className="text-amber-300 underline">Card pool generator</Link> — regenerate cards.json
            </li>
            <li>
              <Link to="/demo" className="text-amber-300 underline">Card showcase</Link>
            </li>
          </ul>
        </section>

        <section className="ec-panel !border-rose-800/70 p-4 sm:p-5">
          <h2 className="ec-title text-sm text-amber-200">Reset progress</h2>
          <p className="mb-3 text-sm text-slate-400">
            Deletes your level, collection, decks, shards and stats, and starts over with the starter set. Your match logs
            are kept. Progress is saved in this browser only.
          </p>
          <Button variant="danger" className="w-full sm:w-auto" onClick={() => setConfirmReset(true)}>
            Reset progress
          </Button>
          {resetDone && <p className="mt-2 text-sm text-emerald-300">Progress reset.</p>}
        </section>

        <section className="ec-panel !border-rose-800/70 p-4 sm:p-5">
          <h2 className="ec-title text-sm text-amber-200">Clear all data</h2>
          <p className="mb-3 text-sm text-slate-400">
            Deletes everything Element Clash has saved in this browser — progress, collection, decks, custom cards,
            settings, your name and all match logs — as if you were playing for the first time.
          </p>
          <Button variant="danger" className="w-full sm:w-auto" onClick={() => setConfirmClear(true)}>
            <Icon name="trash" /> Clear all data
          </Button>
        </section>
      </div>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset all progress?">
        <p className="mb-4 text-center text-slate-300">This can't be undone.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setConfirmReset(false)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              resetProgress();
              setConfirmReset(false);
              setResetDone(true);
            }}
          >
            Reset
          </Button>
        </div>
      </Modal>

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear all data?">
        <p className="mb-4 text-center text-slate-300">
          Everything saved in this browser will be deleted, including match logs and custom cards. This can't be undone.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setConfirmClear(false)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              clearAllData();
              setConfirmClear(false);
              navigate("/");
            }}
          >
            Clear everything
          </Button>
        </div>
      </Modal>
    </Screen>
  );
}
