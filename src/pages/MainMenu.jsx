import React from "react";
import { Link } from "react-router-dom";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import { LevelBadge, ShardBadge, XpBar } from "../components/ui";
import { CARDS } from "../scripts/cardPool";
import { FEATURES, MILESTONES, nextMilestone } from "../scripts/journey";
import { getOpponent } from "../scripts/opponents";
import { nextChallenge, uniqueOwned } from "../scripts/progression";
import { useProfile } from "../state/ProfileContext";

const MENU = [
  { to: "/play", icon: "⚔️", label: "Duel", hint: "Pick any unlocked opponent" },
  { to: "/journey", icon: "🗺️", label: "Journey", hint: "Levels, rivals and rewards" },
  { to: "/decks", icon: "🃏", label: "Decks", hint: "Build and edit decks", feature: "deckBuilder" },
  { to: "/collection", icon: "📚", label: "Collection", hint: "Your cards, packs, crafting" },
  { to: "/stats", icon: "📈", label: "Stats", hint: "Record and match history" },
  { to: "/how-to-play", icon: "📖", label: "How to Play", hint: "Rules and tips" },
  { to: "/settings", icon: "⚙️", label: "Settings", hint: "Name, speed, reset" },
];

function milestoneLabel(m) {
  return m.kind === "opponent" ? `New rival: ${m.title}` : m.title;
}

export default function MainMenu() {
  const { profile, level } = useProfile();
  const { stats } = profile;
  const challenger = nextChallenge(profile);
  const beaten = profile.stats.byOpponent[challenger.id]?.wins > 0;
  const upcoming = nextMilestone(level);
  const upcomingOpponent = upcoming?.kind === "opponent" ? getOpponent(upcoming.opponentId) : null;

  return (
    <div className="min-h-screen bg-slate-950 bg-[radial-gradient(ellipse_at_top,_#1e293b,_#020617_65%)] text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-6">
        {/* Player bar */}
        <header className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 backdrop-blur">
          <Portrait portrait={PLAYER_PORTRAIT} size={64} title="You" />
          <div className="min-w-[12rem] flex-1">
            <div className="flex items-center gap-2">
              <LevelBadge level={level} />
              <span className="text-lg font-bold">{profile.playerName}</span>
            </div>
            <XpBar xp={profile.xp} className="mt-2 max-w-sm" />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <ShardBadge />
            {profile.freePacks > 0 && (
              <Link to="/collection" className="rounded-full bg-fuchsia-900/70 px-3 py-1 font-semibold text-fuchsia-100">
                🎁 {profile.freePacks} free pack{profile.freePacks > 1 ? "s" : ""}
              </Link>
            )}
            <span className="rounded-full bg-slate-800 px-3 py-1">
              🏆 {stats.wins}W · {stats.losses}L
            </span>
            <span className="rounded-full bg-slate-800 px-3 py-1">
              📚 {uniqueOwned(profile)}/{CARDS.length}
            </span>
          </div>
        </header>

        <h1 className="mt-8 text-center text-5xl font-black tracking-tight sm:text-6xl">
          Element <span className="bg-gradient-to-r from-amber-300 to-orange-500 bg-clip-text text-transparent">Clash</span>
        </h1>
        <p className="mt-1 text-center text-slate-400">🔥 💧 🌿 🌪️ A duel of the four elements</p>

        {/* Next challenge */}
        <section className="mt-8 overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/40 p-5 sm:flex sm:items-center sm:gap-6">
          <Portrait portrait={challenger.portrait} size={128} title={challenger.name} className="mx-auto drop-shadow-xl sm:mx-0" />
          <div className="mt-4 flex-1 text-center sm:mt-0 sm:text-left">
            <div className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              {beaten ? "Rematch" : stats.played === 0 ? "Your first duel" : "Next challenge"}
            </div>
            <h2 className="text-2xl font-bold">{challenger.name}</h2>
            <p className="text-sm text-slate-400">
              {challenger.title} · {challenger.personality}
            </p>
            <p className="mt-2 italic text-slate-300">“{challenger.lines.intro[0]}”</p>
          </div>
          <Link
            to={`/play?opponent=${challenger.id}`}
            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-lg font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:-translate-y-0.5 hover:bg-amber-400 sm:mt-0"
          >
            ⚔️ Duel
          </Link>
        </section>

        {upcoming && (
          <Link
            to="/journey"
            className="mt-3 flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-3 text-sm hover:border-slate-600"
          >
            {upcomingOpponent ? (
              <Portrait portrait={upcomingOpponent.portrait} size={36} dim title="Locked rival" />
            ) : (
              <span className="text-2xl">{upcoming.icon}</span>
            )}
            <span className="flex-1">
              <span className="text-slate-400">Level {upcoming.level}: </span>
              <span className="font-semibold">{upcomingOpponent ? "A new rival appears" : milestoneLabel(upcoming)}</span>
              {MILESTONES.filter((m) => m.level === upcoming.level).length > 1 && (
                <span className="text-slate-400"> and more</span>
              )}
            </span>
            <span className="text-slate-400">Journey →</span>
          </Link>
        )}

        {/* Menu */}
        <nav className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Main menu">
          {MENU.map((item) => {
            const lockedAt = item.feature && level < FEATURES[item.feature].level ? FEATURES[item.feature].level : null;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 transition hover:-translate-y-0.5 hover:border-slate-600 hover:bg-slate-800/80"
              >
                <span className="text-2xl transition group-hover:scale-110">{item.icon}</span>
                <span className="min-w-0">
                  <span className="block font-bold">
                    {item.label} {lockedAt && <span className="text-xs font-normal text-slate-500">🔒 Lv {lockedAt}</span>}
                  </span>
                  <span className="block truncate text-xs text-slate-400">{item.hint}</span>
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
