import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Tooltip } from "react-tooltip";
import "react-tooltip/dist/react-tooltip.css";
import Card, { CardBack, describeSpecial } from "../components/Card";
import { BattleLog, ElementLegend, RulesSummary, StatusPanel } from "../components/GameUI";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import { Button, LevelBadge, Modal, XpBar } from "../components/ui";
import useGame from "../hooks/useGame";
import { validateDeck } from "../scripts/deckRules";
import { getOpponent, buildOpponentDeck, pickLine } from "../scripts/opponents";
import { AI_SPEEDS, canOpenPack, getLevel } from "../scripts/progression";
import { elementMultiplier, matchupLabel, previewAttackDamage } from "../scripts/rules";
import { useProfile } from "../state/ProfileContext";
import "../Battle.css";
import "../Card.css";

/** Plain-language explanation of what a card will do right now. */
function cardTooltip(card, player, opponent) {
  const lines = [];
  if (card.type === "Attack") {
    const multiplier = elementMultiplier(card.element, opponent.stance);
    let line = `Deals ${previewAttackDamage(card, player, opponent)} damage`;
    if (multiplier > 1) line += ` (strong vs ${opponent.stance})`;
    if (multiplier < 1) line += ` (weak vs ${opponent.stance})`;
    lines.push(line);
  } else if (card.type === "Defend") {
    lines.push(`Raises ${card.value} shield`);
  } else if (card.type === "Heal") {
    lines.push(`Restores ${card.value} HP`);
  }
  if (card.special) {
    const ready = player.aura >= card.cost;
    lines.push(`Special: ${describeSpecial(card.special)} — costs ${card.cost} aura ${ready ? "(ready)" : `(you have ${player.aura})`}`);
  }
  lines.push(`Sets your stance to ${card.element}`);
  return lines.join(" · ");
}

const RESULT_TEXT = {
  win: { icon: "🏆", title: "Victory!", color: "text-amber-300" },
  loss: { icon: "💀", title: "Defeat", color: "text-rose-300" },
  draw: { icon: "🤝", title: "Draw", color: "text-slate-200" },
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
    if (dShield > 0) out.push({ text: `+${dShield} 🛡️`, kind: "shield" });
    if (dShield < 0) out.push({ text: `${dShield} 🛡️`, kind: "shield-loss" });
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
    if (foeLost >= 22) say("tookBig");
    else if (youLost >= 22) say("dealtBig");
    else if (!saidLow.current && state.ai.HP > 0 && state.ai.HP < state.ai.maxHP * 0.3) {
      saidLow.current = true;
      say("low");
    }
  }, [state, say]);

  return line;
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

/** Needs a playable deck and an unlocked opponent from the duel screen. */
export default function Battle() {
  const location = useLocation();
  const { profile } = useProfile();
  const setup = location.state;
  const deck = profile.decks.find((d) => d.id === setup?.deckId);
  const opponent = setup?.opponentId ? getOpponent(setup.opponentId) : null;

  // Only check when the battle starts; later profile changes (rewards) don't matter.
  const [startable] = useState(
    () =>
      Boolean(deck && opponent) &&
      validateDeck(deck.cards, profile.collection).valid &&
      opponent.unlockLevel <= getLevel(profile)
  );
  if (!startable) return <Navigate to="/play" replace />;

  return <BattleView deck={deck} opponent={opponent} />;
}

// ---- the battle ---------------------------------------------------------------------

