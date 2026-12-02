import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Tooltip } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import Card, { CardBack, describeSpecial } from "../components/Card";
import { BattleLog, ElementLegend, RulesSummary, StatusPanel, stripEmoji } from "../components/GameUI";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import Icon from "../components/Icon";
import { Button, LevelBadge, Modal, XpBar } from "../components/ui";
import { effectiveBattleCard, getProgress } from "../cards/progression/cardProgression";
import { buildMatchLog, saveLog, snapshot as timelinePoint } from "../scripts/matchLogs";
import useGame from "../hooks/useGame";
import useFitCards from "../hooks/useFitCards";
import { validateDeck } from "../scripts/deckRules";
import { getOpponent, buildOpponentDeck, pickLine } from "../scripts/opponents";
import { AI_SPEEDS, canOpenPack, unlockedOpponents } from "../scripts/progression";
import { riftFoe } from "../scripts/rift";
import { currentDuel, sceneLines } from "../scripts/story";
import { speakerInfo } from "../story/speakers";
import { boonTraits } from "../scripts/traits";
import { ModifierChips } from "../components/GameUI";
import { RunOver } from "./Rift";
import { describeKeyword } from "../scripts/keywords";
import {
  ELEMENT_ICONS,
  canAfford,
  elementMultiplier,
  mainValue,
  matchupLabel,
  pendingSynergies,
  previewAttackDamage,
  resistingStance,
  resonanceBonus,
} from "../scripts/rules";
import { useProfile } from "../state/ProfileContext";
import "../Battle.css";
import "../Card.css";

/** Plain-language explanation of what a card will do right now. */
function cardTooltip(card, player, opponent) {
  const lines = [];
  const cost = `Costs ${card.cost} aura${canAfford(card, player) ? "" : ` (you have ${player.aura})`}`;
  lines.push(cost);
  if (card.type === "Attack") {
    const multiplier = elementMultiplier(card.element, opponent.stance);
    let line = `Deals ${previewAttackDamage(card, player, opponent)} damage`;
    if (multiplier > 1) line += ` (strong vs ${opponent.stance})`;
    if (multiplier < 1) line += ` (weak vs ${opponent.stance})`;
    lines.push(line);
  } else if (card.type === "Defend") {
    lines.push(`Raises ${mainValue(card, player)} shield`);
  } else if (card.type === "Heal") {
    lines.push(`Restores ${mainValue(card, player)} HP`);
  }
  if (card.keyword) lines.push(`${card.keyword.name}: ${describeKeyword(card.keyword)}`);
  if (card.special) lines.push(`Special: ${describeSpecial(card.special)}`);
  const combo = comboLabel(card, player);
  if (combo) lines.push(`Combo: ${combo}`);
  lines.push(`Sets your stance to ${card.element}`);
  return lines.join(" · ");
}

/** The combo `card` would trigger if played now ("Firestorm", "Resonance +3"), or "". */
function comboLabel(card, player) {
  const names = pendingSynergies(card, player).map((s) => s.name);
  const resonance = resonanceBonus(card, player);
  if (resonance) names.push(`Resonance +${resonance}`);
  return names.join(" + ");
}

const TYPE_ICON = { Attack: "sword", Defend: "shield", Heal: "heart" };

/** What the opponent will do on its next turn (its intent), as small chips. */
function IntentStrip({ intent, opponent, aiTurn, player }) {
  if (!intent) return null;
  const attack = intent.cards.find((c) => c.type === "Attack");
  const resist = attack ? resistingStance(attack.element) : null;
  return (
    <div
      className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded border border-rose-900/60 bg-rose-950/30 px-2 py-1 text-xs text-slate-300 land:py-0.5"
      aria-label={`${opponent.shortName}'s intent`}
    >
      <span className="font-semibold uppercase tracking-wider text-rose-300">
        <Icon name="eye" /> {aiTurn ? "Playing" : "Next turn"}
      </span>
      {intent.cards.length === 0 ? (
        <span className="italic text-slate-400">saving aura</span>
      ) : (
        intent.cards.map((c) => (
          <span key={c.uid} className="ec-tag !text-[11px]" title={c.name}>
            <Icon name={TYPE_ICON[c.type]} /> {ELEMENT_ICONS[c.element]} {c.value}
          </span>
        ))
      )}
      {intent.damage > 0 && (
        <span className="font-bold text-rose-200">≈{intent.damage} damage to you</span>
      )}
      {!aiTurn && resist && player.stance !== resist && (
        <span className="text-slate-400">· end on {ELEMENT_ICONS[resist]} {resist} to resist</span>
      )}
    </div>
  );
}

/** Lines wrapped in *asterisks* are narration (what a beast does), not speech. */
const isNarration = (text) => /^\*.*\*$/.test(String(text ?? "").trim());
const lineText = (text) => (isNarration(text) ? text.trim().slice(1, -1) : text);
const speechClass = (text) => `speech ${isNarration(text) ? "narration" : ""}`;

const RESULT_TEXT = {
  win: { icon: "trophy", title: "Victory!", color: "text-amber-300" },
  loss: { icon: "skull", title: "Defeat", color: "text-rose-300" },
  draw: { icon: "shield", title: "Draw", color: "text-slate-200" },
};

