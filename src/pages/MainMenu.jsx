// The home screen, laid out the way card-battler hubs usually are:
//   1. a slim player bar (who you are, level, currency, settings);
//   2. one big "what to do next" hero with a single gold button;
//   3. the game modes as large tiles that say where you are in each;
//   4. progress you're working towards (the next chest and the next unlock);
//   5. your deck on show, with free packs to open;
//   6. everything else as small shortcuts.
// Anything waiting for you (a chest, free packs, a Rift run) is marked with a badge.

import React from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import Card from "../components/Card";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import { ElementIcon, LevelBadge, Panel, ShardBadge, XpBar } from "../components/ui";
import { FEATURES, milestonesAt, nextMilestone } from "../scripts/journey";
import { getCard } from "../scripts/cardPool";
import { deckSummary } from "../scripts/deckRules";
import { getOpponent } from "../scripts/opponents";
import { nextChallenge } from "../scripts/progression";
import { chestTier, trackStatus } from "../scripts/rewards";
import { currentBeat, currentDuel, storyProgress } from "../scripts/story";
import { CHAPTERS } from "../story/chapters";
import { speakerInfo } from "../story/speakers";
import { useProfile } from "../state/ProfileContext";
import useInstallPrompt from "../hooks/useInstallPrompt";
import useDocumentTitle from "../hooks/useDocumentTitle";

const CTA =
  "relative flex min-h-[52px] items-center justify-center gap-2 rounded-md border border-amber-200/70 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 px-6 py-3 font-display text-base font-black uppercase tracking-[0.12em] text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,.55),0_2px_0_#33270d,0_8px_24px_-6px_rgba(212,171,74,.7)] transition hover:-translate-y-0.5 hover:from-amber-200 active:translate-y-px";

const MAIN_CHAPTERS = CHAPTERS.filter((c) => c.act === "main").length;
const RARITY_ORDER = { Legendary: 5, Epic: 4, Rare: 3, Uncommon: 2, Common: 1 };

const milestoneLabel = (m) => (m.kind === "opponent" ? `New rival: ${m.title}` : m.title);

/** A small count on a corner, for things waiting for you. */
function Badge({ children, className = "" }) {
  return (
    <span
      className={`absolute -right-1.5 -top-1.5 z-10 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full border border-rose-200/70 bg-rose-500 px-1 text-[11px] font-black leading-none text-white shadow-[0_0_10px_rgba(244,63,94,.7)] ${className}`}
    >
      {children}
    </span>
  );
}

/** The game's name, small, beside its emblem: the home screen is for playing, not for the logo. */
function Wordmark() {
  return (
    <h1 className="flex items-center justify-center gap-2.5 font-display text-lg font-black uppercase leading-none tracking-[0.12em] sm:text-xl">
      <img src={`${process.env.PUBLIC_URL}/logo.svg`} alt="" width="36" height="36" className="h-8 w-8 drop-shadow-[0_0_10px_rgba(212,171,74,.35)] sm:h-9 sm:w-9" />
      <span>
        <span className="bg-gradient-to-b from-slate-100 to-slate-400 bg-clip-text text-transparent">Element</span>{" "}
        <span className="bg-gradient-to-b from-amber-100 to-amber-500 bg-clip-text text-transparent">Clash</span>
      </span>
    </h1>
  );
}

/** Who you are: portrait, level and XP, shards, and settings in the corner. */
function PlayerBar({ profile, level }) {
  return (
    <Panel as="header" className="flex items-center gap-3 p-2.5 sm:p-3">
      <Link to="/stats" className="shrink-0" aria-label="Your record">
        <Portrait portrait={PLAYER_PORTRAIT} size={56} title="You" className="h-11 w-11 sm:h-14 sm:w-14" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <LevelBadge level={level} className="!h-6 !min-w-[1.5rem] !text-xs" />
          <span className="truncate font-display text-sm font-bold text-amber-50 sm:text-base">{profile.playerName}</span>
          {profile.track?.activeTitle && <span className="hidden truncate text-xs text-amber-300/80 sm:inline">· {profile.track.activeTitle}</span>}
        </div>
        <XpBar xp={profile.xp} className="mt-1.5 max-w-xs [&>div:last-child]:mt-0.5 [&>div:last-child]:text-[11px]" />
      </div>
      <ShardBadge />
      <Link
        to="/settings"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-xl text-slate-400 hover:bg-slate-800 hover:text-amber-200"
        aria-label="Settings"
        title="Settings"
      >
        <Icon name="gear" />
      </Link>
    </Panel>
  );
}