function BattleView({ deck, opponent }) {
  const navigate = useNavigate();
  const { profile, recordMatch } = useProfile();

  const [menuOpen, setMenuOpen] = useState(false);
  const [outcome, setOutcome] = useState(null); // { result, reward, forfeit, xpBefore }

  const { state, playCard, restart, forfeit } = useGame({
    engineConfig: {
      playerDeck: deck.cards,
      opponent: opponent.id,
      playerName: profile.playerName,
      createAiDeck: () => buildOpponentDeck(opponent, deck.cards),
    },
    aiDelay: AI_SPEEDS[profile.settings.aiSpeed] ?? AI_SPEEDS.normal,
    paused: menuOpen,
  });
  const { player, ai, turn, round, winner, log, lastPlayed, matchId } = state;
  const playerTurn = turn === "player" && !winner && !menuOpen;
  const aiThinking = turn === "ai" && !winner && !menuOpen;
  const latest = log[log.length - 1]?.text;

  const line = useChatter(state, opponent);
  const foeFx = useFloaters(ai, matchId);
  const youFx = useFloaters(player, matchId);

  // Round banner
  const [banner, setBanner] = useState(null);
  useEffect(() => {
    if (winner) return undefined;
    setBanner(round === 1 ? `⚔️ ${opponent.name}` : `Round ${round}`);
    const t = setTimeout(() => setBanner(null), 1100);
    return () => clearTimeout(t);
  }, [round, matchId, winner, opponent.name]);

  // Record each finished match exactly once.
  const recorded = useRef(new Set());
  const finishMatch = useCallback(
    (snapshot, { forfeited = false } = {}) => {
      if (!snapshot.winner || recorded.current.has(snapshot.matchId)) return;
      recorded.current.add(snapshot.matchId);
      const result = snapshot.winner === "Player" ? "win" : snapshot.winner === "AI" ? "loss" : "draw";
      const xpBefore = profile.xp;
      const reward = recordMatch({
        result,
        opponentId: opponent.id,
        rounds: snapshot.round,
        deckName: deck.name,
        forfeit: forfeited,
      });
      setOutcome({ result, reward, forfeit: forfeited, xpBefore });
    },
    [recordMatch, opponent.id, deck.name, profile.xp]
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

  // Keyboard: 1–3 plays a card, Esc opens the menu (the menu's own Esc closes it).
  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape" && !winner && !menuOpen) setMenuOpen(true);
      const index = Number(event.key) - 1;
      if (playerTurn && index >= 0 && index < player.hand.length) playCard(index);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playerTurn, player.hand.length, playCard, winner, menuOpen]);

  return (
    <div className="battle-bg min-h-screen text-slate-100" style={{ "--foe-glow": `${opponent.portrait.bg[1]}33` }}>
      <div className="mx-auto max-w-6xl space-y-3 px-3 py-3 sm:px-4">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-3">
          <Button size="sm" onClick={() => setMenuOpen(true)} disabled={Boolean(winner)}>
            ☰ Menu
          </Button>
          <div className="text-center">
            <div className="text-lg font-bold">Round {round}</div>
            <div className="text-xs text-slate-400">
              {winner ? "Game over" : menuOpen ? "Paused" : playerTurn ? "Your turn" : `${opponent.shortName} is thinking…`}
            </div>
          </div>
          <div className="hidden text-right text-xs text-slate-400 sm:block">
            <div className="font-semibold text-slate-200">{deck.name}</div>
            <ElementLegend />
          </div>
          <div className="text-right text-xs text-slate-400 sm:hidden">{deck.name}</div>
        </header>

        <div className="grid gap-4 lg:grid-cols-[1fr_19rem]">
          <main className="space-y-3">
            <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
              {/* Left: opponent above, you below */}
              <div className="flex flex-col gap-3">
                <section className="flex items-center gap-3">
                  <div className={aiThinking ? "anim-think" : ""}>
                    <Portrait portrait={opponent.portrait} size={68} title={opponent.name} className="drop-shadow-xl" />
                  </div>
                  <div className="min-h-[2.75rem] min-w-0 flex-1">
                    {line ? (
                      <div key={line} className="speech" role="status">
                        {line}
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
                  <div className="flex shrink-0 -space-x-4 pr-1" aria-label={`${ai.hand.length} cards in hand`}>
                    {ai.hand.map((card, i) => (
                      <div key={card.uid} className="anim-deal" style={{ transform: `rotate(${(i - 1) * 8}deg)` }}>
                        <CardBack size="xs" />
                      </div>
                    ))}
                  </div>
                </section>
                <div className="relative">
                  <Floaters items={foeFx.items} />
                  <div key={`foe-hit-${foeFx.hits}`} className={foeFx.hits ? "anim-hit" : ""}>
                    <StatusPanel stats={ai} title={opponent.name} active={aiThinking} />
                  </div>
                </div>
                <p className="min-h-[1.5rem] rounded-lg bg-slate-950/60 px-3 py-1.5 text-center text-sm font-medium text-slate-200">
                  {latest}
                </p>
                <div className="relative mt-auto">
                  <Floaters items={youFx.items} />
                  <div key={`you-hit-${youFx.hits}`} className={youFx.hits ? "anim-hit" : ""}>
                    <StatusPanel
                      stats={player}
                      title={profile.playerName}
                      active={playerTurn}
                      avatar={<Portrait portrait={PLAYER_PORTRAIT} size={36} title="You" />}
                    />
                  </div>
                </div>
              </div>

              {/* Right: battlefield — their card on top, yours below */}
              <section
                className="flex items-start justify-center gap-4 rounded-2xl border border-slate-800 bg-slate-950/50 p-3 lg:flex-col lg:items-center lg:gap-2"
                aria-label="Battlefield"
              >
                {[
                  [`${opponent.shortName} played`, lastPlayed.AI, "anim-slam-down"],
                  ["You played", lastPlayed.Player, "anim-slam-up"],
                ].map(([label, card, anim]) => (
                  <div key={label} className="flex flex-col items-center gap-1">
                    <span className="text-[10px] uppercase tracking-widest text-slate-500">{label}</span>
                    {card ? (
                      <div key={card.uid} className={`${anim} ${card.specialTriggered ? "special-burst" : ""}`}>
                        <Card {...card} size="field" specialReady={card.specialTriggered} />
                      </div>
                    ) : (
                      <div className="field-slot">✦</div>
                    )}
                  </div>
                ))}
              </section>
            </div>

            {/* Hand */}
            <section>
              <p className="mb-3 text-center text-sm text-slate-400">
                {playerTurn
                  ? "Choose a card (or press 1–3). Glowing cards trigger their special."
                  : winner
                  ? "Game over."
                  : menuOpen
                  ? "Paused."
                  : `Waiting for ${opponent.shortName}…`}
              </p>
              <div className="flex flex-wrap justify-center gap-3 sm:gap-5">
                {player.hand.map((card, index) => {
                  const isAttack = card.type === "Attack";
                  return (
                    <div key={card.uid} className="anim-deal" style={{ animationDelay: `${index * 90}ms` }}>
                      <button
                        onClick={() => playCard(index)}
                        disabled={!playerTurn}
                        aria-label={`Play ${card.name} (${index + 1})`}
                        className={`relative rounded-2xl transition-opacity ${playerTurn ? "" : "cursor-not-allowed opacity-50"}`}
                        data-tooltip-id="card-tip"
                        data-tooltip-content={cardTooltip(card, player, ai)}
                      >
                        <span className="absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-slate-800 px-2 text-xs text-slate-200 ring-1 ring-slate-600">
                          {index + 1}
                        </span>
                        <TiltCard active={playerTurn}>
                          <Card
                            {...card}
                            specialReady={Boolean(card.special) && player.aura >= card.cost}
                            matchup={isAttack ? matchupLabel(elementMultiplier(card.element, ai.stance)) : undefined}
                            displayValue={isAttack ? previewAttackDamage(card, player, ai) : undefined}
                          />
                        </TiltCard>
                      </button>
                    </div>
                  );
                })}
              </div>
              <Tooltip id="card-tip" className="max-w-xs" />
            </section>
          </main>

          <aside className="lg:sticky lg:top-3 lg:self-start">
            <BattleLog log={log} />
          </aside>
        </div>
      </div>

      {banner && (
        <div className="turn-banner" key={`${matchId}-${round}`} aria-hidden="true">
          <div>{banner}</div>
        </div>
      )}

      {/* Pause menu */}
      <Modal open={menuOpen && !winner} onClose={() => setMenuOpen(false)} title="Paused">
        <div className="grid gap-2">
          <Button variant="primary" onClick={() => setMenuOpen(false)}>
            ▶ Resume
          </Button>
          <details className="rounded-lg border border-slate-700 px-3 py-2">
            <summary className="cursor-pointer font-semibold">📖 Rules</summary>
            <div className="mt-2">
              <RulesSummary />
            </div>
          </details>
          <Button variant="danger" onClick={() => handleForfeit()}>
            🏳️ Forfeit match
          </Button>
          <Button variant="ghost" onClick={() => handleForfeit({ leave: true })}>
            Forfeit and quit to menu
          </Button>
          <p className="text-center text-xs text-slate-500">Forfeiting counts as a loss and earns nothing.</p>
        </div>
      </Modal>

      {outcome?.result === "win" && <Confetti key={matchId} />}

      {/* Results */}
      <Modal open={Boolean(winner && outcome)} title={RESULT_TEXT[outcome?.result]?.title ?? ""}>
        {outcome && <Results outcome={outcome} opponent={opponent} round={round} player={player} ai={ai} onRematch={handleRematch} />}
      </Modal>
    </div>
  );
}

function Results({ outcome, opponent, round, player, ai, onRematch }) {
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { reward } = outcome;
  const leveled = reward.levelAfter > reward.levelBefore;
  const newRival = reward.levelUp.milestones.find((m) => m.kind === "opponent");

  // Animate the XP bar from before to after.
  const [shownXp, setShownXp] = useState(outcome.xpBefore);
  useEffect(() => {
    const t = setTimeout(() => setShownXp(outcome.xpBefore + reward.xp), 350);
    return () => clearTimeout(t);
  }, [outcome.xpBefore, reward.xp]);

  // The opponent's reaction: their "lose" line when you win, and vice versa.
  const [quote] = useState(() =>
    pickLine(opponent, outcome.result === "win" ? "lose" : outcome.result === "loss" ? "win" : "intro")
  );

  return (
    <div className="space-y-4 text-center">
      <div className="flex items-center justify-center gap-3">
        <Portrait portrait={opponent.portrait} size={64} title={opponent.name} />
        <p className="speech text-left">{quote}</p>
      </div>
      <p className={`text-5xl ${RESULT_TEXT[outcome.result].color}`}>{RESULT_TEXT[outcome.result].icon}</p>
      <p className="text-sm text-slate-400">
        Round {round} · You {player.HP} HP · {opponent.name} {ai.HP} HP
      </p>

      {outcome.forfeit ? (
        <p className="text-slate-400">Forfeited — no rewards.</p>
      ) : (
        <div className="space-y-2 rounded-xl bg-slate-950/60 p-3">
          <div className="flex justify-center gap-4 text-lg font-bold">
            <span className="text-cyan-200">+{reward.shards} 💎</span>
            <span className="text-amber-200">+{reward.xp} XP</span>
          </div>
          {reward.firstWin && <p className="text-sm text-amber-300">⭐ First victory over {opponent.name}!</p>}
          <div className="flex items-center gap-2">
            <LevelBadge level={reward.levelAfter} />
            <XpBar xp={shownXp} className="flex-1 text-left" />
          </div>
        </div>
      )}

      {leveled && (
        <div className="level-up space-y-2 rounded-xl border border-amber-400/60 bg-amber-500/10 p-3 text-left">
          <p className="text-center text-lg font-black text-amber-300">⬆ LEVEL UP! Level {reward.levelAfter}</p>
          <p className="text-center text-sm text-slate-300">
            +{reward.levelUp.shards} 💎{reward.levelUp.packs ? ` · +${reward.levelUp.packs} free pack${reward.levelUp.packs > 1 ? "s" : ""}` : ""}
          </p>
          <ul className="space-y-1">
            {reward.levelUp.milestones.map((m) => (
              <li key={m.id} className="flex items-center gap-2 text-sm">
                {m.kind === "opponent" ? (
                  <Portrait portrait={getOpponent(m.opponentId).portrait} size={28} />
                ) : (
                  <span className="w-7 text-center text-lg">{m.icon}</span>
                )}
                <span>
                  <b>{m.kind === "opponent" ? `New rival: ${m.title}` : m.title}</b>
                  <span className="text-slate-400"> — {m.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {profile.stats.streak > 1 && <p className="text-sm text-amber-300">🔥 {profile.stats.streak}-win streak!</p>}

      <div className="grid gap-2">
        {newRival ? (
          <Button variant="primary" onClick={() => navigate(`/play?opponent=${newRival.opponentId}`)}>
            ⚔️ Challenge {newRival.title}
          </Button>
        ) : (
          <Button variant="primary" onClick={onRematch}>
            🔁 Rematch
          </Button>
        )}
        {newRival && <Button onClick={onRematch}>🔁 Rematch {opponent.name}</Button>}
        <Button onClick={() => navigate("/play")}>Choose another duel</Button>
        {canOpenPack(profile) && <Button onClick={() => navigate("/collection")}>🎁 Open packs</Button>}
        <Button variant="ghost" onClick={() => navigate("/")}>
          Main menu
        </Button>
      </div>
    </div>
  );
}
