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
import { buttonClass, ElementIcon, LevelBadge, Panel, ShardBadge } from "../components/ui";
import { FEATURES, levelProgress, milestonesAt, nextMilestone } from "../scripts/journey";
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
      className={`tabular absolute -right-1.5 -top-1.5 z-10 flex h-6 min-w-[1.5rem] items-center justify-center rounded-full border-[3px] border-outline bg-rose-500 px-1 font-display text-[11px] leading-none text-white shadow-[inset_0_-2px_0_#b01e2c] ${className}`}
    >
      {children}
    </span>
  );
}

/** A bright rounded icon tile with a dark outline and a darker lip. */
function IconTile({ icon, color, className = "" }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-[0.85rem] border-[3px] border-outline text-white ${className}`}
      style={{ background: color, boxShadow: `inset 0 -4px 0 color-mix(in srgb, ${color} 62%, #000), inset 0 3px 0 rgba(255,255,255,.35)` }}
    >
      <Icon name={icon} className="drop-shadow-[0_2px_0_#0b1b45]" />
    </span>
  );
}

/** A fat glossy progress bar; anything passed as children sits on top of it. */
function Bar({ value, color = "#fac602", className = "h-4", children }) {
  return (
    <span className={`relative block overflow-hidden rounded-full border-[3px] border-outline bg-slate-950 ${className}`}>
      <span
        className="block h-full rounded-full transition-[width] duration-700"
        style={{
          width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`,
          background: color,
          boxShadow: `inset 0 -3px 0 color-mix(in srgb, ${color} 62%, #000), inset 0 2px 0 rgba(255,255,255,.45)`,
        }}
      />
      {children}
    </span>
  );
}

/** The little blue arrow on the end of a row. */
function RowArrow() {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.7rem] border-[3px] border-outline bg-[#1f86ff] text-white shadow-[inset_0_-3px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.35)]">
      <Icon name="forward" strokeWidth={3} className="drop-shadow-[0_2px_0_#0b1b45]" />
    </span>
  );
}

/** The game's name, small, beside its emblem: the home screen is for playing, not for the logo. */
function Wordmark() {
  return (
    <h1 className="ec-title flex items-center justify-center gap-2.5 text-2xl leading-none sm:text-3xl">
      <img src={`${process.env.PUBLIC_URL}/logo.svg`} alt="" width="40" height="40" className="h-9 w-9 drop-shadow-[0_3px_0_#0b1b45] sm:h-10 sm:w-10" />
      <span>Element Clash</span>
    </h1>
  );
}

