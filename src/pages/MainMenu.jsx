// The home screen, laid out the way card-battler hubs usually are:
//   1. a slim player bar (who you are, level, currency, settings);
//   2. one big "what to do next" hero with a single paper button;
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
import { buttonClass, ElementIcon, LevelBadge, Panel, ShardBadge, XpBar } from "../components/ui";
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

const CTA = buttonClass("primary", "lg", "relative w-full sm:w-auto");

const MAIN_CHAPTERS = CHAPTERS.length;
const RARITY_ORDER = { Legendary: 5, Epic: 4, Rare: 3, Uncommon: 2, Common: 1 };

const milestoneLabel = (m) => (m.kind === "opponent" ? `New rival: ${m.title}` : m.title);

/** A small count on a corner, for things waiting for you. */
function Badge({ children, className = "" }) {
  return (
    <span
      className={`tabular absolute -right-1 -top-1 z-10 flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-none text-white ${className}`}
    >
      {children}
    </span>
  );
}

/** The game's name, small, beside its emblem: the home screen is for playing, not for the logo. */
function Wordmark() {
  return (
    <h1 className="ec-title flex items-center justify-center gap-2.5 text-lg leading-none text-slate-100 sm:text-xl">
      <img src={`${process.env.PUBLIC_URL}/logo.svg`} alt="" width="32" height="32" className="h-7 w-7 sm:h-8 sm:w-8" />
      <span>Element Clash</span>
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
          <span className="ec-title truncate text-sm text-slate-100 sm:text-base">{profile.playerName}</span>
          {profile.track?.activeTitle && <span className="hidden truncate text-xs text-slate-400 sm:inline">· {profile.track.activeTitle}</span>}
        </div>
        <XpBar xp={profile.xp} className="mt-1.5 max-w-xs [&>div:last-child]:mt-0.5 [&>div:last-child]:text-[11px]" />
      </div>
      <ShardBadge />
      <Link
        to="/settings"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.7rem] text-xl text-slate-400 hover:bg-slate-800 hover:text-slate-100"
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
      label={`Chapter ${story.chapterNo} of ${MAIN_CHAPTERS} · ${chapter.subtitle}`}
      title={story.title}
      text={duel ? `Next: a duel with ${duel.opponent.name}` : fresh ? "Four winds, one Academy — and a light about to go out." : "The story continues."}
      to="/story"
      icon="book"
      action={fresh ? "Begin the story" : "Continue the story"}
    />
  );
}

/** The one big thing to do next, with its paper button. */
function Hero({ face, label, title, text, quote, to, icon, action }) {
  return (
    <Panel gold className="home-hero relative mt-3 overflow-hidden p-4 sm:mt-4 sm:flex sm:items-center sm:gap-6 sm:p-6">
      <div className="relative flex items-center gap-4 sm:contents">
        {face?.portrait ? (
          <Portrait portrait={face.portrait} size={128} title={face.name ?? title} className="relative h-[84px] w-[84px] shrink-0 sm:h-28 sm:w-28" />
        ) : (
          <span className="flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full bg-slate-900 text-4xl text-slate-300 sm:h-28 sm:w-28">
            <Icon name={icon} />
          </span>
        )}
        <div className="relative min-w-0 flex-1">
          <div className="ec-label">{label}</div>
          <h2 className="ec-title mt-1 text-xl text-slate-100 sm:text-2xl">{title}</h2>
          <p className="mt-1 text-sm text-slate-300">{text}</p>
          {quote && <p className="mt-2 hidden text-sm italic text-slate-400 sm:block">“{quote}”</p>}
        </div>
      </div>
      {quote && <p className="relative mt-3 text-sm italic text-slate-400 sm:hidden">“{quote}”</p>}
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
      className={`mode-tile group relative flex min-h-[7.5rem] flex-col justify-end overflow-hidden rounded-2xl border p-3 pl-4 active:scale-[0.98] sm:min-h-[9rem] sm:p-4 sm:pl-5 ${
        lockedAt ? "is-locked" : ""
      }`}
      style={{ "--tone": tone }}
    >
      <Icon name={icon} className="mode-tile-mark" aria-hidden="true" />
      {live && (
        <span className="absolute left-4 top-3 flex items-center gap-1.5 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-200 sm:left-5 sm:top-4">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400" /> Live
        </span>
      )}
      <span className="ec-title relative text-sm text-slate-100 sm:text-lg">{name}</span>
      <span className="relative mt-1 text-[11px] leading-snug text-slate-400 sm:text-xs">
        {lockedAt ? (
          <>
            <Icon name="lock" /> Level {lockedAt}
          </>
        ) : (
          status
        )}
      </span>
      {/* Every tile keeps the bar's room, so their names line up. */}
      <span className={`relative mt-2.5 block h-1.5 overflow-hidden rounded-full ${progress != null && !lockedAt ? "bg-slate-800" : ""}`}>
        {progress != null && !lockedAt && <span className="block h-full rounded-full bg-[var(--tone)]" style={{ width: `${Math.round(progress * 100)}%` }} />}
      </span>
    </Link>
  );
}

