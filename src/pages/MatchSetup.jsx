import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import OpponentCard from "../components/OpponentCard";
import Portrait from "../components/Portrait";
import { Button, buttonClass, Screen } from "../components/ui";
import { deckSummary, validateDeck } from "../scripts/deckRules";
import { FIRST_WIN_XP } from "../scripts/journey";
import { getOpponent, opponentsUpTo } from "../scripts/opponents";
import { nextChallenge, unlockedOpponents } from "../scripts/progression";
import { KIND_LABELS } from "../scripts/encounters";
import Icon from "../components/Icon";
import { ElementIcon } from "../components/ui";
import { ModifierChips } from "../components/GameUI";
import { useProfile } from "../state/ProfileContext";
import { DeckCover } from "../cosmetics/DeckLook";

const PILL = "inline-flex items-center rounded-full border-2 border-outline px-2.5 py-px font-display text-xs uppercase tracking-wide text-white";
const REWARD = "inline-flex items-center gap-1 rounded-full border-[3px] border-outline bg-slate-950 px-2.5 py-1 font-extrabold text-white";

export function DeckElements({ cards }) {
  const { elements } = deckSummary(cards);
  return (
    <span className="flex flex-wrap gap-3 text-sm font-extrabold text-slate-100">
      {Object.entries(elements)
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([el, n]) => (
          <span key={el} className="tabular">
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
          <span className="ec-hex mx-auto flex h-16 w-[4.5rem] items-stretch bg-outline p-[3px]">
            <span className="ec-hex flex flex-1 items-center justify-center bg-[#1f86ff] text-white shadow-[inset_0_-4px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.35)]">
              <Icon name="book" size="1.75rem" className="drop-shadow-[0_2px_0_#0b1b45]" />
            </span>
          </span>
          <p className="mt-3 text-slate-200">You haven't met any rivals yet. Begin the story to meet your first one — every rival you meet can be challenged here.</p>
          <Link to="/story" className={buttonClass("primary", "md", "mt-4")}>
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
            <div className="relative flex items-center gap-4 sm:gap-5">
              <Portrait
                portrait={opponent.portrait}
                size={140}
                title={opponent.name}
                className="h-24 w-24 sm:h-[140px] sm:w-[140px]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="ec-title text-2xl sm:text-3xl">{opponent.name}</h2>
                  {opponent.boss && <span className={`${PILL} bg-rose-500 shadow-[inset_0_-2px_0_#b01e2c]`}>Boss</span>}
                  <span className={`${PILL} bg-violet-500 shadow-[inset_0_-2px_0_#5f22b8]`}>{opponent.generated ? KIND_LABELS[opponent.kind] : { human: "Human", monster: "Monster", beast: "Beast" }[opponent.kind] ?? "Rival"}</span>
                </div>
                <p className="font-black text-amber-400">{opponent.title}</p>
                {opponent.generated && (
                  <p className="text-xs font-extrabold text-slate-300">
                    <Icon name="map" /> {opponent.regionName} · Level {opponent.unlockLevel}
                  </p>
                )}
                <p className="mt-1 text-sm text-slate-300">
                  {opponent.generated ? "Kind" : "Personality"}: <span className="font-extrabold text-white">{opponent.personality}</span>
                  <br className="sm:hidden" />
                  <span className="hidden sm:inline">{" · "}</span>Element:{" "}
                  <span className="font-extrabold text-white">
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
              <p className="mt-3 text-sm text-slate-100 sm:text-base">{opponent.bio}</p>
              <p className="mt-2 text-sm text-slate-300">
                <b className="font-black text-amber-400">Play style:</b> {opponent.playStyle}
              </p>
              {opponent.modifiers?.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs font-extrabold text-rose-400">Hardened by the road — tap a modifier for details:</p>
                  <ModifierChips modifiers={opponent.modifiers} className="mt-1" />
                </div>
              )}
              <blockquote className="mt-3 rounded-[1rem] border-[3px] border-outline bg-white px-3 py-2 text-sm font-extrabold text-outline shadow-[inset_0_-3px_0_#c9d8f2,0_3px_0_#0b1b45] sm:text-base">
                “{opponent.lines.intro[0]}”
              </blockquote>
            </div>
            <div className="relative mt-4 flex flex-wrap gap-2 text-xs sm:text-sm">
              <span className={REWARD}>
                Win: <Icon name="shard" className="text-cyan-300" />
                {opponent.reward.win} · <span className="text-amber-400">{opponent.reward.xpWin} XP</span>
              </span>
              <span className={REWARD}>
                Loss: <Icon name="shard" className="text-cyan-300" />
                {opponent.reward.loss} · <span className="text-amber-400">{opponent.reward.xpLoss} XP</span>
              </span>
              {!record?.wins && (
                <span className={`${REWARD} !bg-amber-400 shadow-[inset_0_-3px_0_#d48a00] [text-shadow:0_1px_0_#0b1b45,0_-1px_0_#0b1b45,1px_0_0_#0b1b45,-1px_0_0_#0b1b45]`}>
                  <Icon name="star" /> First win bonus: +{FIRST_WIN_XP} XP
                </span>
              )}
              {record?.played > 0 && (
                <span className={REWARD}>
                  Your record: {record.wins}W · {record.losses}L
                </span>
              )}
              {opponent.maxHP && (
                <span className={`${REWARD} !bg-rose-500 shadow-[inset_0_-3px_0_#b01e2c]`}>
                  <Icon name="heart" /> {opponent.maxHP} HP
                </span>
              )}
            </div>
          </section>

          {/* Deck choice */}
          <section>
            <h2 className="ec-title mb-2 text-lg sm:mb-3 sm:text-xl">Your deck</h2>
            <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
              {decks.map((deck) => {
                const selected = deck.id === deckId;
                const playable = deck.validation.valid;
                return (
                  <div
                    key={deck.id}
                    className={`rounded-[1.1rem] border-[3px] border-outline transition-[background-color,transform] active:translate-y-0.5 ${
                      selected
                        ? "bg-[#1f86ff] shadow-[inset_0_-5px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.3),0_0_0_3px_#fac602,0_4px_0_3px_#0b1b45]"
                        : "bg-slate-900 shadow-[inset_0_-4px_0_rgba(0,0,0,.18),inset_0_3px_0_rgba(255,255,255,.08),0_4px_0_rgba(11,27,69,.55)] hover:bg-slate-800"
                    } ${playable ? "" : "opacity-80"}`}
                  >
                    <button
                      type="button"
                      disabled={!playable}
                      onClick={() => setDeckId(deck.id)}
                      aria-pressed={selected}
                      className="flex w-full items-center gap-3 p-3 text-left disabled:cursor-not-allowed sm:p-4"
                    >
                      <DeckCover deck={deck} width={44} />
                      <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="ec-title text-lg">{deck.name}</span>
                        <span className="flex items-center gap-1.5">
                          {selected && (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-outline bg-amber-400 text-white shadow-[inset_0_-2px_0_#d48a00]">
                              <Icon name="check" strokeWidth={3.5} className="drop-shadow-[0_1px_0_#0b1b45]" />
                            </span>
                          )}
                          <span className={`text-xs font-extrabold ${selected ? "text-white" : "text-slate-300"}`}>{deck.cards.length} cards</span>
                        </span>
                      </div>
                      <div className="mt-2">
                        <DeckElements cards={deck.cards} />
                      </div>
                      </div>
                    </button>
                    {!playable && (
                      <p className="-mt-1 px-3 pb-3 text-xs font-extrabold text-rose-400 sm:-mt-2 sm:px-4 sm:pb-4">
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
          <div className="sticky bottom-0 z-10 -mx-3 border-t-[3px] border-outline bg-slate-900 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:-mx-4 sm:px-4 md:static md:mx-0 md:flex md:justify-end md:border-0 md:bg-transparent md:p-0">
            <Button variant="primary" size="lg" className="w-full md:w-auto" disabled={!deckId} onClick={start}>
              <Icon name="swords" /> Start duel
            </Button>
          </div>
        </div>
      </div>
    </Screen>
  );
}
