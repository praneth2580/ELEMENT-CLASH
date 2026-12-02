import React from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import { LevelBadge, Panel, ShardBadge, TAB_BAR_SPACE, TabBar, XpBar } from "../components/ui";
import { BASE_TOTAL } from "../cards/core/registry";
import { FEATURES, milestonesAt, nextMilestone } from "../scripts/journey";
import { getOpponent } from "../scripts/opponents";
import { nextChallenge, uniqueOwned } from "../scripts/progression";
import { trackStatus } from "../scripts/rewards";
import { currentBeat, currentDuel, storyProgress } from "../scripts/story";
import { CHAPTERS } from "../story/chapters";
import { speakerInfo } from "../story/speakers";
import { useProfile } from "../state/ProfileContext";
import useInstallPrompt from "../hooks/useInstallPrompt";

const MENU = [
  { to: "/story", icon: "book", label: "Story", hint: "Chapters, choices and endings" },
  { to: "/play", icon: "swords", label: "Duel", hint: "Challenge any rival you've met" },
  { to: "/journey", icon: "map", label: "Journey", hint: "Levels, rivals and rewards" },
  { to: "/rift", icon: "summon", label: "The Rift", hint: "Endless runs: how deep can you go?", feature: "rift" },
  { to: "/rewards", icon: "crown", label: "Rewards", hint: "Essence, chests and titles" },
  { to: "/decks", icon: "deck", label: "Decks", hint: "Build and edit decks", feature: "deckBuilder" },
  { to: "/collection", icon: "collection", label: "Collection", hint: "Cards, upgrades, fusion" },
  { to: "/workshop", icon: "workshop", label: "Workshop", hint: "Design your own cards" },
  { to: "/stats", icon: "stats", label: "Stats", hint: "Record and match history" },
  { to: "/how-to-play", icon: "book", label: "How to Play", hint: "Rules and tips" },
  { to: "/settings", icon: "gear", label: "Settings", hint: "Name, speed, reset" },
];

function milestoneLabel(m) {
  return m.kind === "opponent" ? `New rival: ${m.title}` : m.title;
}

