import React, { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Tooltip } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import Card, { CardBack } from "../components/Card";
import { BattleLog, ElementLegend, ModifierChips, RulesSummary, stripEmoji } from "../components/GameUI";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import Icon from "../components/Icon";
import { Button, Modal } from "../components/ui";
import { effectiveBattleCard, getProgress } from "../cards/progression/cardProgression";
import useGame from "../hooks/useGame";
import useFitCards from "../hooks/useFitCards";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { buildOpponentDeck } from "../scripts/opponents";
import { AI_SPEEDS } from "../scripts/progression";
import { ARENAS } from "../scripts/arenas";
import ArenaBackdrop from "../features/battle/ArenaBackdrop";
import { ASCENSIONS, burstElement, feedsBurst, isAscendable, isPrimed, liftFor } from "../scripts/burst";
import { HAND_SIZE, canAfford, elementMultiplier, guards, mainValue, matchupLabel, previewAttackDamage } from "../scripts/rules";
import { MOODS } from "../scripts/temperament";
import { useProfile } from "../state/ProfileContext";
import { cardTooltip } from "../features/battle/cardInfo";
import { ArenaBadge, BurstFx, BurstMeter, UnitRow } from "../features/battle/Board";
import { ELEMENT_THEMES } from "../cards/themes/themes";
import { Confetti, Floaters, TiltCard, useChatter, useFloaters, useTouchFirst } from "../features/battle/effects";
import useDragPlay from "../features/battle/useDragPlay";
import CombatantBar from "../features/battle/CombatantBar";
import TableCards, { tableWidth } from "../features/battle/TableCards";
import CombatFx from "../features/battle/CombatFx";
import { resolveBattle } from "../features/battle/modes";
import { RESULT_TEXT } from "../features/battle/results/shared";
import { lineText, speechClass } from "../features/battle/speech";
import useMatchRecording from "../features/battle/useMatchRecording";
import { useBattleSounds } from "../audio";
import Coach, { useTutorial } from "../features/battle/tutorial/Coach";
import "../Battle.css";
import "../Card.css";

// The duel screen. The same screen hosts every kind of duel — free duels,
// Rift runs, story duels and practice — see features/battle/modes.js for how
// each is set up, recorded and concluded.

// ---- route wrapper -----------------------------------------------------------------

/** Resolves the duel from the route state once, when it starts; bounces back if it can't start. */
export default function Battle() {
  const location = useLocation();
  const { profile } = useProfile();
  // Fixed for the whole duel: its result changes the profile (Rift run, story beat…).
  const [battle] = useState(() => resolveBattle(profile, location.state));
  if (!battle.startable) return <Navigate to={battle.mode.fallback} replace />;
  return <BattleView {...battle} />;
}

// ---- the battle ---------------------------------------------------------------------

// Hand fan: each card after the first shows FAN_STEP of its 20em width
// (enough to read its name and cost).
const FAN_STEP = 13;
const FAN_TILT = 4; // degrees per card from the middle
// Width in cards: the overlapping row, plus how far the tilted outer cards lean out.
const fanWidth = (n) => {
  const lean = 33 * Math.sin((((n - 1) / 2) * FAN_TILT * Math.PI) / 180);
  return (20 + (n - 1) * FAN_STEP + 2 * lean) / 20;
};
// …and they follow an arc: the middle card rides highest (in em).
const fanDrop = (offset) => Math.abs(offset) ** 1.6 * 0.9;
// Room the arc, the tilt and a lifted card need above and below the cards.
const fanPad = (n) => fanDrop((n - 1) / 2) + 3;
// With nothing left to play, the turn ends on its own after a moment.
const AUTO_END_SECONDS = 3;