/** The hero while the story is unfinished: the current chapter and who waits in it. */
function StoryHero({ profile, story }) {
  const chapter = CHAPTERS[profile.story.chapter];
  const duel = currentDuel(profile.story);
  // Whoever you'll face, or the first character speaking in the current scene.
  const scene = currentBeat(profile.story)?.beat;
  const speaker = scene?.lines?.map((l) => (Array.isArray(l) ? l[0] : l.line[0])).find((id) => id !== "narrator");
  const face = duel ? { portrait: duel.opponent.portrait, name: duel.opponent.name } : speaker ? speakerInfo(speaker, profile.playerName) : null;
  const fresh = profile.story.chapter === 0 && profile.story.beat === 0;
  return (
    <Hero
      face={face}
      label={
        chapter.act === "main"
          ? `Chapter ${story.chapterNo} of ${MAIN_CHAPTERS} · ${chapter.subtitle}`
          : `${chapter.subtitle} · The region acts`
      }
      title={story.title}
      text={duel ? `Next: a duel with ${duel.opponent.name}` : fresh ? "The wind is blowing from all four directions at once." : "The story continues."}
      to="/story"
      icon="book"
      action={fresh ? "Begin the story" : "Continue the story"}
    />
  );
}

/** The one big thing to do next, with its gold button. */
function Hero({ face, glow, label, title, text, quote, to, icon, action }) {
  return (
    <Panel gold className="home-hero relative mt-3 overflow-hidden p-4 sm:mt-4 sm:flex sm:items-center sm:gap-6 sm:p-6">
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{ background: `radial-gradient(circle at 12% 50%, ${glow ?? face?.portrait?.bg?.[1] ?? "rgba(212,171,74,.35)"}, transparent 60%)` }}
      />
      <div className="relative flex items-center gap-4 sm:contents">
        {face?.portrait ? (
          <Portrait portrait={face.portrait} size={128} title={face.name ?? title} className="relative h-[84px] w-[84px] shrink-0 drop-shadow-xl sm:h-32 sm:w-32" />
        ) : (
          <span className="flex h-[84px] w-[84px] shrink-0 items-center justify-center text-5xl text-amber-300 sm:h-32 sm:w-32">
            <Icon name={icon} />
          </span>
        )}
        <div className="relative min-w-0 flex-1">
          <div className="ec-label !text-amber-300">{label}</div>
          <h2 className="font-display text-xl font-bold text-amber-50 sm:text-2xl">{title}</h2>
          <p className="text-sm text-slate-300">{text}</p>
          {quote && <p className="mt-2 hidden font-serif italic text-slate-300 sm:block">“{quote}”</p>}
        </div>
      </div>
      {quote && <p className="relative mt-3 font-serif text-sm italic text-slate-300 sm:hidden">“{quote}”</p>}
      <Link to={to} className={`${CTA} mt-4 sm:mt-0 sm:min-w-[15rem]`}>
        <Icon name={icon} aria-hidden="true" />
        <span>{action}</span>
      </Link>
    </Panel>
  );
}

/** A game mode as a big tile that says where you are in it. */
function ModeTile({ to, icon, name, status, progress, tone, lockedAt, live }) {
  return (
    <Link
      to={to}
      className={`mode-tile group relative flex min-h-[7.5rem] flex-col justify-end overflow-hidden rounded-xl border p-3 transition hover:-translate-y-0.5 active:translate-y-px sm:min-h-[9rem] sm:p-4 ${
        lockedAt ? "is-locked" : ""
      }`}
      style={{ "--tone": tone }}
    >
      <Icon name={icon} className="mode-tile-mark" aria-hidden="true" />
      {live && (
        <span className="absolute right-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-100">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300" /> Live
        </span>
      )}
      <span className="relative font-display text-sm font-black uppercase tracking-[0.08em] text-amber-50 sm:text-lg">{name}</span>
      <span className="relative mt-0.5 text-[11px] leading-snug text-slate-300 sm:text-xs">
        {lockedAt ? (
          <>
            <Icon name="lock" /> Level {lockedAt}
          </>
        ) : (
          status
        )}
      </span>
      {/* Every tile keeps the bar's room, so their names line up. */}
      <span className={`relative mt-2 block h-1 overflow-hidden rounded-full ${progress != null && !lockedAt ? "bg-black/50" : ""}`}>
        {progress != null && !lockedAt && <span className="block h-full rounded-full bg-[var(--tone)]" style={{ width: `${Math.round(progress * 100)}%` }} />}
      </span>
    </Link>
  );
}

