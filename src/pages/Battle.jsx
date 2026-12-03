import React, { useEffect, useRef, useState } from "react";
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
import { ELEMENT_ICONS, HAND_SIZE, canAfford, elementMultiplier, mainValue, matchupLabel, previewAttackDamage } from "../scripts/rules";
import { useProfile } from "../state/ProfileContext";
import { cardTooltip, comboLabel } from "../features/battle/cardInfo";
import { Confetti, Floaters, TiltCard, useChatter, useFloaters, useTouchFirst } from "../features/battle/effects";
import CombatantBar from "../features/battle/CombatantBar";
import TableCards, { tableWidth } from "../features/battle/TableCards";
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

// Hand fan: each card after the first shows FAN_STEP of its 20em width.
const FAN_STEP = 11;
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
/** The opponent's face-down hand as a small stack with a count. */
function HandStack({ count }) {
  return (
    <div className="relative mr-1 shrink-0" aria-label={`${count} cards in hand`} title={`${count} cards in hand`}>
      <div className="relative" style={{ width: "calc(var(--back-fs) * 20 + 8px)", height: "calc(var(--back-fs) * 30 + 4px)" }}>
        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
          <div key={i} className="absolute" style={{ left: i * 4, top: (2 - i) * 2 }}>
            <CardBack size="back" />
          </div>
        ))}
      </div>
      <span className="absolute -bottom-1 -right-1 rounded-full bg-slate-900 px-1.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-600/60">{count}</span>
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

  const { state, playCard, endTurn, restart, forfeit } = useGame({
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
  const { player, ai, turn, round, winner, log, lastPlayed, matchId } = state;
  useDocumentTitle(`Duel with ${opponent.name}`);
  const playerTurn = turn === "player" && !winner && !paused;
  const aiThinking = turn === "ai" && !winner && !paused;
  const latest = stripEmoji(log[log.length - 1]?.text ?? "");
  const canPlayAny = player.hand.some((c) => canAfford(c, player));
  const handCount = player.hand.length;
  // Size the cards to the space the layout leaves them (see useFitCards).
  const fieldRef = useRef(null);
  const handRef = useRef(null);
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

  // Round banner: who you're facing, then each new round.
  const [banner, setBanner] = useState(null);
  useEffect(() => {
    if (winner) return undefined;
    setBanner(round === 1 ? `${opponent.name} · Round 1` : `Round ${round}`);
    const t = setTimeout(() => setBanner(null), 1300);
    return () => clearTimeout(t);
  }, [round, matchId, winner, opponent.name]);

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
    <div className="battle-bg table-room min-h-[100dvh] text-slate-100" style={{ "--foe-glow": `${opponent.portrait.bg[1]}33` }}>
      {/* One calm column (landscape phones: board left, hand right). The battlefield
          and hand are sized from the space left over (useFitCards), so nothing scrolls. */}
      <div className="mx-auto flex h-[100dvh] max-w-3xl flex-col lg:max-w-6xl px-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-[calc(0.5rem+env(safe-area-inset-top))] short:pb-[calc(0.125rem+env(safe-area-inset-bottom))] short:pt-[calc(0.25rem+env(safe-area-inset-top))] sm:px-4 sm:pb-3 sm:pt-3 land:max-w-6xl land:pb-[calc(0.375rem+env(safe-area-inset-bottom))] land:pl-[max(0.75rem,env(safe-area-inset-left))] land:pr-[max(0.75rem,env(safe-area-inset-right))] land:pt-[calc(0.375rem+env(safe-area-inset-top))]">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 short:gap-1.5 land:flex-row land:gap-3">
          <div className="contents land:flex land:min-h-0 land:min-w-0 land:flex-[1.2] land:flex-col land:gap-1.5">
            {/* Top bar */}
            <header className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
              <Button size="sm" variant="ghost" onClick={() => setMenuOpen(true)} disabled={Boolean(winner)} aria-label="Menu">
                <Icon name="menu" />
              </Button>
              <div className="min-w-0 text-center">
                <div className="ec-title text-sm leading-tight text-amber-100">Round {round}</div>
                <div className={`truncate text-xs ${playerTurn ? "text-amber-300" : "text-slate-400"}`}>{status}</div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => setLogOpen(true)} aria-label="Battle log">
                <Icon name="scroll" />
              </Button>
            </header>

            {/* The card table: the opponent's seat at the far side, yours at the near side. */}
            <section className="table-felt relative m-[9px] flex min-h-0 flex-1 flex-col gap-2 rounded-[1.75rem] p-2 sm:p-3 land:gap-1.5 lg:grid lg:grid-cols-[minmax(17rem,22rem)_1fr] lg:grid-rows-[auto_1fr_auto] lg:gap-x-6 lg:p-5">
              {/* Opponent: just who they are, their health and their hand size. */}
              <div className="relative mx-auto w-full max-w-md lg:col-start-1 lg:row-start-1" data-coach="foe">
                <Floaters items={foeFx.items} />
                <div key={`foe-hit-${foeFx.hits}`} className={foeFx.hits ? "anim-hit" : ""}>
                  <CombatantBar
                    compact
                    stats={ai}
                    title={opponent.name}
                    active={aiThinking}
                    avatar={
                      <div className={aiThinking ? "anim-think" : ""}>
                        <Portrait portrait={opponent.portrait} size={44} title={opponent.name} className="h-9 w-9 drop-shadow-xl sm:h-11 sm:w-11 land:h-8 land:w-8" />
                      </div>
                    }
                    aside={<HandStack count={ai.hand.length} />}
                  >
                    <ModifierChips modifiers={opponent.modifiers} iconsOnly />
                  </CombatantBar>
                </div>
                {/* The opponent's speech: over the bottom of their nameplate (never over the cards
                    on the table); on a wide table it hangs below the plate instead. */}
                <div className="seat-speech pointer-events-none absolute bottom-1.5 left-12 right-2 z-30 flex text-sm sm:left-16 lg:bottom-auto lg:left-10 lg:right-auto lg:top-full lg:mt-1 lg:max-w-[85%]">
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
                <p className="line-clamp-1 w-full shrink-0 text-center text-[11px] text-emerald-50/50 sm:text-xs">{latest}</p>
              </div>

              <div className="relative mx-auto w-full max-w-md lg:col-start-1 lg:row-start-3" data-coach="you">
                <Floaters items={youFx.items} />
                <div key={`you-hit-${youFx.hits}`} className={youFx.hits ? "anim-hit" : ""}>
                  <CombatantBar
                    stats={player}
                    title={title ? `${profile.playerName} · ${title}` : profile.playerName}
                    active={playerTurn}
                    avatar={<Portrait portrait={PLAYER_PORTRAIT} size={40} title="You" className="h-9 w-9 sm:h-10 sm:w-10 land:h-8 land:w-8" />}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Hand */}
          <div className="contents land:flex land:min-h-0 land:min-w-0 land:flex-1 land:flex-col land:justify-center land:gap-1">
            <div data-coach="hint" className="flex min-h-[2.5rem] shrink-0 items-center justify-center gap-2 text-center text-xs text-slate-400 sm:text-sm">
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
                    data-sfx="none"
                    disabled={!canAfford(selectedCard, player)}
                  >
                    <Icon name="play" /> Play
                  </Button>
                </>
              ) : (
                <p className="min-w-0 flex-1 truncate text-left">
                  {playerTurn ? (chain ? chain : canPlayAny ? "" : "Out of aura — end your turn.") : winner || paused ? "" : `${opponent.shortName} is playing…`}
                </p>
              )}
              {/* End turn: unspent aura carries over; you draw back up to a full hand. */}
              {playerTurn && !(touch && selectedCard) && (
                <Button
                  size="sm"
                  variant={canPlayAny ? "ghost" : "primary"}
                  className="shrink-0 border-slate-700"
                  data-coach="endturn"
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
            {/* The hand fans out as an overlapping stack; the card under your pointer (or the one you tapped) rises. */}
            <div
              ref={handRef}
              data-coach="hand"
              className="hand-fan flex min-h-0 flex-[1.5] items-end justify-center short:flex-[1.2] land:flex-1 land:items-center lg:flex-[0.9]"
            >
              {player.hand.map((card, index) => {
                const isAttack = card.type === "Attack";
                const isSelected = touch && selected === index;
                const affordable = canAfford(card, player);
                const combo = playerTurn && affordable ? comboLabel(card, player) : "";
                const shown = isAttack ? previewAttackDamage(card, player, ai) : mainValue(card, player);
                const offset = index - (handCount - 1) / 2;
                const lift = fanDrop((handCount - 1) / 2) - fanDrop(offset);
                return (
                  <div
                    key={card.uid}
                    className={`fan-card ${isSelected ? "is-selected" : ""}`}
                    style={{ "--tilt": `${offset * FAN_TILT}deg`, "--drop": -lift, zIndex: index + 1 }}
                  >
                    <div className="anim-deal" style={{ animationDelay: `${index * 90}ms` }}>
                      <button
                        onClick={() => handleCardTap(index)}
                        data-sfx={touch && selected !== index ? "tick" : "none"}
                        disabled={!playerTurn || (!touch && !affordable)}
                        aria-label={`Play ${card.name} (${index + 1})${affordable ? "" : ", not enough aura"}`}
                        aria-pressed={touch ? isSelected : undefined}
                        className={`relative block rounded-2xl transition-transform duration-200 ${playerTurn && affordable ? "" : "hand-dim cursor-not-allowed"} ${
                          isSelected ? "hand-selected" : ""
                        }`}
                        data-tooltip-id={touch ? undefined : "card-tip"}
                        data-tooltip-content={touch ? undefined : cardTooltip(card, player, ai)}
                      >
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
                  </div>
                );
              })}
            </div>
            {!touch && <Tooltip id="card-tip" className="max-w-xs" />}
          </div>
        </main>
      </div>

      {banner && (
        <div className="turn-banner" key={`${matchId}-${round}`} aria-hidden="true">
          <div>{banner}</div>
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