/** The opponent's face-down hand as a small stack with a count; the card they're holding up rises. */
function HandStack({ count, considering }) {
  return (
    <div className="relative mr-1 shrink-0" aria-label={`${count} cards in hand`} title={`${count} cards in hand`}>
      {considering && (
        <div className="foe-lift absolute z-10" style={{ left: 2, top: 0 }} aria-hidden="true">
          <CardBack size="back" />
        </div>
      )}
      <div className="relative" style={{ width: "calc(var(--back-fs) * 20 + 8px)", height: "calc(var(--back-fs) * 30 + 4px)" }}>
        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
          <div key={i} className="absolute" style={{ left: i * 4, top: (2 - i) * 2 }}>
            <CardBack size="back" />
          </div>
        ))}
      </div>
      <span className="tabular absolute -bottom-1.5 -right-1.5 grid h-5 min-w-[1.25rem] place-items-center rounded-full border-2 border-outline bg-[#1f86ff] px-1 font-display text-[11px] leading-none text-white shadow-[inset_0_-2px_0_#0b58c2]">{count}</span>
    </div>
  );
}

function BattleView({ mode, deck, opponent, context, tutorial: coached }) {
  const navigate = useNavigate();
  const { profile, registry } = useProfile();
  const title = profile.track?.activeTitle;

  const [menuOpen, setMenuOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false); // phones: the log is a bottom sheet
  const paused = menuOpen || logOpen;
  const touch = useTouchFirst();
  const [selected, setSelected] = useState(null); // touch: index of the card being inspected
  const tutorial = useTutorial(coached);

  const { state, playCard, ascend, attune, swap, mulligan, clash, endTurn, restart, forfeit } = useGame({
    engineConfig: {
      // Upgraded cards (levels, upgrades, evolution) go in as card objects;
      // the engine plays them exactly like the originals.
      playerDeck: deck.cards.map((id) => effectiveBattleCard(registry.get(id), getProgress(profile, id)) ?? id),
      opponent,
      playerName: profile.playerName,
      createAiDeck: () => buildOpponentDeck(opponent, deck.cards),
      // Mode extras: Rift boons and carried-over HP, story allies…
      ...mode.engine(context),
    },
    aiDelay: AI_SPEEDS[profile.settings.aiSpeed] ?? AI_SPEEDS.normal,
    // The opponent also waits while the tutorial is explaining something.
    paused: paused || tutorial.holdAi,
  });
  const { player, ai, turn, round, winner, log, matchId, events } = state;
  useDocumentTitle(`Duel with ${opponent.name}`);
  // Opening hand: pick cards to send back before the first move (not while the coach is teaching).
  const [mulliganPicks, setMulliganPicks] = useState(null); // null: not choosing; a Set of indices
  useEffect(() => {
    setMulliganPicks(state.canMulligan && !coached ? new Set() : null);
    // only when a match starts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);
  const choosingHand = Boolean(mulliganPicks) && state.canMulligan;
  const [swapMode, setSwapMode] = useState(false);
  const [ascendMode, setAscendMode] = useState(false); // picking a card to ascend
  const playerTurn = turn === "player" && !winner && !paused;
  const canAct = playerTurn && !choosingHand;
  const aiThinking = turn === "ai" && !winner && !paused;
  const latest = stripEmoji(log[log.length - 1]?.text ?? "");
  const canPlayAny = player.hand.some((c) => canAfford(c, player));
  // Ascension: the meter is primed when full, sealed when its seal is met, ready when there's a card to ascend too.
  const burstElementNow = burstElement(player.burst);
  const burstPrimed = isPrimed(player.burst);
  const burstReady = Boolean(player.burst.ready);
  const sealedNoCard = burstPrimed && player.burst.sealed && !burstReady;
  const ascendInfo = ASCENSIONS[burstElementNow];
  const ascendBonus = player.burst.bonus ?? 0; // resonance: +0.15× per attuned card played this turn
  const multFor = (card) => liftFor(card) + ascendBonus;
  useEffect(() => {
    if (!canAct || !burstReady) setAscendMode(false);
  }, [canAct, burstReady]);
  const handCount = player.hand.length;
  const mood = MOODS[state.aiMood] ?? MOODS.focused;
  const foePortrait = mood.mouth ? { ...opponent.portrait, mouth: mood.mouth } : opponent.portrait;
  // Size the cards to the space the layout leaves them (see useFitCards).
  const fieldRef = useRef(null);
  const handRef = useRef(null);
  // Where combat effects fly from and to, and what shakes on a big hit.
  const foeSeatRef = useRef(null);
  const youSeatRef = useRef(null);
  const stageRef = useRef(null);
  const fxAnchors = useMemo(() => ({ field: fieldRef, foe: foeSeatRef, you: youSeatRef }), []);
  // Table: this turn's cards in an overlapping row (room for at least three). The
  // table gives way first on a cramped screen (it's clipped, never pushing the hand off).
  const tableCount = state.table.cards.length;
  useFitCards(fieldRef, "--field-fs", { cols: tableWidth(Math.max(3, tableCount)), min: 2, max: 11, reserve: false });
  // Hand: an overlapping fan, so it takes the width of one card plus a step per extra card.
  // Sized for a full hand, so cards keep their size as you play them: rescaling
  // the hand on every play would redraw every card in it.
  const fanSlots = Math.max(HAND_SIZE, handCount);
  useFitCards(handRef, "--hand-fs", { cols: fanWidth(fanSlots), padEm: fanPad(fanSlots), min: 3, max: 9, capHeight: true });

  const line = useChatter(state, opponent);
  useBattleSounds(state, opponent);
  const foeFx = useFloaters(ai, matchId);
  const youFx = useFloaters(player, matchId);

  // Round banner: who you're facing and where, then each new round.
  const [banner, setBanner] = useState(null);
  const arena = ARENAS[state.arena];
  useEffect(() => {
    if (winner) return undefined;
    setBanner(round === 1 ? { title: `${opponent.name} · Round 1`, sub: arena ? `${arena.name} — ${arena.text}` : null } : { title: "Your turn", sub: `Round ${round}` });
    const t = setTimeout(() => setBanner(null), round === 1 && arena ? 2600 : 1300);
    return () => clearTimeout(t);
  }, [round, matchId, winner, opponent.name, arena]);
  // …and the opponent's turn gets a short banner of its own.
  const turnNow = state.turn;
  useEffect(() => {
    if (winner || turnNow !== "ai") return undefined;
    setBanner({ title: `${opponent.shortName ?? opponent.name}'s turn`, foe: true });
    const t = setTimeout(() => setBanner(null), 1000);
    return () => clearTimeout(t);
  }, [turnNow, winner, opponent.shortName, opponent.name]);

  const { outcome, setOutcome, finishMatch, finishTurn } = useMatchRecording({ state, mode, opponent, deck, endTurn });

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

  // Drop the inspected card (and swap mode) whenever the turn passes or a new match starts.
  useEffect(() => {
    if (!playerTurn) {
      setSelected(null);
      setSwapMode(false);
    }
  }, [playerTurn, matchId]);

  function play(index, target = null) {
    setSelected(null);
    playCard(index, { target });
  }

  function doSwap(index) {
    setSelected(null);
    setSwapMode(false);
    swap(index);
  }

  function doAscend(index) {
    const card = player.hand[index];
    if (!card || !isAscendable(player.burst, card)) return;
    setSelected(null);
    setAscendMode(false);
    ascend(card.uid);
  }

  function finishMulligan(indices) {
    mulligan(indices);
    setMulliganPicks(null);
  }

  // Mouse: click plays. Touch: first tap inspects, second tap on the same card plays.
  // Choosing the opening hand, a tap marks a card to send back; in swap mode it swaps.
  function handleCardTap(index) {
    if (choosingHand) {
      const next = new Set(mulliganPicks);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      setMulliganPicks(next);
      return;
    }
    if (!canAct) return;
    if (swapMode) return doSwap(index);
    if (ascendMode) return doAscend(index);
    if (!touch || selected === index) {
      if (canAfford(player.hand[index], player)) play(index);
    } else setSelected(index);
  }
  const selectedCard = selected !== null ? player.hand[selected] : null;

  // Drag a card: onto the table to play it, onto an enemy unit to aim an attack, onto the swap slot.
  const { drag, bind } = useDragPlay({
    enabled: canAct,
    onDrop(index, target) {
      const card = player.hand[index];
      if (!card || !target) return;
      if (target === "swap") return doSwap(index);
      if (!canAfford(card, player)) return;
      if (target.startsWith("unit:")) return play(index, card.type === "Attack" ? target.slice(5) : null);
      if (target === "table") play(index);
    },
  });
  const dragged = drag ? player.hand[drag.index] : null;
  const aimingAtUnits = dragged?.type === "Attack" && ai.units.length > 0;

  // Nothing left to do (no affordable card, nothing to ascend): the turn ends by itself after a few seconds.
  const stuck = canAct && !canPlayAny && !burstReady && !drag && !swapMode && !ascendMode && !tutorial.step;
  const [autoEnd, setAutoEnd] = useState(null);
  useEffect(() => {
    if (!stuck) {
      setAutoEnd(null);
      return undefined;
    }
    let left = AUTO_END_SECONDS;
    setAutoEnd(left);
    const timer = setInterval(() => {
      left -= 1;
      if (left > 0) setAutoEnd(left);
      else {
        clearInterval(timer);
        setAutoEnd(null);
        finishTurn();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [stuck, state, finishTurn]);

  // Keyboard: 1–5 plays a card, A picks a card to ascend, E (or S) ends the turn, Esc opens the menu.
  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape" && !winner && !menuOpen && !logOpen) setMenuOpen(true);
      if (!canAct) return;
      const key = event.key.toLowerCase();
      if (["e", "s"].includes(key)) {
        setSelected(null);
        finishTurn();
        return;
      }
      if (key === "a" && burstReady) {
        setAscendMode((on) => !on);
        return;
      }
      const index = Number(event.key) - 1;
      if (index >= 0 && index < player.hand.length) {
        setSelected(null);
        if (swapMode) doSwap(index);
        else if (ascendMode) doAscend(index);
        else playCard(index);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // doSwap / doAscend only use stable setters, swap() and ascend()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canAct, swapMode, ascendMode, burstReady, player.hand.length, playCard, finishTurn, winner, menuOpen, logOpen]);

  const status = winner
    ? "Game over"
    : paused
    ? "Paused"
    : choosingHand
    ? "Choose your opening hand"
    : playerTurn
    ? `Your turn · ${player.aura} aura`
    : `${opponent.shortName}'s turn…`;
  const canClash = state.stakesEnabled && canAct && !state.clashed.Player && state.stakes < 4;

  return (
    <div className={`battle-bg table-room min-h-[100dvh] text-slate-100 ${arena ? "has-arena" : ""}`}>
      <ArenaBackdrop arena={state.arena} />
      {/* One calm column (landscape phones: board left, hand right). The battlefield
          and hand are sized from the space left over (useFitCards), so nothing scrolls. */}
      <div ref={stageRef} className="battle-stage mx-auto flex h-[100dvh] max-w-3xl flex-col lg:max-w-6xl px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-[calc(0.5rem+env(safe-area-inset-top))] short:pb-[calc(0.125rem+env(safe-area-inset-bottom))] short:pt-[calc(0.25rem+env(safe-area-inset-top))] sm:px-4 sm:pb-3 sm:pt-3 land:max-w-6xl land:pb-[calc(0.375rem+env(safe-area-inset-bottom))] land:pl-[max(0.75rem,env(safe-area-inset-left))] land:pr-[max(0.75rem,env(safe-area-inset-right))] land:pt-[calc(0.375rem+env(safe-area-inset-top))]">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 short:gap-1.5 land:flex-row land:gap-3">
          <div className="contents land:flex land:min-h-0 land:min-w-0 land:flex-[1.2] land:flex-col land:gap-1.5">
            {/* Top bar */}
            <header className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
              <Button size="sm" variant="secondary" className="!px-2.5 text-lg" onClick={() => setMenuOpen(true)} disabled={Boolean(winner)} aria-label="Menu">
                <Icon name="menu" />
              </Button>
              <div className="min-w-0 text-center">
                <div className="ec-title tabular text-base leading-tight text-white sm:text-lg">
                  Round {round}
                  {state.stakes > 1 && (
                    <span className="stakes-badge ml-2" title={`Stakes ×${state.stakes}: a win pays ×${state.stakes}, a loss earns ÷${state.stakes}.`}>
                      ×{state.stakes}
                    </span>
                  )}
                </div>
                <div className={`truncate text-xs font-extrabold [text-shadow:0_1.5px_0_#0b1b45] ${playerTurn ? "text-white" : "text-white/75"}`}>{status}</div>
              </div>
              <div className="flex items-center gap-1">
                {canClash && (
                  <Button
                    size="sm"
                    variant="danger"
                    className="clash-btn"
                    onClick={clash}
                    title={`Clash! Double the stakes to ×${state.stakes * 2}: a win pays more, a loss earns less. Each side may Clash once.`}
                  >
                    <Icon name="swords" /> ×{state.stakes * 2}
                  </Button>
                )}
                <Button size="sm" variant="secondary" className="!px-2.5 text-lg" onClick={() => setLogOpen(true)} aria-label="Battle log">
                  <Icon name="scroll" />
                </Button>
              </div>
            </header>
            <ArenaBadge arena={state.arena} field={state.field} round={round} />

            {/* The card table: the opponent's seat at the far side, yours at the near side. */}
            <section data-drop={drag ? "table" : undefined} className={`table-felt relative ${drag && !aimingAtUnits ? "is-drop" : ""} flex min-h-0 flex-1 flex-col gap-2 rounded-[1.25rem] p-2 sm:p-3 land:gap-1 land:p-1.5 lg:grid lg:grid-cols-[minmax(17rem,22rem)_1fr] lg:grid-rows-[auto_1fr_auto] lg:gap-x-6 lg:p-5`}>
              {/* Opponent: just who they are, their health and their hand size. */}
              <div ref={foeSeatRef} className="relative mx-auto w-full max-w-md lg:col-start-1 lg:row-start-1" data-coach="foe">
                <Floaters items={foeFx.items} />
                <div key={`foe-hit-${foeFx.hits}`} className={foeFx.hits ? "anim-hit" : ""}>
                  <CombatantBar
                    compact
                    stats={ai}
                    title={opponent.name}
                    active={aiThinking}
                    avatar={
                      <div className={`relative ${aiThinking ? "anim-think" : ""}`}>
                        <Portrait portrait={foePortrait} size={44} title={opponent.name} className="h-9 w-9 sm:h-11 sm:w-11 land:h-8 land:w-8" />
                        {mood.icon && (
                          <span key={state.aiMood} className={`mood-badge mood-${state.aiMood}`} title={mood.label} aria-label={`${opponent.shortName} looks ${mood.label.toLowerCase()}`}>
                            <Icon name={mood.icon} />
                          </span>
                        )}
                      </div>
                    }
                    aside={<HandStack count={ai.hand.length} considering={aiThinking && state.aiIntent?.kind === "card"} />}
                    burst={<BurstMeter stats={ai} noBleed={state.rules.noBleed} compact />}
                  >
                    <ModifierChips modifiers={opponent.modifiers} iconsOnly />
                  </CombatantBar>
                </div>
                <UnitRow units={ai.units} side="AI" targetable={aimingAtUnits} events={events} className="mt-1" />
                {/* The opponent's speech: over the top edge of their nameplate (over their name,
                    clear of their HP and of the cards on the table); on a wide table it hangs
                    below the plate instead. */}
                <div className="seat-speech pointer-events-none absolute -top-4 left-12 right-2 z-30 flex text-sm sm:left-16 lg:left-10 lg:right-auto lg:top-full lg:mt-1 lg:max-w-[85%]">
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
              </div>

              {/* This turn's cards. They stay until the turn ends, then the table is cleared. */}
              <div data-coach="field" aria-label="Battlefield" className="flex min-h-0 flex-1 flex-col items-center justify-center gap-1 overflow-hidden lg:col-start-2 lg:row-span-3 lg:row-start-1">
                <div ref={fieldRef} className="flex min-h-0 w-full flex-1 items-center justify-center">
                  <TableCards
                    table={state.table}
                    matchId={matchId}
                    emptyText={winner ? "" : state.table.side === "player" ? "Your turn — play a card" : `${opponent.shortName} is thinking…`}
                  />
                </div>
                <p className="line-clamp-1 w-full shrink-0 text-center text-[11px] font-extrabold text-slate-300 sm:text-xs">{latest}</p>
              </div>

              <div ref={youSeatRef} className="relative mx-auto w-full max-w-md lg:col-start-1 lg:row-start-3" data-coach="you">
                <UnitRow units={player.units} side="Player" events={events} className="mb-1" />
                <Floaters items={youFx.items} />
                <div key={`you-hit-${youFx.hits}`} className={youFx.hits ? "anim-hit" : ""}>
                  <CombatantBar
                    stats={player}
                    title={title ? `${profile.playerName} · ${title}` : profile.playerName}
                    active={playerTurn}
                    avatar={<Portrait portrait={PLAYER_PORTRAIT} size={40} title="You" className="h-9 w-9 sm:h-10 sm:w-10 land:h-8 land:w-8" />}
                    burst={<BurstMeter stats={player} noBleed={state.rules.noBleed} onAttune={canAct ? attune : null} />}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Hand */}
          <div className="contents land:flex land:min-h-0 land:min-w-0 land:flex-1 land:flex-col land:justify-center land:gap-1">
            <div data-coach="hint" className="relative flex min-h-[2.5rem] shrink-0 items-center justify-center gap-2 text-center text-xs font-extrabold text-white [text-shadow:0_1.5px_0_#0b1b45] sm:min-h-[3rem] sm:text-sm">
              {choosingHand ? (
                <>
                  <p className="min-w-0 flex-1 text-left leading-snug text-white">
                    <b className="font-display font-normal">Opening hand.</b> Tap cards to send them back and draw new ones.
                  </p>
                  <Button size="sm" variant="primary" className="shrink-0" onClick={() => finishMulligan([...mulliganPicks])}>
                    <Icon name={mulliganPicks.size ? "refresh" : "check"} /> {mulliganPicks.size ? `Redraw ${mulliganPicks.size}` : "Keep"}
                  </Button>
                </>
              ) : touch && selectedCard && canAct ? (
                <>
                  <p className="min-w-0 flex-1 text-left leading-snug text-white land:line-clamp-3">
                    <b className="font-display font-normal">{selectedCard.name}:</b> {cardTooltip(selectedCard, player, ai)}
                  </p>
                  {!player.swapped && (
                    <Button size="sm" variant="neutral" className="shrink-0" onClick={() => doSwap(selected)} title="Once a turn: discard this card and draw another.">
                      <Icon name="refresh" />
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    className="shrink-0"
                    onClick={() => play(selected)}
                    data-sfx="none"
                    disabled={!canAfford(selectedCard, player)}
                  >
                    <Icon name="play" /> Play
                  </Button>
                </>
              ) : (
                <>
                  <p className="min-w-0 flex-1 truncate text-left">
                    {canAct
                      ? ascendMode
                        ? `Pick a ${burstElementNow} card to make Ascendant — the lower its rarity, the higher it climbs.`
                        : swapMode
                        ? "Pick a card to swap for a new one."
                        : autoEnd
                        ? `Nothing to play — ending your turn in ${autoEnd}…`
                        : !canPlayAny && !burstReady
                        ? "Out of aura — end your turn."
                        : sealedNoCard
                        ? `Ascension is sealed — you need a ${burstElementNow} card in hand.`
                        : burstPrimed && !burstReady
                        ? `Ascension is primed. ${ascendInfo.seal.hint}`
                        : touch
                        ? "Tap a card to read it, or drag it onto the table."
                        : ""
                      : winner || paused
                      ? ""
                      : `${opponent.shortName} is playing…`}
                  </p>
                  {canAct && burstReady && (
                    <Button
                      size="sm"
                      variant={ascendMode ? "neutral" : "violet"}
                      className={`shrink-0 ${ascendMode ? "" : "burst-btn"}`}
                      data-coach="burst"
                      onClick={() => {
                        setSwapMode(false);
                        setAscendMode((on) => !on);
                      }}
                      aria-pressed={ascendMode}
                      title={`Ascend (A): a ${burstElementNow} card in your hand becomes Ascendant for its next play — its numbers multiplied (a Common ×2 … a Mythic ×1.5${
                        ascendBonus ? `, +${+ascendBonus.toFixed(2)} from resonance` : ""
                      }), same aura cost, and ${ascendInfo.rider}.${ascendBonus ? "" : " Play more cards of its element first for resonance (+0.15× each)."}`}
                    >
                      {ascendMode ? (
                        "Cancel"
                      ) : (
                        <>
                          <Icon name="sparkle" /> Ascend{ascendBonus > 0 && <span className="ml-1 opacity-80">+{+ascendBonus.toFixed(2)}×</span>}
                        </>
                      )}
                    </Button>
                  )}
                  {canAct && !player.swapped && !touch && (
                    <Button
                      size="sm"
                      variant={swapMode ? "secondary" : "neutral"}
                      className="shrink-0"
                      onClick={() => {
                        setAscendMode(false);
                        setSwapMode((on) => !on);
                      }}
                      title="Once a turn: discard a card and draw another. You can also drag a card onto the swap slot."
                      aria-pressed={swapMode}
                    >
                      <Icon name="refresh" /> {swapMode ? "Cancel" : "Swap"}
                    </Button>
                  )}
                </>
              )}
              {/* End turn: unspent aura carries over; you draw back up to a full hand. */}
              {canAct && !(touch && selectedCard) && (
                <Button
                  size="sm"
                  variant="primary"
                  className={`shrink-0 sm:min-h-[46px] sm:px-5 sm:text-base ${autoEnd || (!canPlayAny && !burstReady) ? "auto-end" : ""}`}
                  data-coach="endturn"
                  onClick={() => {
                    setSelected(null);
                    finishTurn();
                  }}
                  title="End your turn (E). Unspent aura carries over."
                >
                  <Icon name="forward" /> End turn{autoEnd ? ` (${autoEnd})` : ""}
                </Button>
              )}
              {/* While dragging: drop here to swap the card for a new one. */}
              {drag && !player.swapped && (
                <div data-drop="swap" className={`swap-slot ${drag.over === "swap" ? "is-over" : ""}`}>
                  <Icon name="refresh" /> Swap
                </div>
              )}
            </div>
            {/* The hand fans out as an overlapping stack; the card under your pointer (or the one you tapped) rises. */}
            <div
              ref={handRef}
              data-coach="hand"
              className="hand-fan flex min-h-0 flex-[1.5] items-end justify-center short:flex-[1.2] land:flex-1 land:items-center lg:flex-[0.9]"
            >
              {player.hand.map((card, index) => {
                const isAttack = card.type === "Attack";
                const marked = choosingHand && mulliganPicks.has(index);
                const isSelected = (touch && selected === index) || marked;
                const affordable = canAfford(card, player);
                const ascendable = ascendMode && isAscendable(player.burst, card);
                const isDragged = drag?.index === index;
                const shown = isAttack ? previewAttackDamage(card, player, ai) : card.board ? undefined : mainValue(card, player);
                const guard = guards(ai)[0];
                const offset = index - (handCount - 1) / 2;
                const lift = fanDrop((handCount - 1) / 2) - fanDrop(offset);
                return (
                  <div
                    key={card.uid}
                    className={`fan-card ${isSelected ? "is-selected" : ""} ${isDragged ? "is-dragged" : ""}`}
                    style={{ "--tilt": `${offset * FAN_TILT}deg`, "--drop": -lift, zIndex: index + 1 }}
                  >
                    <div className="anim-deal" style={{ animationDelay: `${index * 90}ms` }}>
                      <button
                        {...bind(index)}
                        onClick={() => handleCardTap(index)}
                        data-sfx={touch && selected !== index ? "tick" : "none"}
                        disabled={choosingHand ? false : !canAct || (ascendMode ? !ascendable : !touch && !affordable && !swapMode)}
                        aria-label={
                          choosingHand
                            ? `${marked ? "Keep" : "Redraw"} ${card.name}`
                            : swapMode
                            ? `Swap ${card.name}`
                            : ascendMode
                            ? `Ascend ${card.name}${ascendable ? ` (×${+multFor(card).toFixed(2)})` : ""}`
                            : `Play ${card.name} (${index + 1})${affordable ? "" : ", not enough aura"}`
                        }
                        aria-pressed={touch || choosingHand ? isSelected : undefined}
                        className={`hand-card relative block rounded-2xl transition-transform duration-200 ${
                          ascendMode ? (ascendable ? "is-ascend-pick" : "hand-dim cursor-not-allowed") : choosingHand || swapMode ? "" : canAct && affordable ? "is-playable" : "hand-dim cursor-not-allowed"
                        } ${isSelected ? "hand-selected" : ""}`}
                        data-tooltip-id={touch || drag ? undefined : "card-tip"}
                        data-tooltip-content={touch || drag ? undefined : cardTooltip(card, player, ai)}
                      >
                        <TiltCard active={canAct && !touch && !drag}>
                          <Card
                            {...card}
                            size="hand"
                            matchup={isAttack ? matchupLabel(state.rules.noStance ? 1 : elementMultiplier(card.element, guard ? guard.element : ai.stance)) : undefined}
                            displayValue={shown}
                          />
                        </TiltCard>
                        {ascendable && (
                          <span className="ascend-mult" aria-hidden="true">
                            ×{+multFor(card).toFixed(2)}
                          </span>
                        )}
                        {feedsBurst(player.burst, card) && !choosingHand && (
                          <span className="burst-feed" style={{ "--burst": ELEMENT_THEMES[card.element]?.glow }} title="Charges your Ascension" aria-hidden="true" />
                        )}
                        {marked && (
                          <span className="mulligan-mark" aria-hidden="true">
                            <Icon name="refresh" />
                          </span>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
              {/* The card being dragged follows the pointer (inside the hand, so it keeps the hand's card size). */}
              {drag && dragged && (
                <div className={`drag-ghost ${drag.over ? "is-over" : ""}`} style={{ left: drag.x - drag.dx, top: drag.y - drag.dy }} aria-hidden="true">
                  <Card {...dragged} size="hand" />
                </div>
              )}
            </div>
            {!touch && <Tooltip id="card-tip" className="max-w-xs" />}
          </div>
        </main>
      </div>

      <BurstFx events={events} />
      <CombatFx key={matchId} events={events} table={state.table} anchors={fxAnchors} stage={stageRef} />

      {banner && (
        <div className={`turn-banner ${banner.sub && round === 1 ? "is-long" : ""} ${banner.foe ? "is-foe" : ""}`} key={`${matchId}-${round}-${banner.title}`} aria-hidden="true">
          <div>
            {banner.title}
            {banner.sub && <small className="turn-banner-sub">{banner.sub}</small>}
          </div>
        </div>
      )}

      {/* Battle log */}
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
          <details className="rounded-[1rem] border-[3px] border-outline bg-slate-950 px-3 py-2.5 shadow-[inset_0_3px_0_rgba(0,0,0,.25)]">
            <summary className="cursor-pointer font-display text-base text-white">
              <Icon name="book" className="text-amber-400 drop-shadow-[0_2px_0_#0b1b45]" /> Rules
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
          <p className="text-center text-xs text-slate-400">
            {mode.forfeitNote}
          </p>
        </div>
      </Modal>

      <Coach tutorial={tutorial} state={state} opponent={opponent} playerTurn={playerTurn} touch={touch} hidden={paused || Boolean(winner)} />

      {outcome?.result === "win" && <Confetti key={matchId} />}

      {/* Results */}
      <Modal open={Boolean(winner && outcome)} title={RESULT_TEXT[outcome?.result]?.title ?? ""}>
        {outcome && <mode.Results outcome={outcome} opponent={opponent} round={round} player={player} ai={ai} onRematch={handleRematch} context={context} />}
      </Modal>
    </div>
  );
}