/** The reward track: how close the next chest is, or an "open" cue when one is ready. */
function ChestProgress({ profile }) {
  const t = trackStatus(profile);
  const tier = chestTier(t.next.n);
  const ready = t.ready > 0;
  return (
    <Link
      to="/rewards"
      className={`ec-panel relative flex items-center gap-3 px-3 py-3 transition-colors hover:bg-slate-800 sm:px-4 ${ready ? "chest-ready" : ""}`}
    >
      {ready && <span className="chest-glow" aria-hidden="true" />}
      {ready && <Badge>{t.ready}</Badge>}
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-2xl" style={{ color: tier.color }}>
        <Icon name="pack" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-100">
          {ready ? `${t.ready} chest${t.ready > 1 ? "s" : ""} ready to open` : `Chest ${t.next.n} · ${tier.name}`}
        </span>
        {ready ? (
          <span className="block text-xs text-fuchsia-300">Tap to open</span>
        ) : (
          <>
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-800">
              <span className="block h-full rounded-full bg-fuchsia-400" style={{ width: `${Math.round(t.next.progress * 100)}%` }} />
            </span>
            <span className="tabular mt-1 block text-[11px] text-slate-500">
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
    <Link to="/journey" className="ec-panel flex items-center gap-3 px-3 py-3 transition-colors hover:bg-slate-800 sm:px-4">
      {rival ? (
        <Portrait portrait={rival.portrait} size={44} dim title="Locked rival" className="h-11 w-11 shrink-0" />
      ) : (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-2xl text-slate-300">
          <Icon name={upcoming.icon} />
        </span>
      )}
      <span className="min-w-0 flex-1 text-sm">
        <span className="block text-xs text-slate-500">Level {upcoming.level} unlocks</span>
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
        <div className="text-xs text-slate-500">Your deck</div>
        <div className="ec-title truncate text-base text-slate-100 sm:text-lg">{deck.name}</div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-300">
          {Object.entries(elements)
            .filter(([, n]) => n > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([el, n]) => (
              <span key={el} className="tabular">
                <ElementIcon element={el} titled /> {n}
              </span>
            ))}
          <span className="text-slate-500">{deck.cards.length} cards</span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Link to="/play" className="ec-tag min-h-[32px] hover:bg-slate-700 hover:text-slate-100">
            <Icon name="swords" /> Change deck
          </Link>
          {profile.freePacks > 0 && (
            <Link to="/collection" className="ec-tag relative min-h-[32px] !bg-fuchsia-400/15 !text-fuchsia-200 hover:!bg-fuchsia-400/25">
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
            tone="#3e8eff"
            status={
              story.finished
                ? `Finished · ${profile.story.endings.length} ending${profile.story.endings.length === 1 ? "" : "s"}`
                : `Chapter ${story.chapterNo} of ${MAIN_CHAPTERS}`
            }
            progress={story.finished ? 1 : (story.chapterNo - 1) / story.total}
          />
          <ModeTile to="/play" icon="swords" name="Duel" tone="#ff6a3d" status={stats.played ? `${stats.wins} won · ${stats.losses} lost` : "Face any rival you've met"} />
          <ModeTile
            to="/rift"
            icon="summon"
            name="The Rift"
            tone="#a589ff"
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
              className="ec-panel group relative flex flex-col items-center gap-1 px-1 py-2.5 text-center transition-colors hover:bg-slate-800 active:scale-[0.98]"
              aria-label={item.lockedAt ? `${item.label} (unlocks at level ${item.lockedAt})` : item.label}
            >
              {item.badge > 0 && <Badge>{item.badge}</Badge>}
              <Icon name={item.lockedAt ? "lock" : item.icon} className={`text-xl ${item.lockedAt ? "text-slate-600" : "text-slate-300 group-hover:text-slate-100"}`} />
              <span className="text-[11px] font-medium leading-tight text-slate-400 group-hover:text-slate-200">{item.label}</span>
            </Link>
          ))}
        </nav>

        {app.mode && (
          <button type="button" onClick={app.install} className={buttonClass("ghost", "sm", "mx-auto mt-4 flex")}>
            <Icon name={INSTALL_LABELS[app.mode].icon} /> {INSTALL_LABELS[app.mode].label}
          </button>
        )}
      </div>
    </div>
  );
}