// ---- effects hooks ---------------------------------------------------------------

let floaterId = 0;

/** Floating "-12" / "+8" numbers and a hit counter (for the shake) from stat changes. */
function useFloaters(stats, matchId) {
  const prev = useRef({ stats, matchId });
  const [items, setItems] = useState([]);
  const [hits, setHits] = useState(0);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    const p = prev.current;
    prev.current = { stats, matchId };
    if (p.matchId !== matchId || p.stats === stats) return;
    const dHP = stats.HP - p.stats.HP;
    const dShield = stats.shield - p.stats.shield;
    const out = [];
    if (dHP < 0) out.push({ text: `${dHP}`, kind: "damage" });
    if (dHP > 0) out.push({ text: `+${dHP}`, kind: "heal" });
    if (dShield > 0) out.push({ text: `+${dShield}`, kind: "shield" });
    if (dShield < 0) out.push({ text: `${dShield}`, kind: "shield-loss" });
    if (!out.length) return;
    const stamped = out.map((o) => ({ ...o, id: floaterId++ }));
    const ids = stamped.map((s) => s.id);
    setItems((current) => [...current, ...stamped]);
    if (dHP < 0) setHits((h) => h + 1);
    timers.current.push(setTimeout(() => setItems((current) => current.filter((i) => !ids.includes(i.id))), 1400));
  }, [stats, matchId]);

  return { items, hits };
}

/** What the opponent says, reacting to the match. */
function useChatter(state, opponent) {
  const [line, setLine] = useState(null);
  const prev = useRef(null);
  const saidLow = useRef(false);
  const timer = useRef(null);

  const say = useCallback(
    (event, hold = 4000) => {
      const text = pickLine(opponent, event);
      if (!text) return;
      setLine(text);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setLine(null), hold);
    },
    [opponent]
  );
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const p = prev.current;
    prev.current = state;
    if (!p || p.matchId !== state.matchId) {
      saidLow.current = false;
      say("intro", 5000);
      return;
    }
    if (state.winner && !p.winner) {
      if (state.winner === "AI") say("win", 60000);
      else if (state.winner === "Player") say("lose", 60000);
      return;
    }
    const foeLost = p.ai.HP - state.ai.HP;
    const youLost = p.player.HP - state.player.HP;
    if (foeLost >= 15) say("tookBig");
    else if (youLost >= 15) say("dealtBig");
    else if (!saidLow.current && state.ai.HP > 0 && state.ai.HP < state.ai.maxHP * 0.3) {
      saidLow.current = true;
      say("low");
    }
  }, [state, say]);

  return line;
}

/** True on touch-first devices (no hover): cards are tapped to inspect, tapped again to play. */
function useTouchFirst() {
  const [touch] = useState(
    () => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(hover: none)").matches
  );
  return touch;
}

// ---- small components ------------------------------------------------------------

function TiltCard({ children, active }) {
  const ref = useRef(null);
  const set = (rx, ry, lift) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", `${rx}deg`);
    el.style.setProperty("--ry", `${ry}deg`);
    el.style.setProperty("--lift", `${lift}px`);
  };
  return (
    <div
      ref={ref}
      className="tilt"
      onMouseMove={(e) => {
        if (!active) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        set(-y * 14, x * 18, -14);
      }}
      onMouseLeave={() => set(0, 0, 0)}
    >
      {children}
    </div>
  );
}

function Floaters({ items }) {
  return (
    <div className="floaters" aria-hidden="true">
      {items.map((f) => (
        <span key={f.id} className={`floater ${f.kind}`}>
          {f.text}
          {f.kind.startsWith("shield") && <Icon name="shield" className="ml-1" />}
        </span>
      ))}
    </div>
  );
}

const CONFETTI_COLORS = ["#f97316", "#38bdf8", "#84cc16", "#e2e8f0", "#facc15", "#f472b6"];
function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.8,
        duration: 2.2 + Math.random() * 1.4,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      })),
    []
  );
  return (
    <div className="confetti" aria-hidden="true">
      {pieces.map((p, i) => (
        <i
          key={i}
          style={{ left: `${p.left}%`, background: p.color, animationDelay: `${p.delay}s`, animationDuration: `${p.duration}s` }}
        />
      ))}
    </div>
  );
}

// ---- route wrapper -----------------------------------------------------------------

/**
 * Journey duels need a playable deck and an unlocked opponent from the duel
 * screen. Rift duels ({ mode: "rift" }) take both from the current run.
 */