/** Who you are, as a game's top bar: avatar tile with a level hexagon, name, title and XP; shards and settings on the right. */
function PlayerBar({ profile, level }) {
  const p = levelProgress(profile.xp);
  return (
    <header className="flex items-center gap-2 sm:gap-3">
      <Link to="/stats" className="relative shrink-0 transition-transform active:scale-95" aria-label="Your record">
        <Portrait portrait={PLAYER_PORTRAIT} size={64} title="You" className="h-14 w-14 sm:h-16 sm:w-16" />
      </Link>
      <Link to="/journey" className="-ml-4 shrink-0 self-end transition-transform active:scale-95 sm:-ml-5" title="Your level — open the Journey">
        <LevelBadge level={level} className="!h-10 !min-w-[2.75rem] [&>span]:!text-lg sm:!h-11 sm:!min-w-[3rem]" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="ec-title truncate text-base sm:text-xl">{profile.playerName}</span>
          {profile.track?.activeTitle && (
            <span className="hidden shrink-0 rounded-full border-2 border-outline bg-amber-400 px-2 py-px font-display text-[11px] uppercase tracking-wide text-white shadow-[inset_0_-2px_0_#d48a00] sm:inline">
              {profile.track.activeTitle}
            </span>
          )}
        </div>
        <Bar value={p.progress} className="mt-1 h-[1.4rem] max-w-[15rem]">
          <span className="tabular absolute inset-0 flex items-center justify-center font-display text-[11px] leading-none text-white">
            {p.maxed ? "Max level" : `${p.xpIntoLevel} / ${p.xpForNext} XP`}
          </span>
        </Bar>
      </div>
      <ShardBadge className="ml-4 !h-9 !text-base" />
      <Link to="/settings" className={buttonClass("secondary", "sm", "!h-11 !min-h-0 !w-11 shrink-0 !p-0 text-xl")} aria-label="Settings" title="Settings">
        <Icon name="gear" strokeWidth={2.4} />
      </Link>
    </header>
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
    <Panel gold className="home-hero relative mt-3 overflow-hidden p-3.5 sm:mt-4 sm:flex sm:items-center sm:gap-6 sm:p-6">
      <div className="relative flex items-center gap-4 sm:contents">
        {face?.portrait ? (
          <Portrait portrait={face.portrait} size={128} title={face.name ?? title} className="relative h-[84px] w-[84px] shrink-0 sm:h-28 sm:w-28" />
        ) : (
          <IconTile icon={icon} color="#1f86ff" className="h-[84px] w-[84px] rounded-[1.1rem] text-4xl sm:h-28 sm:w-28" />
        )}
        <div className="relative min-w-0 flex-1">
          <div className="text-xs font-black text-amber-400">{label}</div>
          <h2 className="ec-title mt-1 text-2xl sm:text-3xl">{title}</h2>
          <p className="mt-1 text-sm text-slate-200">{text}</p>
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
      className={`mode-tile group relative flex min-h-[8rem] flex-col justify-end overflow-hidden rounded-[1.25rem] border p-3 active:scale-[0.98] sm:min-h-[9rem] sm:p-4 sm:pl-5 ${
        lockedAt ? "is-locked" : ""
      }`}
      style={{ "--tone": tone }}
    >
      <Icon name={icon} className="mode-tile-mark" aria-hidden="true" />
      {live && (
        <span className="absolute left-3 top-2.5 flex items-center gap-1.5 rounded-full border-2 border-outline bg-rose-500 px-2 py-px font-display text-[11px] uppercase tracking-wide shadow-[inset_0_-2px_0_#b01e2c] sm:left-4 sm:top-3.5">
          <span className="h-2 w-2 animate-pulse rounded-full border border-outline bg-white" /> Live
        </span>
      )}
      <span className="ec-title relative text-lg sm:text-2xl">{name}</span>
      <span className="relative mt-0.5 text-[11px] font-extrabold leading-snug [text-shadow:0_1px_0_rgba(11,27,69,.6)] sm:text-xs">
        {lockedAt ? (
          <>
            <Icon name="lock" /> Level {lockedAt}
          </>
        ) : (
          status
        )}
      </span>
      {/* Every tile keeps the bar's room, so their names line up. */}
      {progress != null && !lockedAt ? <Bar value={progress} className="relative mt-2 h-4" /> : <span className="relative mt-2 block h-4" />}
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
      className={`ec-panel relative flex items-center gap-3 px-3 py-3 transition-[background-color,transform] hover:bg-slate-800 active:translate-y-0.5 sm:px-4 ${ready ? "chest-ready" : ""}`}
    >
      {ready && <span className="chest-glow" aria-hidden="true" />}
      {ready && <Badge>{t.ready}</Badge>}
      <IconTile icon="pack" color={ready ? "#8f45f5" : tier.color} className={`h-12 w-12 text-2xl ${ready ? "animate-bounce" : ""}`} />
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-black uppercase tracking-wide text-amber-400">{ready ? "Rewards" : "Next chest"}</span>
        <span className="ec-title block text-base">{ready ? `${t.ready} chest${t.ready > 1 ? "s" : ""} ready to open` : `Chest ${t.next.n} · ${tier.name}`}</span>
        {ready ? (
          <span className="block text-xs font-extrabold text-fuchsia-300">Tap to open</span>
        ) : (
          <Bar value={t.next.progress} color="#a76bff" className="mt-1 h-[1.3rem]">
            <span className="tabular absolute inset-0 flex items-center justify-center font-display text-[11px] leading-none text-white">
              {t.next.into} / {t.next.cost} essence
            </span>
          </Bar>
        )}
      </span>
      <RowArrow />
    </Link>
  );
}

