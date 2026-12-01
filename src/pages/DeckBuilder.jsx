import React, { useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import Card from "../components/Card";
import CardFilters, { EMPTY_FILTERS } from "../components/CardFilters";
import { Button, Chip, LockedNotice, Screen } from "../components/ui";
import { isUnlocked } from "../scripts/journey";
import { CARDS, RARITY_COLORS, copyLimit, getCard, queryCards } from "../scripts/cardPool";
import {
  DECK_SIZE,
  MIN_ATTACKS,
  autoFillDeck,
  canAddCard,
  countCopies,
  deckSummary,
  validateDeck,
} from "../scripts/deckRules";
import { ELEMENT_ICONS } from "../scripts/rules";
import { useProfile } from "../state/ProfileContext";
import "../Card.css";

const TYPE_ICONS = { Attack: "⚔️", Defend: "🛡️", Heal: "❤️" };

export default function DeckBuilder() {
  const { deckId } = useParams();
  const { profile, level } = useProfile();
  const deck = profile.decks.find((d) => d.id === deckId);
  if (!isUnlocked("deckBuilder", level)) {
    return (
      <Screen title="Deck Builder" back="/decks" backLabel="Decks">
        <LockedNotice feature="deckBuilder" />
      </Screen>
    );
  }
  if (!deck) return <Navigate to="/decks" replace />;
  return <DeckEditor deck={deck} />;
}

function DeckEditor({ deck }) {
  const { profile, saveDeck, setActiveDeck } = useProfile();
  const navigate = useNavigate();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [ownedOnly, setOwnedOnly] = useState(true);

  const collection = profile.collection;
  const counts = countCopies(deck.cards);
  const summary = deckSummary(deck.cards);
  const { valid, errors } = validateDeck(deck.cards, collection);

  const shown = useMemo(
    () => queryCards(CARDS, filters).filter((card) => !ownedOnly || (collection[card.id] || 0) > 0),
    [filters, ownedOnly, collection]
  );

  const update = (changes) => saveDeck({ ...deck, ...changes });
  const add = (card) => canAddCard(deck.cards, card, collection).ok && update({ cards: [...deck.cards, card.id] });
  const remove = (id) => {
    const index = deck.cards.lastIndexOf(id);
    if (index >= 0) update({ cards: deck.cards.filter((_, i) => i !== index) });
  };

  // Deck list rows, grouped by card and sorted by cost.
  const rows = Object.entries(counts)
    .map(([id, n]) => ({ card: getCard(id), n }))
    .filter((row) => row.card)
    .sort((a, b) => a.card.cost - b.card.cost || a.card.name.localeCompare(b.card.name));

  return (
    <Screen title="Deck Builder" back="/decks" backLabel="Decks" wide>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        {/* Deck panel (first on mobile, right column on desktop) */}
        <aside className="space-y-4 lg:order-last">
          <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-900/60 p-4 lg:sticky lg:top-20">
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-slate-400">Deck name</span>
              <input
                value={deck.name}
                maxLength={40}
                onChange={(e) => update({ name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 focus:border-amber-400 focus:outline-none"
              />
            </label>

            <div>
              <div className="mb-1 flex justify-between text-sm">
                <span>
                  {deck.cards.length}/{DECK_SIZE} cards
                </span>
                <span className="text-slate-400">🌟 avg {summary.avgCost.toFixed(1)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-700">
                <div
                  className={`h-full transition-all ${valid ? "bg-emerald-500" : "bg-amber-500"}`}
                  style={{ width: `${Math.min(100, (deck.cards.length / DECK_SIZE) * 100)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-300">
              {Object.entries(summary.types).map(([type, n]) => (
                <span key={type} className={type === "Attack" && n < MIN_ATTACKS ? "text-rose-300" : ""}>
                  {TYPE_ICONS[type]} {n}
                </span>
              ))}
              <span className="text-slate-600">|</span>
              {Object.entries(summary.elements)
                .filter(([, n]) => n > 0)
                .map(([el, n]) => (
                  <span key={el}>
                    {ELEMENT_ICONS[el]} {n}
                  </span>
                ))}
            </div>

            {valid ? (
              <p className="rounded-lg bg-emerald-900/40 px-3 py-2 text-sm text-emerald-200">✅ Ready to play</p>
            ) : (
              <ul className="space-y-1 rounded-lg bg-rose-950/40 px-3 py-2 text-sm text-rose-200">
                {errors.slice(0, 4).map((error) => (
                  <li key={error}>• {error}</li>
                ))}
              </ul>
            )}

            <ol className="max-h-72 space-y-1 overflow-y-auto pr-1 text-sm" aria-label="Cards in deck">
              {rows.length === 0 && <li className="text-slate-500">Click cards to add them.</li>}
              {rows.map(({ card, n }) => (
                <li key={card.id} className="flex items-center gap-2 rounded-md bg-slate-800/70 px-2 py-1">
                  <span className="w-5 text-center text-amber-300">{card.cost}</span>
                  <span className="w-5 text-center">{ELEMENT_ICONS[card.element]}</span>
                  <span className="min-w-0 flex-1 truncate" style={{ color: RARITY_COLORS[card.rarity] }}>
                    {card.name}
                  </span>
                  <span className="text-slate-400">×{n}</span>
                  <button
                    type="button"
                    onClick={() => remove(card.id)}
                    aria-label={`Remove ${card.name}`}
                    className="rounded px-1.5 text-slate-300 hover:bg-slate-700"
                  >
                    −
                  </button>
                </li>
              ))}
            </ol>

            <div className="grid grid-cols-2 gap-2">
              <Button
                size="sm"
                disabled={deck.cards.length >= DECK_SIZE}
                onClick={() => update({ cards: autoFillDeck(deck.cards, collection) })}
                title="Fill the empty slots with cards you own"
              >
                ✨ Auto-fill
              </Button>
              <Button size="sm" variant="ghost" disabled={deck.cards.length === 0} onClick={() => update({ cards: [] })}>
                Clear
              </Button>
              <Button
                size="sm"
                variant="primary"
                className="col-span-2"
                disabled={!valid}
                onClick={() => {
                  setActiveDeck(deck.id);
                  navigate("/play");
                }}
              >
                ⚔️ Play with this deck
              </Button>
            </div>
            <p className="text-xs text-slate-500">Changes are saved automatically.</p>
          </div>
        </aside>

        {/* Card picker */}
        <section className="space-y-4">
          <CardFilters filters={filters} onChange={setFilters}>
            <Chip active={ownedOnly} onClick={() => setOwnedOnly(!ownedOnly)}>
              Owned only
            </Chip>
          </CardFilters>
          <p className="text-sm text-slate-400">
            {deck.cards.length >= DECK_SIZE ? (
              <span className="text-amber-300">Deck is full — remove a card (−) to add another.</span>
            ) : (
              <>{shown.length} cards · click a card to add it.</>
            )}{" "}
            Badge shows copies in deck / copies you can use.
          </p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] justify-items-center gap-4">
            {shown.map((card) => {
              const owned = collection[card.id] || 0;
              const usable = Math.min(owned, copyLimit(card));
              const check = canAddCard(deck.cards, card, collection);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => add(card)}
                  disabled={!check.ok}
                  title={check.ok ? `Add ${card.name}` : check.reason}
                  aria-label={`Add ${card.name}`}
                  className={`rounded-2xl transition-transform ${
                    check.ok ? "hover:-translate-y-1" : "cursor-not-allowed opacity-50"
                  }`}
                >
                  <Card {...card} size="sm" locked={owned === 0} count={`${counts[card.id] || 0}/${usable}`} />
                </button>
              );
            })}
          </div>
          {shown.length === 0 && (
            <p className="py-8 text-center text-slate-400">
              No cards match.{ownedOnly && " Try turning off “Owned only”."}
            </p>
          )}
        </section>
      </div>
    </Screen>
  );
}
