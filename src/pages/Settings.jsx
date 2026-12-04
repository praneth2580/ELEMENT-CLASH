import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Chip, Modal, Screen } from "../components/ui";
import { AI_SPEEDS } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";
import Icon from "../components/Icon";
import useInstallPrompt from "../hooks/useInstallPrompt";
import { InstallSteps } from "../components/InstallPrompt";
import { isStandalone } from "../pwa";
import { audioSupported, sfx } from "../audio";

/** A 0–100 slider over a 0–1 volume. Plays a sample once you let go, so you hear the new level. */
function VolumeSlider({ label, value, disabled, onChange, sample }) {
  return (
    <label className="flex items-center gap-3">
      <span className="w-24 shrink-0 text-sm text-slate-300">{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(value * 100)}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        onPointerUp={sample}
        onKeyUp={sample}
        className="flex-1 accent-[#f1efea] disabled:opacity-40"
        aria-label={`${label} volume`}
      />
      <span className="tabular w-10 text-right text-sm text-slate-400">{Math.round(value * 100)}%</span>
    </label>
  );
}

function SoundSettings({ settings, updateSettings }) {
  const { muted, sfxVolume, musicVolume } = settings;
  return (
    <section className="ec-panel p-4 sm:p-5">
      <h2 className="ec-title text-sm text-slate-100">Sound</h2>
      <p className="mb-3 text-sm text-slate-400">
        {audioSupported() ? "Effects and music are made live in your browser." : "Your browser can't play the game's sound."}
      </p>
      <div className="space-y-3">
        <div className="flex gap-2">
          <Chip active={!muted} onClick={() => updateSettings({ muted: false })}>
            <Icon name="sound" /> Sound on
          </Chip>
          <Chip active={muted} onClick={() => updateSettings({ muted: true })}>
            <Icon name="mute" /> Muted
          </Chip>
        </div>
        <VolumeSlider label="Effects" value={sfxVolume} disabled={muted} onChange={(v) => updateSettings({ sfxVolume: v })} sample={() => sfx("combo")} />
        <VolumeSlider label="Music" value={musicVolume} disabled={muted} onChange={(v) => updateSettings({ musicVolume: v })} />
      </div>
    </section>
  );
}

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
            <span className="ec-title text-sm text-slate-100">Your name</span>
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
          <h2 className="ec-title text-sm text-slate-100">Opponent speed</h2>
          <p className="mb-3 text-sm text-slate-400">How long the AI takes to play its card.</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(AI_SPEEDS).map(([key, ms]) => (
              <Chip key={key} active={profile.settings.aiSpeed === key} onClick={() => updateSettings({ aiSpeed: key })}>
                {key[0].toUpperCase() + key.slice(1)} ({(ms / 1000).toFixed(1)}s)
              </Chip>
            ))}
          </div>
        </section>

        <SoundSettings settings={profile.settings} updateSettings={updateSettings} />

        <section className="ec-panel p-4 sm:p-5">
          <h2 className="ec-title text-sm text-slate-100">Tutorial</h2>
          <p className="mb-3 text-sm text-slate-400">A guided practice duel against Pip that walks through aura, cards, Ascension and turns. Nothing is recorded.</p>
          <Button onClick={() => navigate("/battle", { state: { mode: "practice", tutorial: true, returnTo: "/settings" } })}>
            <Icon name="book" /> Replay the tutorial
          </Button>
        </section>

        <section className="ec-panel p-4 sm:p-5">
          <h2 className="ec-title text-sm text-slate-100">Install the app</h2>
          <p className="mb-3 text-sm text-slate-400">
            Play full-screen from your home screen or desktop, and offline once it has loaded. Progress stays on this device.
          </p>
          {app.installed ? (
            <p className="text-sm text-emerald-300">
              <Icon name="check" /> {isStandalone() ? "You're playing the installed app." : "Installed on this device — open it from your home screen or apps."}
            </p>
          ) : app.mode === "prompt" ? (
            <Button variant="primary" className="w-full sm:w-auto" onClick={app.install}>
              <Icon name="download" /> Install Element Clash
            </Button>
          ) : app.mode ? (
            <InstallSteps mode={app.mode} />
          ) : (
            <p className="text-sm text-slate-500">
              This browser can't install apps, or hasn't offered to yet. Open the game in Chrome, Edge or Samsung Internet (or Safari on iPhone, iPad and Mac), or look for
              "Install" in the browser's menu.
            </p>
          )}
        </section>

        <section className="ec-panel p-4 sm:p-5">
          <h2 className="ec-title text-sm text-slate-100">Developer tools</h2>
          <p className="mb-3 text-sm text-slate-400">Debug views used while building the game.</p>
          <ul className="space-y-2 text-sm sm:space-y-1">
            <li>
              <Link to="/dev" className="text-slate-100 underline decoration-slate-500 underline-offset-2 hover:decoration-slate-100">Debug battle</Link> — both hands visible, AI card scores
            </li>
            <li>
              <Link to="/gen" className="text-slate-100 underline decoration-slate-500 underline-offset-2 hover:decoration-slate-100">Card pool generator</Link> — regenerate cards.json
            </li>
            <li>
              <Link to="/demo" className="text-slate-100 underline decoration-slate-500 underline-offset-2 hover:decoration-slate-100">Card showcase</Link>
            </li>
          </ul>
        </section>

        <section className="ec-panel !border-rose-500/25 p-4 sm:p-5">
          <h2 className="ec-title text-sm text-slate-100">Reset progress</h2>
          <p className="mb-3 text-sm text-slate-400">
            Deletes your level, collection, decks, shards and stats, and starts over with the starter set. Your match logs
            are kept. Progress is saved in this browser only.
          </p>
          <Button variant="danger" className="w-full sm:w-auto" onClick={() => setConfirmReset(true)}>
            Reset progress
          </Button>
          {resetDone && <p className="mt-2 text-sm text-emerald-300">Progress reset.</p>}
        </section>

        <section className="ec-panel !border-rose-500/25 p-4 sm:p-5">
          <h2 className="ec-title text-sm text-slate-100">Clear all data</h2>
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