export default function Battle() {
  const location = useLocation();
  const { profile } = useProfile();
  const setup = location.state;
  // The run / story beat as it was when the duel began (its result changes them).
  const [rift] = useState(() => (setup?.mode === "rift" ? profile.rift.current : null));
  const [story] = useState(() => (setup?.mode === "story" ? currentDuel(profile.story) : null));
  const deck = profile.decks.find((d) => d.id === (rift ? rift.deckId : setup?.deckId));
  const [opponent] = useState(() =>
    rift ? riftFoe(rift.seed, rift.depth) : story ? story.opponent : setup?.opponentId ? getOpponent(setup.opponentId) : null
  );

  // Only check when the battle starts; later profile changes (rewards) don't matter.
  const [startable] = useState(
    () =>
      Boolean(deck && opponent) &&
      validateDeck(deck.cards, profile.collection).valid &&
      (rift ? !rift.offer : story ? true : unlockedOpponents(profile).some((o) => o.id === opponent.id))
  );
  if (!startable) return <Navigate to={{ rift: "/rift", story: "/story" }[setup?.mode] ?? "/play"} replace />;

  return <BattleView deck={deck} opponent={opponent} rift={rift} story={story} />;
}

// ---- the battle ---------------------------------------------------------------------

function BattleView({ deck, opponent, rift, story }) {
  const navigate = useNavigate();
  const { profile, registry, recordMatch, recordRiftDuel, recordStoryDuel, recordCardUsage } = useProfile();
  const title = profile.track?.activeTitle;

  const [menuOpen, setMenuOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false); // phones: the log is a bottom sheet
  const [outcome, setOutcome] = useState(null); // { result, reward, forfeit, xpBefore }
  const paused = menuOpen || logOpen;
  const touch = useTouchFirst();
  const [selected, setSelected] = useState(null); // touch: index of the card being inspected

  const { state, playCard, endTurn, restart, forfeit } = useGame({
    engineConfig: {
      // Upgraded cards (levels, upgrades, evolution) go in as card objects;
      // the engine plays them exactly like the originals.
      playerDeck: deck.cards.map((id) => effectiveBattleCard(registry.get(id), getProgress(profile, id)) ?? id),
      opponent: rift || story ? opponent : opponent.id,
      playerName: profile.playerName,
      createAiDeck: () => buildOpponentDeck(opponent, deck.cards),
      // Rift runs: boons and the HP carried over from the last duel.
      ...(rift ? { playerTraits: boonTraits(rift.boons), playerHP: rift.hp } : {}),
      // Story duels: allies who fight beside you.
      ...(story ? { playerTraits: story.traits } : {}),
    },
    aiDelay: AI_SPEEDS[profile.settings.aiSpeed] ?? AI_SPEEDS.normal,
    paused,
  });
  const { player, ai, turn, round, winner, log, lastPlayed, matchId, intent, firstThisRound } = state;
  const playerTurn = turn === "player" && !winner && !paused;
  const aiThinking = turn === "ai" && !winner && !paused;
  const latest = stripEmoji(log[log.length - 1]?.text ?? "");
  const canPlayAny = player.hand.some((c) => canAfford(c, player));
  const handCount = player.hand.length;
  // Size the cards to the space the layout leaves them (see useFitCards).
  const fieldRef = useRef(null);
  const handRef = useRef(null);
  // Field: two cards plus the "VS" divider and its second gap; room for the "… played" labels.
  // The field gives way first on a cramped screen (it's clipped, never pushing the hand off).
  useFitCards(fieldRef, "--field-fs", { cols: 2, extraW: 48, extraH: 18, min: 2, max: 6.2, reserve: false });
  // Hand: sized for the cards actually held (at least three, so a short hand doesn't balloon);
  // bigger hands may go smaller so they still fit a phone's width.
  useFitCards(handRef, "--hand-fs", { cols: Math.max(3, handCount), min: handCount > 3 ? 3 : 4.4, max: 10, capHeight: true });

  const line = useChatter(state, opponent);
  const foeFx = useFloaters(ai, matchId);
  const youFx = useFloaters(player, matchId);

  // Round banner: the round and who goes first (it alternates every round).
  const [banner, setBanner] = useState(null);
  useEffect(() => {
    if (winner) return undefined;
    const first = firstThisRound === "player" ? "You go first" : `${opponent.shortName} goes first`;
    setBanner(round === 1 ? `${opponent.name} · ${first}` : `Round ${round} · ${first}`);
    const t = setTimeout(() => setBanner(null), 1300);
    return () => clearTimeout(t);
  }, [round, matchId, winner, firstThisRound, opponent.name, opponent.shortName]);

  // Cards the player has played this match (for card XP and mastery).
  const played = useRef({ matchId, ids: [], skips: 0 });
  useEffect(() => {
    if (played.current.matchId !== matchId) played.current = { matchId, ids: [], skips: 0 };
    if (lastPlayed.Player) played.current.ids.push(lastPlayed.Player.id);
  }, [lastPlayed.Player, matchId]);
  // Ending a turn without playing anything counts as a skip in the match log.
  const finishTurn = useCallback(() => {
    if (played.current.matchId === matchId && player.turnPlays.length === 0) played.current.skips += 1;
    endTurn();
  }, [endTurn, matchId, player.turnPlays.length]);

  // Timeline for the match log: both sides' HP, shield and aura after every action.
  const timeline = useRef({ matchId, points: [] });
  useEffect(() => {
    if (timeline.current.matchId !== state.matchId) timeline.current = { matchId: state.matchId, points: [] };
    const point = timelinePoint(state);
    const last = timeline.current.points[timeline.current.points.length - 1];
    if (!last || JSON.stringify(last) !== JSON.stringify(point)) timeline.current.points.push(point);
  }, [state]);

  // Record each finished match exactly once.
  const recorded = useRef(new Set());
  const finishMatch = useCallback(
    (snapshot, { forfeited = false } = {}) => {
      if (!snapshot.winner || recorded.current.has(snapshot.matchId)) return;
      recorded.current.add(snapshot.matchId);
      const result = snapshot.winner === "Player" ? "win" : snapshot.winner === "AI" ? "loss" : "draw";
      const xpBefore = profile.xp;
      const reward = rift
        ? recordRiftDuel({ result, hpLeft: snapshot.player.HP, forfeit: forfeited })
        : story
        ? recordStoryDuel({ result, opponent, rounds: snapshot.round, deckName: deck.name, forfeit: forfeited })
        : recordMatch({
            result,
            opponentId: opponent.id,
            rounds: snapshot.round,
            deckName: deck.name,
            forfeit: forfeited,
          });
      // Forfeits earn nothing — including card XP.
      const mine = played.current.matchId === snapshot.matchId ? played.current : { ids: [], skips: 0 };
      if (!forfeited) recordCardUsage(mine.ids, result);
      const log = buildMatchLog({
        opponent,
        deckName: deck.name,
        result,
        forfeit: forfeited,
        entries: snapshot.log,
        // A forfeit zeroes your HP; that isn't damage, so the final point is left out.
        timeline: [
          ...(timeline.current.matchId === snapshot.matchId ? timeline.current.points : []),
          ...(forfeited ? [] : [timelinePoint(snapshot)]),
        ],
        played: mine.ids,
        skips: mine.skips,
      });
      saveLog(log);
      setOutcome({ result, reward, forfeit: forfeited, xpBefore, logId: log.id, rift: Boolean(rift), story: Boolean(story) });
    },
    [recordMatch, recordRiftDuel, recordStoryDuel, recordCardUsage, opponent, deck.name, profile.xp, rift, story]
  );

  useEffect(() => {
    finishMatch(state);
  }, [state, finishMatch]);

  function handleForfeit({ leave = false } = {}) {
    const snapshot = forfeit();
    finishMatch(snapshot, { forfeited: true });
    setMenuOpen(false);
    if (leave) navigate("/");
  }

  function handleRematch() {
    setOutcome(null);
    restart();
  }

  // Drop the inspected card whenever the turn passes or a new match starts.
  useEffect(() => {
    if (!playerTurn) setSelected(null);
  }, [playerTurn, matchId]);

  function play(index) {
    setSelected(null);
    playCard(index);
  }

  // Mouse: click plays. Touch: first tap inspects, second tap on the same card plays.
  function handleCardTap(index) {
    if (!playerTurn) return;
    if (!touch || selected === index) {
      if (canAfford(player.hand[index], player)) play(index);
    } else setSelected(index);
  }
  const selectedCard = selected !== null ? player.hand[selected] : null;

  // Keyboard: 1–5 plays a card, E (or S) ends the turn, Esc opens the menu (the menu's own Esc closes it).
  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape" && !winner && !menuOpen && !logOpen) setMenuOpen(true);
      if (playerTurn && ["e", "s"].includes(event.key.toLowerCase())) {
        setSelected(null);
        finishTurn();
        return;
      }
      const index = Number(event.key) - 1;
      if (playerTurn && index >= 0 && index < player.hand.length) {
        setSelected(null);
        playCard(index);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playerTurn, player.hand.length, playCard, finishTurn, winner, menuOpen, logOpen]);

  // This turn's chain of elements and combos, e.g. "🔥 → 🌪️ · Firestorm".
  const chain = player.turnPlays.length
    ? `${player.turnPlays.map((el) => ELEMENT_ICONS[el]).join(" → ")}${
        lastPlayed.Player?.synergies?.length ? ` · ${lastPlayed.Player.synergies.join(", ")}` : ""
      }`
    : "";

  const status = winner
    ? "Game over"
    : paused
    ? "Paused"
    : playerTurn
    ? `Your turn · ${player.aura} aura`
    : `${opponent.shortName}'s turn…`;

  return (
    <div className="battle-bg min-h-[100dvh] text-slate-100" style={{ "--foe-glow": `${opponent.portrait.bg[1]}33` }}>
      {/* The duel always fits the screen: the battlefield and hand cards are sized
          from the space left over (useFitCards), so nothing needs scrolling. */}
      <div className="mx-auto flex h-[100dvh] max-w-6xl flex-col px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-[calc(0.5rem+env(safe-area-inset-top))] short:pb-[calc(0.125rem+env(safe-area-inset-bottom))] short:pt-[calc(0.25rem+env(safe-area-inset-top))] sm:px-4 sm:pb-3 sm:pt-3 land:pb-[calc(0.375rem+env(safe-area-inset-bottom))] land:pl-[max(0.75rem,env(safe-area-inset-left))] land:pr-[max(0.75rem,env(safe-area-inset-right))] land:pt-[calc(0.375rem+env(safe-area-inset-top))] lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:grid-rows-[minmax(0,1fr)] lg:gap-4">
        {/* Phones: one column, top to bottom — foe, battlefield, you, hand — the way the
            phone is held. Landscape phones: the board on the left, the hand on the right. */}
        <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 short:gap-1.5 sm:gap-3 land:flex-row land:gap-3">
          <div className="contents land:flex land:min-h-0 land:min-w-0 land:flex-[1.2] land:flex-col land:gap-1.5">
            {/* Top bar */}
            <header className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
              <Button size="sm" onClick={() => setMenuOpen(true)} disabled={Boolean(winner)} aria-label="Menu">
                <Icon name="menu" />
                <span className="hidden sm:inline">Menu</span>
              </Button>
              <div className="min-w-0 text-center">
                <div className="ec-title text-sm leading-tight text-amber-100 sm:text-base">Round {round}</div>
                <div className={`truncate text-xs ${playerTurn ? "text-amber-300" : "text-slate-400"}`}>{status}</div>
              </div>
              <Button size="sm" variant="ghost" className="lg:hidden" onClick={() => setLogOpen(true)} aria-label="Battle log">
                <Icon name="scroll" />
                <span className="hidden sm:inline">Log</span>
              </Button>
              <div className="hidden text-right text-xs text-slate-400 lg:block">
                <div className="font-semibold text-slate-200">{deck.name}</div>
                <ElementLegend />
              </div>
            </header>

            {/* Opponent: portrait, what they say, their face-down hand and their status.
                Phones stack the status under the portrait row; wider and landscape screens
                put it all on one row and float the speech bubble over the battlefield. */}
            <section className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 short:gap-y-1.5 sm:gap-x-3 sm:gap-y-3 land:gap-y-0 lg:gap-y-0">
              <div className={`col-start-1 row-start-1 ${aiThinking ? "anim-think" : ""}`}>
                <Portrait
                  portrait={opponent.portrait}
                  size={68}
                  title={opponent.name}
                  className="h-12 w-12 drop-shadow-xl short:h-10 short:w-10 sm:h-[68px] sm:w-[68px] land:h-11 land:w-11"
                />
              </div>
              <div className="col-start-2 row-start-1 flex min-h-[2.5rem] min-w-0 items-center pl-1 short:min-h-[2.25rem] sm:min-h-[2.75rem] land:pointer-events-none land:absolute land:left-10 land:top-full land:z-30 land:mt-1 land:min-h-0 land:max-w-[85%] lg:pointer-events-none lg:absolute lg:left-16 lg:top-full lg:z-30 lg:mt-1 lg:min-h-0 lg:max-w-[70%]">
                {line ? (
                  <div key={line} className={speechClass(line)} role="status">
                    {lineText(line)}
                  </div>
                ) : aiThinking ? (
                  <div className="speech inline-block" aria-label="Thinking">
                    <span className="thinking-dots">
                      <span />
                      <span />
                      <span />
                    </span>
                  </div>
                ) : null}
              </div>
              <div className="col-start-3 row-start-1 flex -space-x-3 pr-1 sm:-space-x-4 land:hidden" aria-label={`${ai.hand.length} cards in hand`}>
                {ai.hand.map((card, i) => (
                  <div key={card.uid} className="anim-deal" style={{ transform: `rotate(${(i - (ai.hand.length - 1) / 2) * 7}deg)` }}>
                    <CardBack size="back" />
                  </div>
                ))}
              </div>
              <div className="relative col-span-3 row-start-2 min-w-0 land:col-span-1 land:col-start-2 land:row-start-1 lg:col-span-1 lg:col-start-2 lg:row-start-1">
                <Floaters items={foeFx.items} />
                <div key={`foe-hit-${foeFx.hits}`} className={foeFx.hits ? "anim-hit" : ""}>
                  <StatusPanel stats={ai} title={opponent.name} active={aiThinking}>
                    <ModifierChips modifiers={opponent.modifiers} className="mt-1.5 land:hidden" />
                  </StatusPanel>
                </div>
              </div>
            </section>

            {/* What the opponent will do next — plan your turn around it. */}
            <IntentStrip intent={intent} opponent={opponent} aiTurn={turn === "ai"} player={player} />

            {/* Battlefield: their last card vs yours, side by side */}
            <section
              className="ec-panel flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden px-2 py-2 short:gap-1 short:py-1.5 sm:gap-2 sm:p-3 land:gap-1 land:py-1.5"
              aria-label="Battlefield"
            >
              <div ref={fieldRef} className="flex min-h-0 flex-1 items-center justify-center gap-3 sm:gap-6">
                {[
                  [`${opponent.shortName} played`, lastPlayed.AI, "anim-slam-down"],
                  null,
                  ["You played", lastPlayed.Player, "anim-slam-up"],
                ].map((slot, i) =>
                  slot === null ? (
                    <span key="vs" className="font-display text-sm font-black tracking-widest text-amber-600/70" aria-hidden="true">
                      VS
                    </span>
                  ) : (
                    <div key={slot[0]} className="flex flex-col items-center gap-1">
                      <span className="max-w-[7rem] truncate text-[10px] uppercase tracking-widest text-slate-500 short:hidden land:hidden">{slot[0]}</span>
                      {slot[1] ? (
                        <div key={slot[1].uid} className={`${slot[2]} ${slot[1].specialTriggered ? "special-burst" : ""}`}>
                          <Card {...slot[1]} size="field" specialReady={slot[1].specialTriggered} />
                        </div>
                      ) : (
                        <div className="field-slot">
                          <Icon name="neutral" />
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
              <p className="line-clamp-2 min-h-[2rem] w-full shrink-0 rounded border border-slate-800 bg-black/40 px-3 py-1 text-center text-xs font-medium leading-snug text-slate-200 short:line-clamp-1 short:min-h-0 sm:min-h-[1.75rem] sm:text-sm land:line-clamp-1 land:min-h-0 land:text-xs">
                {latest}
              </p>
            </section>

            <div className="relative">
              <Floaters items={youFx.items} />
              <div key={`you-hit-${youFx.hits}`} className={youFx.hits ? "anim-hit" : ""}>
                <StatusPanel
                  stats={player}
                  title={title ? `${profile.playerName} · ${title}` : profile.playerName}
                  active={playerTurn}
                  avatar={<Portrait portrait={PLAYER_PORTRAIT} size={36} title="You" className="h-7 w-7 sm:h-9 sm:w-9 land:h-7 land:w-7" />}
                />
              </div>
            </div>
          </div>

          {/* Hand */}
          <div className="contents land:flex land:min-h-0 land:min-w-0 land:flex-1 land:flex-col land:justify-center land:gap-1">
            <div className="flex min-h-[2.75rem] shrink-0 items-center justify-center gap-2 text-center text-xs text-slate-400 short:min-h-[2.5rem] sm:text-sm land:min-h-[2.5rem] land:text-xs">
              {touch && selectedCard && playerTurn ? (
                <>
                  <p className="min-w-0 flex-1 text-left leading-snug text-slate-200 land:line-clamp-3">
                    <b>{selectedCard.name}:</b> {cardTooltip(selectedCard, player, ai)}
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    className="shrink-0"
                    onClick={() => play(selected)}
                    disabled={!canAfford(selectedCard, player)}
                  >
                    <Icon name="play" /> Play
                  </Button>
                </>
              ) : (
                <p className="min-w-0 flex-1">
                  {playerTurn
                    ? chain
                      ? `This turn: ${chain}`
                      : touch
                      ? "Tap a card to see it, tap again to play. Play as many as your aura allows."
                      : "Play cards (1–5) while you have aura, then end your turn (E). Glowing cards trigger a combo."
                    : winner
                    ? "Game over."
                    : paused
                    ? "Paused."
                    : `Waiting for ${opponent.shortName}…`}
                </p>
              )}
              {/* End turn: unspent aura carries over; you draw back up to a full hand. */}
              {playerTurn && !(touch && selectedCard) && (
                <Button
                  size="sm"
                  variant={canPlayAny ? "ghost" : "primary"}
                  className="shrink-0 border-slate-700"
                  onClick={() => {
                    setSelected(null);
                    finishTurn();
                  }}
                  title="End your turn (E). Unspent aura carries over."
                >
                  <Icon name="forward" /> End turn
                </Button>
              )}
            </div>
            {/* Top padding leaves room for the number badges and a lifted (selected) card. */}
            <div ref={handRef} className="flex min-h-0 flex-[1.5] items-end justify-center gap-2 pt-3 short:flex-[1.2] sm:gap-5 lg:flex-[1.2] land:flex-1 land:items-center land:gap-2">
              {player.hand.map((card, index) => {
                const isAttack = card.type === "Attack";
                const isSelected = touch && selected === index;
                const affordable = canAfford(card, player);
                const combo = playerTurn && affordable ? comboLabel(card, player) : "";
                const shown = isAttack ? previewAttackDamage(card, player, ai) : mainValue(card, player);
                return (
                  <div key={card.uid} className="anim-deal" style={{ animationDelay: `${index * 90}ms` }}>
                    <button
                      onClick={() => handleCardTap(index)}
                      disabled={!playerTurn || (!touch && !affordable)}
                      aria-label={`Play ${card.name} (${index + 1})${affordable ? "" : ", not enough aura"}`}
                      aria-pressed={touch ? isSelected : undefined}
                      className={`relative rounded-2xl transition duration-200 ${playerTurn && affordable ? "" : "cursor-not-allowed opacity-50"} ${
                        isSelected ? "hand-selected" : ""
                      }`}
                      data-tooltip-id={touch ? undefined : "card-tip"}
                      data-tooltip-content={touch ? undefined : cardTooltip(card, player, ai)}
                    >
                      {!touch && (
                        <span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-slate-800 px-2 text-xs text-slate-200 ring-1 ring-slate-600">
                          {index + 1}
                        </span>
                      )}
                      <TiltCard active={playerTurn && !touch}>
                        <Card
                          {...card}
                          size="hand"
                          specialReady={Boolean(combo)}
                          badge={combo || undefined}
                          matchup={isAttack ? matchupLabel(elementMultiplier(card.element, ai.stance)) : undefined}
                          displayValue={shown}
                        />
                      </TiltCard>
                    </button>
                  </div>
                );
              })}
            </div>
            {!touch && <Tooltip id="card-tip" className="max-w-xs" />}
          </div>
        </main>

        <aside className="hidden min-h-0 lg:block">
          <BattleLog log={log} />
        </aside>
      </div>

      {banner && (
        <div className="turn-banner" key={`${matchId}-${round}`} aria-hidden="true">
          <div>{banner}</div>
        </div>
      )}

      {/* Battle log (phones/tablets; desktop shows it in the side column) */}
      <Modal open={logOpen} onClose={() => setLogOpen(false)} title="Battle log">
        <BattleLog log={log} bare />
        <Button className="mt-4 w-full" onClick={() => setLogOpen(false)}>
          Back to the duel
        </Button>
      </Modal>

      {/* Pause menu */}
      <Modal open={menuOpen && !winner} onClose={() => setMenuOpen(false)} title="Paused">
        <div className="grid gap-2">
          <Button variant="primary" onClick={() => setMenuOpen(false)}>
            <Icon name="play" /> Resume
          </Button>
          <div className="py-1">
            <ElementLegend />
          </div>
          <details className="rounded-lg border border-slate-700 px-3 py-2">
            <summary className="cursor-pointer font-display text-sm font-bold uppercase tracking-wider text-amber-200">
              <Icon name="book" /> Rules
            </summary>
            <div className="mt-2">
              <RulesSummary />
            </div>
          </details>
          <Button variant="danger" onClick={() => handleForfeit()}>
            <Icon name="flag" /> Forfeit match
          </Button>
          <Button variant="ghost" onClick={() => handleForfeit({ leave: true })}>
            Forfeit and quit to menu
          </Button>
          <p className="text-center text-xs text-slate-500">
            {rift ? "Forfeiting ends your Rift run (you still get the depth bonus)." : "Forfeiting counts as a loss and earns nothing."}
          </p>
        </div>
      </Modal>

      {outcome?.result === "win" && <Confetti key={matchId} />}

      {/* Results */}
      <Modal open={Boolean(winner && outcome)} title={RESULT_TEXT[outcome?.result]?.title ?? ""}>
        {outcome &&
          (outcome.rift ? (
            <RiftResults outcome={outcome} opponent={opponent} round={round} player={player} ai={ai} />
          ) : (
            <Results outcome={outcome} opponent={opponent} round={round} player={player} ai={ai} onRematch={handleRematch} story={story} />
          ))}
      </Modal>
    </div>
  );
}

/** Results of a Rift duel: on to the boon choice, or the run's summary. */
function RiftResults({ outcome, opponent, round, player, ai }) {
  const navigate = useNavigate();
  const { reward } = outcome;
  if (!reward) return null;
  return (
    <div className="space-y-4 text-center">
      <p className="text-sm text-slate-400">
        Rift depth {reward.depth} · Round {round} · You {player.HP} HP · {opponent.name} {ai.HP} HP
      </p>
      {reward.runOver ? (
        <RunOver summary={reward.summary} />
      ) : (
        <div className="space-y-2 rounded-xl bg-slate-950/60 p-3">
          <p className="ec-title text-lg text-amber-300">Depth {reward.depth} cleared</p>
          <div className="flex justify-center gap-4 text-lg font-bold">
            <span className="text-cyan-200">
              +{reward.shards} <Icon name="shard" />
            </span>
            <span className="text-fuchsia-200">+{reward.essence} Essence</span>
          </div>
          <p className="text-sm text-slate-400">You rest and recover before going deeper.</p>
        </div>
      )}
      <div className="grid gap-2">
        <Button variant="primary" onClick={() => navigate("/rift", { replace: true })}>
          <Icon name={reward.runOver ? "summon" : "star"} /> {reward.runOver ? "Back to the Rift" : "Choose your boon"}
        </Button>
        {outcome.logId && (
          <Button onClick={() => navigate(`/logs?id=${outcome.logId}`)}>
            <Icon name="scroll" /> View match log
          </Button>
        )}
        <Button variant="ghost" onClick={() => navigate("/")}>
          Main menu
        </Button>
      </div>
    </div>
  );
}

function Results({ outcome, opponent, round, player, ai, onRematch, story }) {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { reward } = outcome;
  const leveled = reward.levelAfter > reward.levelBefore;
  const isFoe = (m) => m.kind === "opponent" || m.kind === "encounter";
  const newRival = reward.levelUp.milestones.find(isFoe);

  // Animate the XP bar from before to after.
  const [shownXp, setShownXp] = useState(outcome.xpBefore);
  useEffect(() => {
    const t = setTimeout(() => setShownXp(outcome.xpBefore + reward.xp), 350);
    return () => clearTimeout(t);
  }, [outcome.xpBefore, reward.xp]);

  // The opponent's reaction: their "lose" line when you win, and vice versa.
  // Story duels end on the script's own line (and speaker); other duels on the opponent's reaction.
  const [storyLine] = useState(() =>
    story ? sceneLines([(outcome.result === "win" ? story.beat.win : story.beat.loss)?.[0]].filter(Boolean), profile.story.flags, profile.playerName)[0] ?? null : null
  );
  const [quote] = useState(() =>
    storyLine ? storyLine[1] : pickLine(opponent, outcome.result === "win" ? "lose" : outcome.result === "loss" ? "win" : "intro")
  );
  const speaker = storyLine ? speakerInfo(storyLine[0], profile.playerName) : null;

  return (
    <div className="space-y-4 text-center">
      <div className="flex items-center justify-center gap-3">
        {(speaker ? speaker.portrait : opponent.portrait) && (
          <Portrait portrait={speaker ? speaker.portrait : opponent.portrait} size={64} title={speaker?.name ?? opponent.name} className="h-12 w-12 sm:h-16 sm:w-16" />
        )}
        <p className={`${speaker?.side === "none" ? "speech narration" : speechClass(quote)} text-left`}>{lineText(quote)}</p>
      </div>
      <p className={`flex justify-center text-5xl drop-shadow-[0_0_12px_currentColor] ${RESULT_TEXT[outcome.result].color}`}>
        <Icon name={RESULT_TEXT[outcome.result].icon} />
      </p>
      <p className="text-sm text-slate-400">
        Round {round} · You {player.HP} HP · {opponent.name} {ai.HP} HP
      </p>

      {outcome.forfeit ? (
        <p className="text-slate-400">Forfeited — no rewards.</p>
      ) : (
        <div className="space-y-2 rounded-xl bg-slate-950/60 p-3">
          <div className="flex justify-center gap-4 text-lg font-bold">
            <span className="text-cyan-200">
              +{reward.shards} <Icon name="shard" />
            </span>
            <span className="text-amber-200">+{reward.xp} XP</span>
            {reward.essence > 0 && <span className="text-fuchsia-200">+{reward.essence} Essence</span>}
          </div>
          {reward.firstWin && <p className="text-sm text-amber-300">
              <Icon name="star" /> First victory over {opponent.name}!
            </p>}
          <div className="flex items-center gap-2">
            <LevelBadge level={reward.levelAfter} />
            <XpBar xp={shownXp} className="flex-1 text-left" />
          </div>
        </div>
      )}

      {leveled && (
        <div className="level-up space-y-2 rounded-xl border border-amber-400/60 bg-amber-500/10 p-3 text-left">
          <p className="ec-title text-center text-lg text-amber-300">
            <Icon name="evolve" /> Level up! Level {reward.levelAfter}
          </p>
          <p className="text-center text-sm text-slate-300">
            +{reward.levelUp.shards} <Icon name="shard" />
            {reward.levelUp.packs ? ` · +${reward.levelUp.packs} free pack${reward.levelUp.packs > 1 ? "s" : ""}` : ""}
          </p>
          <ul className="space-y-1">
            {reward.levelUp.milestones.map((m) => (
              <li key={m.id} className="flex items-center gap-2 text-sm">
                {isFoe(m) ? (
                  <Portrait portrait={getOpponent(m.opponentId).portrait} size={28} />
                ) : (
                  <span className="w-7 text-center text-lg text-amber-300">
                    <Icon name={m.icon} />
                  </span>
                )}
                <span>
                  <b>{m.kind === "opponent" ? `New rival: ${m.title}` : m.kind === "encounter" ? `New foe: ${m.title}` : m.title}</b>
                  <span className="text-slate-400"> — {m.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {profile.stats.streak > 1 && <p className="text-sm text-amber-300">
          <Icon name="fire" /> {profile.stats.streak}-win streak!
        </p>}

      <div className="grid gap-2">
        {story ? (
          outcome.result === "win" && !outcome.forfeit ? (
            <Button variant="primary" onClick={() => navigate("/story", { replace: true })}>
              <Icon name="book" /> Continue the story
            </Button>
          ) : (
            <>
              <Button variant="primary" onClick={onRematch}>
                <Icon name="refresh" /> Try again
              </Button>
              <Button onClick={() => navigate("/story", { replace: true })}>
                <Icon name="book" /> Back to the story
              </Button>
            </>
          )
        ) : newRival ? (
          <Button variant="primary" onClick={() => navigate(`/play?opponent=${newRival.opponentId}`)}>
            <Icon name="swords" /> Challenge {newRival.title}
          </Button>
        ) : (
          <Button variant="primary" onClick={onRematch}>
            <Icon name="refresh" /> Rematch
          </Button>
        )}
        {newRival && !story && (
          <Button onClick={onRematch}>
            <Icon name="refresh" /> Rematch {opponent.name}
          </Button>
        )}
        {!story && <Button onClick={() => navigate("/play")}>Choose another duel</Button>}
        {outcome.logId && (
          <Button onClick={() => navigate(`/logs?id=${outcome.logId}`)}>
            <Icon name="scroll" /> View match log
          </Button>
        )}
        {canOpenPack(profile) && (
          <Button onClick={() => navigate("/collection")}>
            <Icon name="pack" /> Open packs
          </Button>
        )}
        <Button variant="ghost" onClick={() => navigate("/")}>
          Main menu
        </Button>
      </div>
    </div>
  );
}
