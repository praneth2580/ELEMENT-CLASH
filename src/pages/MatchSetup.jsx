import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import OpponentCard from "../components/OpponentCard";
import Portrait from "../components/Portrait";
import { Button, Screen } from "../components/ui";
import { deckSummary, validateDeck } from "../scripts/deckRules";
import { FIRST_WIN_XP } from "../scripts/journey";
import { getOpponent, opponentsUpTo } from "../scripts/opponents";
import { nextChallenge, unlockedOpponents } from "../scripts/progression";
import { KIND_LABELS } from "../scripts/encounters";
import Icon from "../components/Icon";
import { ElementIcon } from "../components/ui";
import { ModifierChips } from "../components/GameUI";
import { useProfile } from "../state/ProfileContext";

export function DeckElements({ cards }) {
  const { elements } = deckSummary(cards);
  return (
    <span className="flex flex-wrap gap-3 text-sm text-slate-300">
      {Object.entries(elements)
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([el, n]) => (
          <span key={el}>
            <ElementIcon element={el} titled /> {n}
          </span>
        ))}
    </span>
  );
}

export default function MatchSetup() {
  const { profile, level, setActiveDeck, updateSettings } = useProfile();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  // Story rivals are met in the story; road foes unlock with level.
  const unlocked = unlockedOpponents(profile);
  const openIds = new Set(unlocked.map((o) => o.id));
  // The road is endless: list what's unlocked (newest first) after a peek at the next road foes.
  const upcoming = opponentsUpTo(level + 3).filter((o) => o.generated && !openIds.has(o.id)).slice(0, 2);
  const roster = [...upcoming, ...[...unlocked].reverse()];
  const requested = unlocked.find((o) => o.id === params.get("opponent"));
  const remembered = unlocked.find((o) => o.id === profile.settings.lastOpponentId);
  const [opponentId, setOpponentId] = useState((requested ?? remembered ?? nextChallenge(profile))?.id ?? null);
  const opponent = opponentId ? getOpponent(opponentId) : null;
  const record = opponent ? profile.stats.byOpponent[opponent.id] : null;

  const decks = profile.decks.map((deck) => ({ ...deck, validation: validateDeck(deck.cards, profile.collection) }));
  const initialDeck =
    decks.find((d) => d.id === profile.activeDeckId && d.validation.valid) ?? decks.find((d) => d.validation.valid);
  const [deckId, setDeckId] = useState(initialDeck?.id ?? null);

  // On phones the opponents are a horizontal strip: bring the selected one into view.
  const selectedRef = useRef(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [opponentId]);

  if (!opponent) {
    return (
      <Screen title="Choose your duel">
        <div className="ec-panel mx-auto max-w-lg p-6 text-center">
          <Icon name="book" size="2rem" className="text-amber-300" />
          <p className="mt-2 text-slate-300">You haven't met any rivals yet. Begin the story to meet your first one — every rival you meet can be challenged here.</p>
          <Link to="/story" className="mt-4 inline-flex items-center gap-2 rounded-md border border-amber-400/70 px-4 py-2 font-semibold text-amber-200">
            <Icon name="book" /> Begin the story
          </Link>
        </div>
      </Screen>
    );
  }

  function start() {
    setActiveDeck(deckId);
    updateSettings({ lastOpponentId: opponent.id });
    navigate("/battle", { state: { deckId, opponentId: opponent.id } });
  }

  return (
    <Screen title="Choose your duel" wide>
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-[22rem_1fr]">
        {/* Opponent list: a swipeable strip on phones, a column on desktop */}
        <section
          aria-label="Opponents"
          className="no-scrollbar -mx-3 flex snap-x snap-mandatory gap-2 overflow-x-auto px-3 pb-1 sm:-mx-4 sm:px-4 lg:mx-0 lg:block lg:max-h-[calc(100vh-7rem)] lg:space-y-2 lg:overflow-y-auto lg:px-0 lg:pb-0 lg:pr-1"
        >
          {roster.map((o) => (
            <div
              key={o.id}
              ref={o.id === opponent.id ? selectedRef : undefined}
              className="w-60 shrink-0 snap-center lg:w-auto"
            >
              <OpponentCard
                opponent={o}
                locked={!openIds.has(o.id)}
                defeated={profile.stats.byOpponent[o.id]?.wins > 0}
                selected={o.id === opponent.id}
                onClick={() => setOpponentId(o.id)}
                compact
              />
            </div>
          ))}
        </section>

        <div className="space-y-5 sm:space-y-6">
          {/* Opponent details */}
          <section className="ec-panel ec-panel-gold relative overflow-hidden p-4 sm:p-5">
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{ background: `radial-gradient(circle at 15% 30%, ${opponent.portrait.bg[1]}, transparent 60%)` }}
            />
            <div className="relative flex items-center gap-4 sm:gap-5">
              <Portrait
                portrait={opponent.portrait}
                size={140}
                title={opponent.name}
                className="h-24 w-24 drop-shadow-2xl sm:h-[140px] sm:w-[140px]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl font-bold text-amber-50 sm:text-2xl">{opponent.name}</h2>
                  {opponent.boss && <span className="ec-tag !border-rose-600 !text-rose-200">Boss</span>}
                  <span className="ec-tag">{opponent.generated ? KIND_LABELS[opponent.kind] : { human: "Human", monster: "Monster", beast: "Beast" }[opponent.kind] ?? "Rival"}</span>
                </div>
                <p className="text-amber-200">{opponent.title}</p>
                {opponent.generated && (
                  <p className="text-xs text-slate-500">
                    <Icon name="map" /> {opponent.regionName} · Level {opponent.unlockLevel}
                  </p>
                )}
                <p className="mt-1 text-sm text-slate-400">
                  {opponent.generated ? "Kind" : "Personality"}: <span className="text-slate-200">{opponent.personality}</span>
                  <br className="sm:hidden" />
                  <span className="hidden sm:inline">{" · "}</span>Element:{" "}
                  <span className="text-slate-200">
                    {opponent.counterPicks
                      ? "Whatever beats yours"
                      : opponent.elements.map((e) => (
                          <span key={e} className="mr-2 inline-flex items-center gap-1">
                            <ElementIcon element={e} /> {e}
                          </span>
                        ))}
                  </span>
                </p>
              </div>
            </div>
            <div className="relative">
              <p className="mt-3 text-sm text-slate-300 sm:text-base">{opponent.bio}</p>
              <p className="mt-2 text-sm text-slate-400">
                <b className="text-slate-200">Play style:</b> {opponent.playStyle}
              </p>
              {opponent.modifiers?.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-rose-300">Hardened by the road — tap a modifier for details:</p>
                  <ModifierChips modifiers={opponent.modifiers} className="mt-1" />
                </div>
              )}
              <blockquote className="mt-3 rounded border-l-2 border-amber-400 bg-black/40 px-3 py-2 font-serif text-sm italic text-slate-200 sm:text-base">
                “{opponent.lines.intro[0]}”
              </blockquote>
            </div>
            <div className="relative mt-4 flex flex-wrap gap-2 text-xs sm:text-sm">
              <span className="ec-tag">
                Win: <Icon name="shard" className="text-cyan-300" />
                {opponent.reward.win} · {opponent.reward.xpWin} XP
              </span>
              <span className="ec-tag">
                Loss: <Icon name="shard" className="text-cyan-300" />
                {opponent.reward.loss} · {opponent.reward.xpLoss} XP
              </span>
              {!record?.wins && (
                <span className="ec-tag !border-amber-500/60 !text-amber-200">
                  <Icon name="star" /> First win bonus: +{FIRST_WIN_XP} XP
                </span>
              )}
              {record?.played > 0 && (
                <span className="ec-tag">
                  Your record: {record.wins}W · {record.losses}L
                </span>
              )}
              {opponent.maxHP && (
                <span className="ec-tag !border-rose-700 !text-rose-200">
                  <Icon name="heart" /> {opponent.maxHP} HP
                </span>
              )}
            </div>
          </section>

          {/* Deck choice */}
          <section>
            <h2 className="ec-title mb-2 text-sm text-amber-200 sm:mb-3">Your deck</h2>
            <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
              {decks.map((deck) => {
                const selected = deck.id === deckId;
                const playable = deck.validation.valid;
                return (
                  <div
                    key={deck.id}
                    className={`rounded-lg border transition-colors ${
                      selected ? "border-amber-400/80 bg-amber-400/10 shadow-[0_0_18px_-8px_rgba(212,171,74,.8)]" : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                    } ${playable ? "" : "opacity-70"}`}
                  >
                    <button
                      type="button"
                      disabled={!playable}
                      onClick={() => setDeckId(deck.id)}
                      aria-pressed={selected}
                      className="w-full p-3 text-left disabled:cursor-not-allowed sm:p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-slate-100">{deck.name}</span>
                        <span className="text-xs text-slate-400">{deck.cards.length} cards</span>
                      </div>
                      <div className="mt-2">
                        <DeckElements cards={deck.cards} />
                      </div>
                    </button>
                    {!playable && (
                      <p className="-mt-1 px-3 pb-3 text-xs text-rose-300 sm:-mt-2 sm:px-4 sm:pb-4">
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

          {/* Sticks to the bottom on phones so it's always one tap away */}
          <div className="sticky bottom-0 z-10 -mx-3 border-t border-slate-800 bg-slate-950/90 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:-mx-4 sm:px-4 md:static md:mx-0 md:flex md:justify-end md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
            <Button variant="primary" size="lg" className="w-full md:w-auto" disabled={!deckId} onClick={start}>
              <Icon name="swords" /> Start duel
            </Button>
          </div>
        </div>
      </div>
    </Screen>
  );
}
