import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import OpponentCard from "../components/OpponentCard";
import Portrait from "../components/Portrait";
import { Button, Screen } from "../components/ui";
import { deckSummary, validateDeck } from "../scripts/deckRules";
import { FIRST_WIN_XP } from "../scripts/journey";
import { OPPONENTS, getOpponent } from "../scripts/opponents";
import { ELEMENT_ICONS } from "../scripts/rules";
import { useProfile } from "../state/ProfileContext";

export function DeckElements({ cards }) {
  const { elements } = deckSummary(cards);
  return (
    <span className="flex flex-wrap gap-2 text-sm text-slate-300">
      {Object.entries(elements)
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([el, n]) => (
          <span key={el}>
            {ELEMENT_ICONS[el]} {n}
          </span>
        ))}
    </span>
  );
}

export default function MatchSetup() {
  const { profile, level, setActiveDeck, updateSettings } = useProfile();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const isOpen = (o) => o.unlockLevel <= level;
  const requested = OPPONENTS.find((o) => o.id === params.get("opponent") && isOpen(o));
  const remembered = OPPONENTS.find((o) => o.id === profile.settings.lastOpponentId && isOpen(o));
  const [opponentId, setOpponentId] = useState((requested ?? remembered ?? OPPONENTS[0]).id);
  const opponent = getOpponent(opponentId);
  const record = profile.stats.byOpponent[opponent.id];

  const decks = profile.decks.map((deck) => ({ ...deck, validation: validateDeck(deck.cards, profile.collection) }));
  const initialDeck =
    decks.find((d) => d.id === profile.activeDeckId && d.validation.valid) ?? decks.find((d) => d.validation.valid);
  const [deckId, setDeckId] = useState(initialDeck?.id ?? null);

  function start() {
    setActiveDeck(deckId);
    updateSettings({ lastOpponentId: opponent.id });
    navigate("/battle", { state: { deckId, opponentId: opponent.id } });
  }

  return (
    <Screen title="Choose your duel" wide>
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        {/* Opponent list */}
        <section aria-label="Opponents" className="space-y-2">
          {OPPONENTS.map((o) => (
            <OpponentCard
              key={o.id}
              opponent={o}
              locked={!isOpen(o)}
              defeated={profile.stats.byOpponent[o.id]?.wins > 0}
              selected={o.id === opponent.id}
              onClick={() => setOpponentId(o.id)}
              compact
            />
          ))}
        </section>

        <div className="space-y-6">
          {/* Opponent details */}
          <section className="relative overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/70 p-5">
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{ background: `radial-gradient(circle at 15% 30%, ${opponent.portrait.bg[1]}, transparent 60%)` }}
            />
            <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-start">
              <Portrait portrait={opponent.portrait} size={150} title={opponent.name} className="drop-shadow-2xl" />
              <div className="flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <h2 className="text-2xl font-bold">{opponent.name}</h2>
                  {opponent.boss && <span className="rounded bg-rose-700 px-1.5 text-xs font-bold">BOSS</span>}
                </div>
                <p className="text-amber-200">{opponent.title}</p>
                <p className="mt-1 text-sm text-slate-400">
                  Personality: <span className="text-slate-200">{opponent.personality}</span>
                  {" · "}Element:{" "}
                  <span className="text-slate-200">
                    {opponent.counterPicks
                      ? "Whatever beats yours"
                      : opponent.elements.map((e) => `${ELEMENT_ICONS[e]} ${e}`).join(", ")}
                  </span>
                </p>
                <p className="mt-3 text-slate-300">{opponent.bio}</p>
                <p className="mt-2 text-sm text-slate-400">
                  <b className="text-slate-200">Play style:</b> {opponent.playStyle}
                </p>
                <blockquote className="mt-3 rounded-lg border-l-4 border-amber-400 bg-slate-950/60 px-3 py-2 italic text-slate-200">
                  “{opponent.lines.intro[0]}”
                </blockquote>
              </div>
            </div>
            <div className="relative mt-4 flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-slate-800 px-3 py-1">
                Win: 💎{opponent.reward.win} · ⭐{opponent.reward.xpWin} XP
              </span>
              <span className="rounded-full bg-slate-800 px-3 py-1">
                Loss: 💎{opponent.reward.loss} · ⭐{opponent.reward.xpLoss} XP
              </span>
              {!record?.wins && (
                <span className="rounded-full bg-amber-500/20 px-3 py-1 text-amber-200">
                  First win bonus: +⭐{FIRST_WIN_XP} XP
                </span>
              )}
              {record?.played > 0 && (
                <span className="rounded-full bg-slate-800 px-3 py-1 text-slate-300">
                  Your record: {record.wins}W · {record.losses}L
                </span>
              )}
              {opponent.maxHP && <span className="rounded-full bg-rose-900/60 px-3 py-1">❤️ {opponent.maxHP} HP</span>}
            </div>
          </section>

          {/* Deck choice */}
          <section>
            <h2 className="mb-3 text-lg font-semibold">Your deck</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {decks.map((deck) => {
                const selected = deck.id === deckId;
                const playable = deck.validation.valid;
                return (
                  <div
                    key={deck.id}
                    className={`rounded-xl border transition-colors ${
                      selected ? "border-amber-400 bg-amber-400/10" : "border-slate-700 bg-slate-900/60 hover:border-slate-500"
                    } ${playable ? "" : "opacity-70"}`}
                  >
                    <button
                      type="button"
                      disabled={!playable}
                      onClick={() => setDeckId(deck.id)}
                      aria-pressed={selected}
                      className="w-full p-4 text-left disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{deck.name}</span>
                        <span className="text-xs text-slate-400">{deck.cards.length} cards</span>
                      </div>
                      <div className="mt-2">
                        <DeckElements cards={deck.cards} />
                      </div>
                    </button>
                    {!playable && (
                      <p className="-mt-2 px-4 pb-4 text-xs text-rose-300">
                        {deck.validation.errors[0]}{" "}
                        <Link to={`/decks/${deck.id}`} className="underline">
                          Fix it
                        </Link>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex justify-end">
            <Button variant="primary" size="lg" disabled={!deckId} onClick={start}>
              ⚔️ Start duel
            </Button>
          </div>
        </div>
      </div>
    </Screen>
  );
}