/** Game logo: engraved title over the four-element sigil. */
function Logo() {
  return (
    <div className="relative mx-auto mt-6 max-w-md text-center sm:mt-10">
      <svg viewBox="0 0 200 60" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-full -translate-x-1/2 -translate-y-1/2 opacity-60 sm:w-[130%]" aria-hidden="true">
        <defs>
          <radialGradient id="logo-glow">
            <stop offset="0" stopColor="#d4ab4a" stopOpacity="0.35" />
            <stop offset="1" stopColor="#d4ab4a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="30" rx="100" ry="30" fill="url(#logo-glow)" />
      </svg>
      <div className="flex items-center justify-center gap-3 text-amber-500/70">
        <span className="h-px w-10 bg-gradient-to-r from-transparent to-amber-500/70 sm:w-16" />
        <span className="flex gap-2 text-sm">
          <Icon name="fire" className="text-orange-400" />
          <Icon name="water" className="text-sky-300" />
          <Icon name="earth" className="text-lime-400" />
          <Icon name="air" className="text-cyan-200" />
        </span>
        <span className="h-px w-10 bg-gradient-to-l from-transparent to-amber-500/70 sm:w-16" />
      </div>
      <h1 className="mt-2 font-display text-4xl font-black uppercase leading-none tracking-[0.08em] sm:text-6xl">
        <span className="bg-gradient-to-b from-slate-100 via-slate-300 to-slate-500 bg-clip-text text-transparent drop-shadow-[0_2px_0_#000]">Element</span>{" "}
        <span className="bg-gradient-to-b from-amber-100 via-amber-300 to-amber-600 bg-clip-text text-transparent drop-shadow-[0_2px_0_#000]">Clash</span>
      </h1>
      <p className="mt-2 font-display text-[11px] uppercase tracking-[0.35em] text-slate-400 sm:text-xs">A duel of the four elements</p>
    </div>
  );
}

/** The main call to action while the story is unfinished: the current chapter and who waits in it. */
function StoryCard({ profile, story }) {
  const chapter = CHAPTERS[profile.story.chapter];
  const duel = currentDuel(profile.story);
  // Whoever you'll face, or the first character speaking in the current scene.
  const scene = currentBeat(profile.story)?.beat;
  const speaker = scene?.lines?.map((l) => (Array.isArray(l) ? l[0] : l.line[0])).find((id) => id !== "narrator");
  const face = duel ? { portrait: duel.opponent.portrait, name: duel.opponent.name } : speaker ? speakerInfo(speaker, profile.playerName) : null;
  const fresh = profile.story.chapter === 0 && profile.story.beat === 0;
  return (
    <Panel gold className="mt-6 overflow-hidden p-4 sm:mt-10 sm:flex sm:items-center sm:gap-6 sm:p-5">
      <div className="relative flex items-center gap-4 sm:contents">
        {face?.portrait ? (
          <Portrait portrait={face.portrait} size={128} title={face.name ?? "Story"} className="relative h-[88px] w-[88px] drop-shadow-xl sm:h-32 sm:w-32" />
        ) : (
          <span className="flex h-[88px] w-[88px] items-center justify-center text-5xl text-amber-300 sm:h-32 sm:w-32">
            <Icon name="book" />
          </span>
        )}
        <div className="relative min-w-0 flex-1">
          <div className="ec-label !text-amber-300">
            {chapter.act === "main"
              ? `Chapter ${story.chapterNo} of ${CHAPTERS.filter((c) => c.act === "main").length} · ${chapter.subtitle}`
              : `${chapter.subtitle} · The region acts`}
          </div>
          <h2 className="font-display text-xl font-bold text-amber-50 sm:text-2xl">{story.title}</h2>
          <p className="text-sm text-slate-400">{duel ? `Next: a duel with ${duel.opponent.name}` : fresh ? "The wind is blowing from all four directions at once." : "The story continues."}</p>
        </div>
      </div>
      <Link
        to="/story"
        className="relative mt-4 flex min-h-[52px] items-center justify-center gap-2 rounded-md border border-amber-200/70 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 px-6 py-3 font-display text-base font-black uppercase tracking-[0.12em] text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,.55),0_2px_0_#33270d,0_8px_24px_-6px_rgba(212,171,74,.7)] transition hover:-translate-y-0.5 hover:from-amber-200 active:translate-y-px sm:mt-0"
      >
        <Icon name="book" aria-hidden="true" />
        <span>{fresh ? "Begin the story" : "Continue the story"}</span>
      </Link>
    </Panel>
  );
}

export default function MainMenu() {
  const { profile, level } = useProfile();
  const { stats } = profile;
  const app = useInstallPrompt();
  const challenger = nextChallenge(profile);
  const beaten = challenger ? profile.stats.byOpponent[challenger.id]?.wins > 0 : false;
  const story = storyProgress(profile.story);
  const upcoming = nextMilestone(level);
  const upcomingOpponent = upcoming?.opponentId ? getOpponent(upcoming.opponentId) : null;
  const chests = trackStatus(profile).ready;

  return (
    <div className="min-h-[100dvh] text-slate-100">
      <div className={`mx-auto max-w-5xl px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-4 sm:pt-6 ${TAB_BAR_SPACE}`}>
        {/* Player bar */}
        <Panel as="header" className="p-3 sm:flex sm:items-center sm:gap-4 sm:p-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Portrait portrait={PLAYER_PORTRAIT} size={64} title="You" className="h-[52px] w-[52px] sm:h-16 sm:w-16" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <LevelBadge level={level} />
                <span className="truncate font-display text-base font-bold text-amber-50 sm:text-lg">{profile.playerName}</span>
                <ShardBadge className="ml-auto sm:hidden" />
              </div>
              {profile.track?.activeTitle && <div className="mt-0.5 truncate text-xs text-amber-300/80">{profile.track.activeTitle}</div>}
              <XpBar xp={profile.xp} className="mt-2 sm:max-w-sm" />
            </div>
          </div>
          <div className="no-scrollbar -mx-3 mt-3 flex items-center gap-2 overflow-x-auto px-3 sm:mx-0 sm:mt-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            <ShardBadge className="hidden sm:inline-flex" />
            {app.installable && !app.installed && (
              <button type="button" onClick={() => app.install()} className="ec-tag !border-amber-500/60 !text-amber-200">
                <Icon name="download" /> Install app
              </button>
            )}
            {chests > 0 && (
              <Link to="/rewards" className="ec-tag !border-fuchsia-500/60 !text-fuchsia-200">
                <Icon name="pack" /> {chests} chest{chests > 1 ? "s" : ""} ready
              </Link>
            )}
            {profile.rift?.current && (
              <Link to="/rift" className="ec-tag !border-violet-500/60 !text-violet-200">
                <Icon name="summon" /> Rift run · depth {profile.rift.current.depth}
              </Link>
            )}
            {profile.freePacks > 0 && (
              <Link to="/collection" className="ec-tag !border-fuchsia-500/60 !text-fuchsia-200">
                <Icon name="pack" /> {profile.freePacks} free pack{profile.freePacks > 1 ? "s" : ""}
              </Link>
            )}
            <span className="ec-tag">
              <Icon name="trophy" className="text-amber-400" /> {stats.wins}W · {stats.losses}L
            </span>
            <span className="ec-tag">
              <Icon name="collection" className="text-amber-400" /> {uniqueOwned(profile)}/{BASE_TOTAL}
            </span>
          </div>
        </Panel>

        <Logo />

        {!story.finished ? (
          <StoryCard profile={profile} story={story} />
        ) : challenger ? (
        /* Next challenge */
        <Panel gold className="mt-6 overflow-hidden p-4 sm:mt-10 sm:flex sm:items-center sm:gap-6 sm:p-5">
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{ background: `radial-gradient(circle at 12% 50%, ${challenger.portrait.bg[1]}, transparent 55%)` }}
          />
          <div className="relative flex items-center gap-4 sm:contents">
            <Portrait portrait={challenger.portrait} size={128} title={challenger.name} className="relative h-[88px] w-[88px] drop-shadow-xl sm:h-32 sm:w-32" />
            <div className="relative min-w-0 flex-1">
              <div className="ec-label !text-amber-300">{beaten ? "Rematch" : stats.played === 0 ? "Your first duel" : "Next challenge"}</div>
              <h2 className="font-display text-xl font-bold text-amber-50 sm:text-2xl">{challenger.name}</h2>
              <p className="text-sm text-slate-400">
                {challenger.title} · {challenger.personality}
              </p>
              <p className="mt-2 hidden font-serif italic text-slate-300 sm:block">“{challenger.lines.intro[0]}”</p>
            </div>
          </div>
          <p className="relative mt-3 font-serif text-sm italic text-slate-300 sm:hidden">“{challenger.lines.intro[0]}”</p>
          <Link
            to={`/play?opponent=${challenger.id}`}
            className="relative mt-4 flex min-h-[52px] items-center justify-center gap-2 rounded-md border border-amber-200/70 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 px-6 py-3 font-display text-base font-black uppercase tracking-[0.12em] text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,.55),0_2px_0_#33270d,0_8px_24px_-6px_rgba(212,171,74,.7)] transition hover:-translate-y-0.5 hover:from-amber-200 active:translate-y-px sm:mt-0"
          >
            <Icon name="swords" aria-hidden="true" />
            <span>Enter the duel</span>
          </Link>
        </Panel>
        ) : null}

        {upcoming && (
          <Link to="/journey" className="ec-panel mt-3 flex items-center gap-3 px-3 py-3 text-sm hover:border-amber-500/40 sm:px-4">
            {upcomingOpponent ? (
              <Portrait portrait={upcomingOpponent.portrait} size={36} dim title="Locked rival" className="shrink-0" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center text-xl text-amber-300">
                <Icon name={upcoming.icon} />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="text-slate-500">Level {upcoming.level}: </span>
              <span className="font-semibold text-slate-100">{upcomingOpponent ? (upcomingOpponent.generated ? "Something waits on the road" : "A new rival appears") : milestoneLabel(upcoming)}</span>
              {milestonesAt(upcoming.level).length > 1 && <span className="text-slate-500"> and more</span>}
            </span>
            <Icon name="forward" className="shrink-0 text-slate-500" />
          </Link>
        )}

        {/* Menu */}
        <nav className="mt-6 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4" aria-label="Main menu">
          {MENU.map((item) => {
            const lockedAt = item.feature && level < FEATURES[item.feature].level ? FEATURES[item.feature].level : null;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="ec-panel group flex min-h-[64px] flex-col items-center gap-1.5 px-2 py-2.5 text-center transition wide:flex-row wide:gap-3 wide:px-3 wide:py-3 wide:text-left hover:-translate-y-0.5 hover:border-amber-500/50 active:translate-y-px sm:px-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border wide:h-10 wide:w-10 border-amber-500/30 bg-slate-950 text-xl text-amber-300 transition group-hover:border-amber-400/70 group-hover:shadow-[0_0_14px_-2px_rgba(212,171,74,.6)]">
                  <Icon name={item.icon} />
                </span>
                <span className="min-w-0 max-w-full">
                  <span className="block font-display text-[13px] font-bold uppercase tracking-[0.04em] text-slate-100 wide:text-sm wide:tracking-[0.06em]">
                    {item.label}{" "}
                    {lockedAt && (
                      <span className="whitespace-nowrap font-sans text-[10px] font-normal normal-case tracking-normal text-slate-500">
                        <Icon name="lock" /> Lv {lockedAt}
                      </span>
                    )}
                  </span>
                  <span className="hidden truncate text-xs text-slate-500 sm:block">{item.hint}</span>
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
      <TabBar />
    </div>
  );
}
