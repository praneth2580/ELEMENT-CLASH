import React, { useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import Card from "../components/Card";
import { ArtAsPicture } from "../cards/rendering/CardArtwork";
import VirtualGrid, { CardSlot } from "../components/VirtualGrid";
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
import Icon from "../components/Icon";
import { ElementIcon } from "../components/ui";
import { useProfile } from "../state/ProfileContext";
import "../Card.css";

const TYPE_ICONS = { Attack: "sword", Defend: "shield", Heal: "heart" };
const cardKey = (card) => card.id;
const columnWidth = (viewport) => (viewport >= 640 ? 150 : 140);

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
  // Phones: the deck panel is a compact sticky bar that expands on demand.
  const [expanded, setExpanded] = useState(false);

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
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[1fr_20rem] lg:gap-6">
        {/* Deck panel: a sticky bar under the header on phones, right column on desktop */}
        <aside className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-[5] -mx-3 -mt-4 sm:-mx-4 sm:-mt-6 lg:static lg:order-last lg:mx-0 lg:mt-0">
          <div className="max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] space-y-3 overflow-y-auto overscroll-contain border-b border-slate-800 bg-slate-950 px-3 py-3 sm:px-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:rounded-lg lg:border lg:border-amber-500/20 lg:bg-[#10131a] lg:p-4">
            {/* Always visible: count, progress, status */}
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="block w-full text-left lg:cursor-default"
            >
              <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold">
                  {deck.cards.length}/{DECK_SIZE} cards
                </span>
                <span className="flex items-center gap-2 text-slate-400">
                  <span className={valid ? "text-emerald-300" : "text-amber-300"}>{valid ? "Valid" : "Incomplete"}</span>
                  <span>
                    <Icon name="aura" /> avg {summary.avgCost.toFixed(1)}
                  </span>
                  <span aria-hidden="true" className={`transition-transform lg:hidden ${expanded ? "rotate-180" : ""}`}>
                    ▾
                  </span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-sm border border-slate-700 bg-slate-950">
                <div
                  className={`h-full transition-all ${valid ? "bg-emerald-500" : "bg-amber-500"}`}
                  style={{ width: `${Math.min(100, (deck.cards.length / DECK_SIZE) * 100)}%` }}
                />
              </div>
            </button>

            {/* Actions stay visible on phones even when the panel is collapsed */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                size="sm"
                disabled={deck.cards.length >= DECK_SIZE}
                onClick={() => update({ cards: autoFillDeck(deck.cards, collection) })}
                title="Fill the empty slots with cards you own"
              >
                <Icon name="sparkle" /> Auto-fill
              </Button>
              <Button size="sm" variant="ghost" disabled={deck.cards.length === 0} onClick={() => update({ cards: [] })}>
                Clear
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={!valid}
                onClick={() => {
                  setActiveDeck(deck.id);
                  navigate("/play");
                }}
              >
                <Icon name="swords" /> Play
              </Button>
            </div>

            <div className={`space-y-3 ${expanded ? "block" : "hidden"} lg:block`}>
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-slate-400">Deck name</span>
              <input
                value={deck.name}
                maxLength={40}
                onChange={(e) => update({ name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 focus:border-amber-400 focus:outline-none sm:py-1.5"
              />
            </label>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-slate-300">
              {Object.entries(summary.types).map(([type, n]) => (
                <span key={type} className={type === "Attack" && n < MIN_ATTACKS ? "text-rose-300" : ""}>
                  <Icon name={TYPE_ICONS[type]} /> {n}
                </span>
              ))}
              <span className="text-slate-600">|</span>
              {Object.entries(summary.elements)
                .filter(([, n]) => n > 0)
                .map(([el, n]) => (
                  <span key={el}>
                    <ElementIcon element={el} titled /> {n}
                  </span>
                ))}
            </div>

            {valid ? (
              <p className="rounded border border-emerald-700/60 bg-emerald-950/50 px-3 py-2 text-sm text-emerald-200"><Icon name="check" /> Ready to play</p>
            ) : (
              <ul className="space-y-1 rounded-lg bg-rose-950/40 px-3 py-2 text-sm text-rose-200">
                {errors.slice(0, 4).map((error) => (
                  <li key={error}>• {error}</li>
                ))}
              </ul>
            )}

            <ol className="space-y-1 pr-1 text-sm lg:max-h-72 lg:overflow-y-auto" aria-label="Cards in deck">
              {rows.length === 0 && <li className="text-slate-500">Tap cards to add them.</li>}
              {rows.map(({ card, n }) => (
                <li key={card.id} className="flex items-center gap-2 rounded-md bg-slate-800/70 px-2 py-1.5 lg:py-1">
                  <span className="w-5 text-center text-amber-300">{card.cost}</span>
                  <span className="w-5 text-center">
                    <ElementIcon element={card.element} titled />
                  </span>
                  <span className="min-w-0 flex-1 truncate" style={{ color: RARITY_COLORS[card.rarity] }}>
                    {card.name}
                  </span>
                  <span className="text-slate-400">×{n}</span>
                  <button
                    type="button"
                    onClick={() => remove(card.id)}
                    aria-label={`Remove ${card.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-lg text-slate-300 hover:bg-slate-700 active:bg-slate-700 lg:h-6 lg:w-6 lg:text-base"
                  >
                    −
                  </button>
                </li>
              ))}
            </ol>

            <p className="text-xs text-slate-500">Changes are saved automatically.</p>
            </div>
          </div>
        </aside>

        {/* Card picker */}
        <section className="min-w-0 space-y-3 sm:space-y-4">
          <CardFilters filters={filters} onChange={setFilters}>
            <Chip active={ownedOnly} onClick={() => setOwnedOnly(!ownedOnly)}>
              Owned only
            </Chip>
          </CardFilters>
          <p className="text-xs text-slate-400 sm:text-sm">
            {deck.cards.length >= DECK_SIZE ? (
              <span className="text-amber-300">Deck is full — remove a card (−) to add another.</span>
            ) : (
              <>{shown.length} cards · tap a card to add it.</>
            )}{" "}
            Badge shows copies in deck / copies you can use.
          </p>
          {/* Re-created when the deck changes, which redraws the visible cards' counts;
              scrolling alone doesn't re-create it, so held cards aren't redrawn. */}
          <ArtAsPicture>
            <VirtualGrid
              items={shown}
              itemKey={cardKey}
              minColumnWidth={columnWidth}
              columnGap={12}
              rowGap={16}
              renderItem={(card, ready) => {
                const owned = collection[card.id] || 0;
                const usable = Math.min(owned, copyLimit(card));
                const check = canAddCard(deck.cards, card, collection);
                return (
                  <button
                    type="button"
                    onClick={() => add(card)}
                    disabled={!check.ok}
                    title={check.ok ? `Add ${card.name}` : check.reason}
                    aria-label={`Add ${card.name}`}
                    className={`rounded-2xl transition-transform ${
                      check.ok ? "hover:-translate-y-1 active:scale-95" : "cursor-not-allowed opacity-50"
                    }`}
                  >
                    {ready ? <Card {...card} size="sm" locked={owned === 0} count={`${counts[card.id] || 0}/${usable}`} /> : <CardSlot />}
                  </button>
                );
              }}
            />
          </ArtAsPicture>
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