/** The next thing your level unlocks. */
function NextUnlock({ level }) {
  const upcoming = nextMilestone(level);
  if (!upcoming) return null;
  const rival = upcoming.opponentId ? getOpponent(upcoming.opponentId) : null;
  return (
    <Link to="/journey" className="ec-panel flex items-center gap-3 px-3 py-3 transition-[background-color,transform] hover:bg-slate-800 active:translate-y-0.5 sm:px-4">
      {rival ? (
        <Portrait portrait={rival.portrait} size={48} dim title="Locked rival" className="h-12 w-12 shrink-0" />
      ) : (
        <IconTile icon={upcoming.icon} color="#53ce17" className="h-12 w-12 text-2xl" />
      )}
      <span className="min-w-0 flex-1 text-sm">
        <span className="block text-[11px] font-black uppercase tracking-wide text-amber-400">Level {upcoming.level} unlocks</span>
        <span className="ec-title text-base">
          {rival ? (rival.generated ? "Something waits on the road" : "A new rival appears") : milestoneLabel(upcoming)}
        </span>
        {milestonesAt(upcoming.level).length > 1 && <span className="font-extrabold text-slate-300"> and more</span>}
      </span>
      <RowArrow />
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
        <div className="text-[11px] font-black uppercase tracking-wide text-amber-400">Your deck</div>
        <div className="ec-title truncate text-lg sm:text-xl">{deck.name}</div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm font-extrabold text-slate-100">
          {Object.entries(elements)
            .filter(([, n]) => n > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([el, n]) => (
              <span key={el} className="tabular">
                <ElementIcon element={el} titled /> {n}
              </span>
            ))}
          <span className="text-slate-300">{deck.cards.length} cards</span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <Link to="/play" className={buttonClass("secondary", "sm")}>
            <Icon name="swords" /> Change deck
          </Link>
          {profile.freePacks > 0 && (
            <Link to="/collection" className={buttonClass("violet", "sm", "relative")}>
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
    { to: "/journey", icon: "map", label: "Journey", color: "#53ce17" },
    { to: "/collection", icon: "collection", label: "Cards", badge: profile.freePacks, color: "#1f86ff" },
    { to: "/decks", icon: "deck", label: "Decks", lockedAt: deckLock, color: "#ff6a1a" },
    { to: "/rewards", icon: "crown", label: "Rewards", badge: chests, color: "#fac602" },
    { to: "/workshop", icon: "workshop", label: "Workshop", color: "#8f45f5" },
    { to: "/stats", icon: "stats", label: "Stats", color: "#1fc4e8" },
    { to: "/how-to-play", icon: "info", label: "How to play", color: "#ef3b4a" },
    { to: "/settings", icon: "gear", label: "Settings", color: "#5b5f94" },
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
              className="ec-panel group relative flex flex-col items-center gap-1.5 px-1 pb-2 pt-2.5 text-center transition-[background-color,transform] hover:bg-slate-800 active:translate-y-0.5"
              aria-label={item.lockedAt ? `${item.label} (unlocks at level ${item.lockedAt})` : item.label}
            >
              {item.badge > 0 && <Badge>{item.badge}</Badge>}
              <IconTile
                icon={item.lockedAt ? "lock" : item.icon}
                color={item.lockedAt ? "#40436c" : item.color}
                className="h-11 w-11 text-[1.35rem] transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] group-hover:-rotate-6 group-hover:scale-110"
              />
              <span className={`text-[11px] font-black leading-tight ${item.lockedAt ? "text-slate-400" : "text-white"}`}>{item.label}</span>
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
