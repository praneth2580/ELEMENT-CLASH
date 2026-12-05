import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, buttonClass, Modal, Screen } from "../components/ui";
import { AI_SPEEDS } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";
import Icon from "../components/Icon";
import useInstallPrompt from "../hooks/useInstallPrompt";
import { InstallSteps } from "../components/InstallPrompt";
import { isStandalone } from "../pwa";
import useAppUpdate from "../hooks/useAppUpdate";
import { VOICE_CAST, audioSupported, haptic, hapticsSupported, previewVoice, sfx, useVoiceSpeaking, voiceSample } from "../audio";
import Portrait from "../components/Portrait";
import { speakerInfo } from "../story/speakers";

/** A bright icon tile with a dark outline and a darker lip. */
function IconTile({ icon, color }) {
  return (
    <span
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.85rem] border-[3px] border-outline text-[1.35rem] text-white sm:h-12 sm:w-12"
      style={{ background: color, boxShadow: `inset 0 -4px 0 color-mix(in srgb, ${color} 62%, #000), inset 0 3px 0 rgba(255,255,255,.35)` }}
    >
      <Icon name={icon} className="drop-shadow-[0_2px_0_#0b1b45]" />
    </span>
  );
}

/** A settings panel: icon tile, title and a line of description, then its controls. */
function Section({ icon, color, title, text, children, as: Title = "h2" }) {
  return (
    <section className="ec-panel p-4 sm:p-5">
      <div className="mb-3 flex items-start gap-3">
        <IconTile icon={icon} color={color} />
        <div className="min-w-0">
          <Title className="ec-title block text-lg sm:text-xl">{title}</Title>
          {text && <p className="text-sm text-slate-300">{text}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** A segmented bar: the chosen option is lit bright blue. */
function Segmented({ options, value, onChange }) {
  return (
    <div className="flex gap-1 rounded-[1rem] border-[3px] border-outline bg-slate-950 p-1 sm:max-w-md">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-[0.7rem] px-2 font-display text-sm uppercase tracking-wide transition-[background-color,transform] active:translate-y-px ${
              active
                ? "bg-[#1f86ff] text-white shadow-[inset_0_-4px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.35)]"
                : "text-slate-300 [text-shadow:none] hover:bg-slate-800 hover:text-white"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** A 0–100 slider over a 0–1 volume. Plays a sample once you let go, so you hear the new level. */
function VolumeSlider({ label, value, disabled, onChange, sample }) {
  return (
    <label className="flex items-center gap-3">
      <span className="w-20 shrink-0 text-sm font-black text-slate-100 sm:w-24">{label}</span>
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
        style={{ "--v": `${Math.round(value * 100)}%` }}
        className="h-6 min-w-0 flex-1 cursor-pointer appearance-none rounded-full border-[3px] border-outline bg-slate-950 bg-[linear-gradient(#fac602,#fac602)] bg-no-repeat [background-size:var(--v)_100%] disabled:cursor-not-allowed disabled:opacity-40 [&::-moz-range-thumb]:h-7 [&::-moz-range-thumb]:w-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-outline [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:h-7 [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-outline [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[inset_0_-3px_0_#aec8f5]"
        aria-label={`${label} volume`}
      />
      <span className="tabular w-11 text-right font-display text-sm text-white">{Math.round(value * 100)}%</span>
    </label>
  );
}

/** Every character's voice, with a button to hear them say a line. */
function VoiceCast({ disabled }) {
  const [playingId, setPlayingId] = useState(null);
  const speaking = useVoiceSpeaking();
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {VOICE_CAST.map((id) => {
        const sample = voiceSample(id);
        const who = speakerInfo(id);
        const live = speaking && playingId === id;
        return (
          <li key={id}>
            <button
              type="button"
              disabled={disabled}
              data-sfx="none"
              onClick={() => {
                setPlayingId(id);
                previewVoice(id);
              }}
              className={`flex w-full items-center gap-2.5 rounded-[0.9rem] border-[3px] border-outline px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${live ? "bg-[#1f86ff]" : "bg-slate-950 hover:bg-slate-800"}`}
              title={`“${sample.line}”`}
            >
              {who.portrait ? (
                <Portrait portrait={who.portrait} size={36} title={sample.name} className="h-9 w-9 shrink-0" />
              ) : (
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-outline bg-slate-800 text-white">
                  <Icon name="book" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-sm text-white">{sample.name}</span>
                <span className="block truncate text-xs font-extrabold text-slate-300">{sample.label}</span>
              </span>
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-outline text-white ${live ? "bg-amber-400" : "bg-slate-800"}`}>
                <Icon name={live ? "sound" : "play"} strokeWidth={3} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function SoundSettings({ settings, updateSettings }) {
  const { muted, sfxVolume, musicVolume, voiceVolume, voiceMode } = settings;
  return (
    <Section
      icon="sound"
      color="#1fc4e8"
      title="Sound"
      text={audioSupported() ? "Sound effects, music, character voices and vibration." : "Your browser can't play the game's sound."}
    >
      <div className="space-y-3">
        <Segmented
          value={muted}
          onChange={(m) => updateSettings({ muted: m })}
          options={[
            { value: false, label: <><Icon name="sound" /> Sound on</> },
            { value: true, label: <><Icon name="mute" /> Muted</> },
          ]}
        />
        <VolumeSlider label="Effects" value={sfxVolume} disabled={muted} onChange={(v) => updateSettings({ sfxVolume: v })} sample={() => sfx("combo")} />
        <VolumeSlider label="Music" value={musicVolume} disabled={muted} onChange={(v) => updateSettings({ musicVolume: v })} />
        <VolumeSlider label="Voices" value={voiceVolume} disabled={muted || voiceMode === "off"} onChange={(v) => updateSettings({ voiceVolume: v })} sample={() => previewVoice("narrator")} />
      </div>

      <h3 className="ec-title mb-1 mt-5 text-base">Voices</h3>
      <p className="mb-2 text-sm text-slate-300">
        Every character speaks their lines in battle and in the story, in a voice cast to suit them. Spoken plays their recorded voices (only
        golems sound like machines); Character voices are made by the game, with effects.
      </p>
      <Segmented
        value={voiceMode}
        onChange={(m) => updateSettings({ voiceMode: m })}
        options={[
          { value: "spoken", label: "Spoken" },
          { value: "babble", label: "Character" },
          { value: "off", label: "Off" },
        ]}
      />
      <div className="mt-3">
        <VoiceCast disabled={muted || voiceMode === "off"} />
      </div>

      <h3 className="ec-title mb-1 mt-5 text-base">Vibration</h3>
      <p className="mb-2 text-sm text-slate-300">
        {hapticsSupported()
          ? "Feel the game: a tap for every card, a thump when you're hit (harder the more it hurts), your heartbeat when you're nearly out, and a buzz for wins and rare cards. Works even with the sound muted."
          : "Your device can't vibrate for a web page (iPhones, iPads and computers don't allow it), so there's nothing to set here."}
      </p>
      {hapticsSupported() && (
        <Segmented
          value={settings.haptics !== false}
          onChange={(on) => {
            updateSettings({ haptics: on });
            if (on) setTimeout(() => haptic("combo"), 50); // a taste of it
          }}
          options={[
            { value: true, label: "On" },
            { value: false, label: "Off" },
          ]}
        />
      )}
    </Section>
  );
}

export default function Settings() {
  const { profile, updateSettings, resetProgress, clearAllData, setPlayerName } = useProfile();
  const navigate = useNavigate();
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const app = useInstallPrompt();
  const appUpdate = useAppUpdate();
  const [checked, setChecked] = useState(false);

  return (
    <Screen title="Settings">
      <div className="space-y-4 sm:space-y-5">
        <section className="ec-panel p-4 sm:p-5">
          <label className="block">
            <span className="mb-3 flex items-center gap-3">
              <IconTile icon="user" color="#fac602" />
              <span className="min-w-0">
                <span className="ec-title block text-lg sm:text-xl">Your name</span>
                <span className="block text-sm text-slate-300">Shown in battles and on the Journey.</span>
              </span>
            </span>
            <input
              value={profile.playerName}
              maxLength={24}
              onChange={(e) => setPlayerName(e.target.value)}
              onBlur={(e) => !e.target.value.trim() && setPlayerName("Challenger")}
              className="ec-input sm:max-w-xs"
            />
          </label>
        </section>

        <Section icon="speed" color="#ff6a1a" title="Opponent speed" text="How long the AI takes to play its card.">
          <Segmented
            value={profile.settings.aiSpeed}
            onChange={(key) => updateSettings({ aiSpeed: key })}
            options={Object.entries(AI_SPEEDS).map(([key, ms]) => ({
              value: key,
              label: (
                <>
                  {key[0].toUpperCase() + key.slice(1)} <span className="tabular text-[11px] opacity-80">({(ms / 1000).toFixed(1)}s)</span>
                </>
              ),
            }))}
          />
        </Section>

        <SoundSettings settings={profile.settings} updateSettings={updateSettings} />

        <Section icon="book" color="#53ce17" title="Tutorial" text="A guided practice duel against Pip that walks through aura, cards, Ascension and turns. Nothing is recorded.">
          <Button variant="success" onClick={() => navigate("/battle", { state: { mode: "practice", tutorial: true, returnTo: "/settings" } })}>
            <Icon name="book" /> Replay the tutorial
          </Button>
        </Section>

        <Section icon="download" color="#1f86ff" title="Install the app" text="Play full-screen from your home screen or desktop, and offline once it has loaded. Progress stays on this device.">
          {app.installed ? (
            <p className="text-sm font-extrabold text-emerald-400">
              <Icon name="check" /> {isStandalone() ? "You're playing the installed app." : "Installed on this device — open it from your home screen or apps."}
            </p>
          ) : app.mode === "prompt" ? (
            <Button variant="primary" className="w-full sm:w-auto" onClick={app.install}>
              <Icon name="download" /> Install Elementide
            </Button>
          ) : app.mode ? (
            <InstallSteps mode={app.mode} />
          ) : (
            <p className="rounded-[0.9rem] border-[3px] border-outline bg-slate-950 p-3 text-sm text-slate-300">
              This browser can't install apps, or hasn't offered to yet. Open the game in Chrome, Edge or Samsung Internet (or Safari on iPhone, iPad and Mac), or look for
              "Install" in the browser's menu.
            </p>
          )}
        </Section>

        <Section icon="refresh" color="#53ce17" title="Updates" text="New versions download in the background. Switch whenever you like — your progress is kept.">
          <div className="flex flex-wrap items-center gap-3">
            <span className="ec-tag tabular !text-sm">Version {appUpdate.current}</span>
            {appUpdate.available ? (
              <Button variant="success" onClick={appUpdate.update}>
                <Icon name="refresh" strokeWidth={3} /> Update{appUpdate.latest ? ` to ${appUpdate.latest}` : ""}
              </Button>
            ) : (
              <Button
                variant="secondary"
                disabled={appUpdate.checking}
                onClick={() => appUpdate.check().then(() => setChecked(true))}
              >
                <Icon name="refresh" strokeWidth={3} /> {appUpdate.checking ? "Checking…" : "Check for updates"}
              </Button>
            )}
          </div>
          {checked && !appUpdate.available && !appUpdate.checking && (
            <p className="mt-2 text-sm font-extrabold text-emerald-400">
              <Icon name="check" /> {appUpdate.latest ? "You're on the latest version." : "Couldn't reach the server — try again when you're online."}
            </p>
          )}
        </Section>

        <Section icon="workshop" color="#5b5f94" title="Developer tools" text="Debug views used while building the game.">
          <ul className="space-y-2 text-sm">
            <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link to="/dev" className={buttonClass("neutral", "sm")}>Debug battle</Link> <span className="text-slate-300">both hands visible, AI card scores</span>
            </li>
            <li className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link to="/gen" className={buttonClass("neutral", "sm")}>Card pool generator</Link> <span className="text-slate-300">regenerate cards.json</span>
            </li>
            <li>
              <Link to="/demo" className={buttonClass("neutral", "sm")}>Card showcase</Link>
            </li>
          </ul>
        </Section>

        <Section
          icon="refresh"
          color="#ef3b4a"
          title="Reset progress"
          text="Deletes your level, collection, decks, shards and stats, and starts over with the starter set. Your match logs are kept. Progress is saved in this browser only."
        >
          <Button variant="danger" className="w-full sm:w-auto" onClick={() => setConfirmReset(true)}>
            Reset progress
          </Button>
          {resetDone && <p className="mt-2 text-sm font-extrabold text-emerald-400">Progress reset.</p>}
        </Section>

        <Section
          icon="trash"
          color="#ef3b4a"
          title="Clear all data"
          text="Deletes everything Elementide has saved in this browser — progress, collection, decks, custom cards, settings, your name and all match logs — as if you were playing for the first time."
        >
          <Button variant="danger" className="w-full sm:w-auto" onClick={() => setConfirmClear(true)}>
            <Icon name="trash" /> Clear all data
          </Button>
        </Section>
      </div>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset all progress?">
        <p className="mb-4 text-center text-slate-300">This can't be undone.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="neutral" onClick={() => setConfirmReset(false)}>Cancel</Button>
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
          <Button variant="neutral" onClick={() => setConfirmClear(false)}>Cancel</Button>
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