/** The reward track: how close the next chest is, or a glowing "open" when one is ready. */
function ChestProgress({ profile }) {
  const t = trackStatus(profile);
  const tier = chestTier(t.next.n);
  const ready = t.ready > 0;
  return (
    <Link
      to="/rewards"
      className={`ec-panel relative flex items-center gap-3 px-3 py-3 transition hover:border-amber-500/40 sm:px-4 ${ready ? "chest-ready" : ""}`}
    >
      {ready && <span className="chest-glow" aria-hidden="true" />}
      {ready && <Badge>{t.ready}</Badge>}
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-950 text-2xl" style={{ color: tier.color }}>
        <Icon name="pack" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-100">
          {ready ? `${t.ready} chest${t.ready > 1 ? "s" : ""} ready to open` : `Chest ${t.next.n} · ${tier.name}`}
        </span>
        {ready ? (
          <span className="block text-xs text-amber-300">Tap to open</span>
        ) : (
          <>
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-950">
              <span className="block h-full rounded-full bg-gradient-to-r from-fuchsia-700 to-fuchsia-300" style={{ width: `${Math.round(t.next.progress * 100)}%` }} />
            </span>
            <span className="mt-1 block text-[11px] text-slate-500">
              {t.next.into} / {t.next.cost} essence
            </span>
          </>
        )}
      </span>
      <Icon name="forward" className="shrink-0 text-slate-500" />
    </Link>
  );
}

/** The next thing your level unlocks. */
function NextUnlock({ level }) {
  const upcoming = nextMilestone(level);
  if (!upcoming) return null;
  const rival = upcoming.opponentId ? getOpponent(upcoming.opponentId) : null;
  return (
    <Link to="/journey" className="ec-panel flex items-center gap-3 px-3 py-3 transition hover:border-amber-500/40 sm:px-4">
      {rival ? (
        <Portrait portrait={rival.portrait} size={44} dim title="Locked rival" className="h-11 w-11 shrink-0" />
      ) : (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-slate-950 text-2xl text-amber-300">
          <Icon name={upcoming.icon} />
        </span>
      )}
      <span className="min-w-0 flex-1 text-sm">
        <span className="block text-[11px] uppercase tracking-wider text-slate-500">Level {upcoming.level} unlocks</span>
        <span className="font-semibold text-slate-100">
          {rival ? (rival.generated ? "Something waits on the road" : "A new rival appears") : milestoneLabel(upcoming)}
        </span>
        {milestonesAt(upcoming.level).length > 1 && <span className="text-slate-500"> and more</span>}
      </span>
      <Icon name="forward" className="shrink-0 text-slate-500" />
    </Link>
  );
}

