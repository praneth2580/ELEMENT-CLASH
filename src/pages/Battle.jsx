import React, { useEffect, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Tooltip } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import Card, { CardBack } from "../components/Card";
import { BattleLog, ElementLegend, ModifierChips, RulesSummary, StatusPanel, stripEmoji } from "../components/GameUI";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import Icon from "../components/Icon";
import { Button, Modal } from "../components/ui";
import { effectiveBattleCard, getProgress } from "../cards/progression/cardProgression";
import useGame from "../hooks/useGame";
import useFitCards from "../hooks/useFitCards";
import { buildOpponentDeck } from "../scripts/opponents";
import { AI_SPEEDS } from "../scripts/progression";
import { ELEMENT_ICONS, canAfford, elementMultiplier, mainValue, matchupLabel, previewAttackDamage } from "../scripts/rules";
import { useProfile } from "../state/ProfileContext";
import { cardTooltip, comboLabel } from "../features/battle/cardInfo";
import { Confetti, Floaters, TiltCard, useChatter, useFloaters, useTouchFirst } from "../features/battle/effects";
import IntentStrip from "../features/battle/IntentStrip";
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
  useBattleSounds(state, opponent);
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
              <div data-coach="foe" className="relative col-span-3 row-start-2 min-w-0 land:col-span-1 land:col-start-2 land:row-start-1 lg:col-span-1 lg:col-start-2 lg:row-start-1">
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
              data-coach="field"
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

            <div className="relative" data-coach="you">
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
            <div data-coach="hint" className="flex min-h-[2.75rem] shrink-0 items-center justify-center gap-2 text-center text-xs text-slate-400 short:min-h-[2.5rem] sm:text-sm land:min-h-[2.5rem] land:text-xs">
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
            {/* Top padding leaves room for the number badges and a lifted (selected) card. */}
            <div ref={handRef} data-coach="hand" className="flex min-h-0 flex-[1.5] items-end justify-center gap-2 pt-3 short:flex-[1.2] sm:gap-5 lg:flex-[1.2] land:flex-1 land:items-center land:gap-2">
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
                      data-sfx={touch && selected !== index ? "tick" : "none"}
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