/** Your active deck on show: its three rarest cards fanned out, its elements, and packs to open. */
function DeckShowcase({ profile }) {
  const deck = profile.decks.find((d) => d.id === profile.activeDeckId) ?? profile.decks[0];
  if (!deck) return null;
  const cards = [...new Set(deck.cards)].map(getCard).filter(Boolean);
  const shown = [...cards].sort((a, b) => (RARITY_ORDER[b.rarity] ?? 0) - (RARITY_ORDER[a.rarity] ?? 0) || b.value - a.value).slice(0, 3);
  const { elements } = deckSummary(deck.cards);
  return (
    <Panel className="mt-3 flex items-center gap-4 overflow-hidden p-3 sm:p-4">
      <div className="deck-showcase relative h-[7.5rem] w-[9.5rem] shrink-0 sm:h-[9rem] sm:w-[11rem]" aria-hidden="true">
        {shown.map((card, i) => (
          <div key={card.id} className="absolute bottom-0 left-1/2" style={{ "--i": i - (shown.length - 1) / 2, zIndex: i }}>
            <Card {...card} size="back" />
          </div>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] uppercase tracking-wider text-slate-500">Your deck</div>
        <div className="truncate font-display text-base font-bold text-amber-50 sm:text-lg">{deck.name}</div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-300">
          {Object.entries(elements)
            .filter(([, n]) => n > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([el, n]) => (
              <span key={el}>
                <ElementIcon element={el} titled /> {n}
              </span>
            ))}
          <span className="text-slate-500">{deck.cards.length} cards</span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Link to="/play" className="ec-tag hover:!border-amber-500/60">
            <Icon name="swords" /> Change deck
          </Link>
          {profile.freePacks > 0 && (
            <Link to="/collection" className="ec-tag relative !border-fuchsia-500/60 !text-fuchsia-200">
              <Icon name="pack" /> Open {profile.freePacks} free pack{profile.freePacks > 1 ? "s" : ""}
            </Link>
          )}
        </div>
      </div>
    </Panel>
  );
}

// The install button says what installing means on this device.
const INSTALL_LABELS = {
  prompt: { icon: "download", label: "Install the app" },
  ios: { icon: "addSquare", label: "Add to Home Screen" },
  "mac-safari": { icon: "download", label: "Add to Dock" },
  menu: { icon: "download", label: "Install the app" },
};

export default function MainMenu() {
  const { profile, level } = useProfile();
  useDocumentTitle(null);
  const { stats } = profile;
  const app = useInstallPrompt();
  const challenger = nextChallenge(profile);
  const beaten = challenger ? profile.stats.byOpponent[challenger.id]?.wins > 0 : false;
  const story = storyProgress(profile.story);
  const chests = trackStatus(profile).ready;
  const rift = profile.rift;
  const riftLock = level < FEATURES.rift.level ? FEATURES.rift.level : null;
  const deckLock = level < FEATURES.deckBuilder.level ? FEATURES.deckBuilder.level : null;

  const more = [
    { to: "/journey", icon: "map", label: "Journey" },
    { to: "/collection", icon: "collection", label: "Cards", badge: profile.freePacks },
    { to: "/decks", icon: "deck", label: "Decks", lockedAt: deckLock },
    { to: "/rewards", icon: "crown", label: "Rewards", badge: chests },
    { to: "/workshop", icon: "workshop", label: "Workshop" },
    { to: "/stats", icon: "stats", label: "Stats" },
    { to: "/how-to-play", icon: "info", label: "How to play" },
    { to: "/settings", icon: "gear", label: "Settings" },
  ];

  return (
    <div className="home-bg min-h-[100dvh] text-slate-100">
      <div className={`mx-auto max-w-5xl px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] sm:px-4 sm:pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-8`}>
        <PlayerBar profile={profile} level={level} />

        <div className="mt-4 sm:mt-5">
          <Wordmark />
        </div>

        {!story.finished ? (
          <StoryHero profile={profile} story={story} />
        ) : challenger ? (
          <Hero
            face={{ portrait: challenger.portrait, name: challenger.name }}
            label={beaten ? "Rematch" : stats.played === 0 ? "Your first duel" : "Next challenge"}
            title={challenger.name}
            text={`${challenger.title} · ${challenger.personality}`}
            quote={challenger.lines.intro[0]}
            to={`/play?opponent=${challenger.id}`}
            icon="swords"
            action="Enter the duel"
          />
        ) : null}

        {/* Game modes */}
        <nav className="mt-3 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Game modes">
          <ModeTile
            to="/story"
            icon="book"
            name="Story"
            tone="#d4ab4a"
            status={
              story.finished
                ? `Finished · ${profile.story.endings.length} ending${profile.story.endings.length === 1 ? "" : "s"}`
                : story.act === "main"
                  ? `Chapter ${story.chapterNo} of ${MAIN_CHAPTERS}`
                  : "The region acts"
            }
            progress={story.finished ? 1 : (story.chapterNo - 1) / story.total}
          />
          <ModeTile to="/play" icon="swords" name="Duel" tone="#f97316" status={stats.played ? `${stats.wins} won · ${stats.losses} lost` : "Face any rival you've met"} />
          <ModeTile
            to="/rift"
            icon="summon"
            name="The Rift"
            tone="#a78bfa"
            lockedAt={riftLock}
            live={Boolean(rift?.current)}
            status={rift?.current ? `Run in progress · depth ${rift.current.depth}` : rift?.best ? `Best depth ${rift.best}` : "Endless runs"}
          />
        </nav>

        {/* What you're working towards */}
        <div className="mt-3 grid gap-2 sm:grid-cols-2 sm:gap-3">
          <ChestProgress profile={profile} />
          <NextUnlock level={level} />
        </div>

        <DeckShowcase profile={profile} />

        {/* Everything else */}
        <nav className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8" aria-label="Main menu">
          {more.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="ec-panel group relative flex flex-col items-center gap-1 px-1 py-2.5 text-center transition hover:-translate-y-0.5 hover:border-amber-500/50"
              aria-label={item.lockedAt ? `${item.label} (unlocks at level ${item.lockedAt})` : item.label}
            >
              {item.badge > 0 && <Badge>{item.badge}</Badge>}
              <Icon name={item.lockedAt ? "lock" : item.icon} className={`text-xl ${item.lockedAt ? "text-slate-600" : "text-amber-300"}`} />
              <span className="text-[11px] font-semibold leading-tight text-slate-300">{item.label}</span>
            </Link>
          ))}
        </nav>

        {app.mode && (
          <button type="button" onClick={app.install} className="ec-tag mx-auto mt-4 flex !border-amber-500/60 !text-amber-200">
            <Icon name={INSTALL_LABELS[app.mode].icon} /> {INSTALL_LABELS[app.mode].label}
          </button>
        )}
      </div>
    </div>
  );
}
