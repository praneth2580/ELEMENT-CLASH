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
import { RARITY_FINISHES } from "../cards/themes/themes";
import { useProfile } from "../state/ProfileContext";
import "../Card.css";

const TYPE_ICONS = { Attack: "sword", Defend: "shield", Heal: "heart" };
const ELEMENT_HEX = { Fire: "var(--ec-fire)", Water: "var(--ec-water)", Earth: "var(--ec-earth)", Air: "var(--ec-air)", Neutral: "var(--ec-neutral)" };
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
          <div className="max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] space-y-3 overflow-y-auto overscroll-contain border-b border-white/[.06] bg-slate-950/95 px-3 py-3 backdrop-blur-md sm:px-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:space-y-4 lg:rounded-2xl lg:border lg:bg-slate-900 lg:p-4 lg:backdrop-blur-none">
            {/* Always visible: count, progress, status */}
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="block w-full text-left lg:cursor-default"
            >
              <div className="mb-2 flex items-center justify-between gap-2 text-sm">
                <span className="tabular font-display font-semibold text-slate-100">
                  {deck.cards.length}/{DECK_SIZE} cards
                </span>
                <span className="flex items-center gap-3 text-xs text-slate-400">
                  <span className={valid ? "font-medium text-emerald-400" : ""}>{valid ? "Valid" : "Incomplete"}</span>
                  <span className="tabular inline-flex items-center gap-1">
                    <Icon name="aura" className="text-slate-500" /> avg {summary.avgCost.toFixed(1)}
                  </span>
                  <Icon name="chevronDown" className={`transition-transform duration-200 lg:hidden ${expanded ? "rotate-180" : ""}`} />
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${valid ? "bg-emerald-500" : "bg-slate-300"}`}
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

            <div className={`space-y-4 ${expanded ? "block" : "hidden"} lg:block`}>
            <label className="block">
              <span className="ec-label">Deck name</span>
              <input
                value={deck.name}
                maxLength={40}
                onChange={(e) => update({ name: e.target.value })}
                className="ec-input mt-1 text-sm"
              />
            </label>

            {/* Deck stats: card types as quiet tiles, elements as one segmented bar */}
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(summary.types)
                  .filter(([type, n]) => n > 0 || type === "Attack")
                  .map(([type, n]) => {
                  const short = type === "Attack" && n < MIN_ATTACKS;
                  return (
                    <div key={type} className="rounded-xl bg-slate-800/60 px-3 py-2">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Icon name={TYPE_ICONS[type]} className="text-slate-500" /> {type}
                      </div>
                      <div className={`tabular mt-0.5 font-display text-lg font-semibold ${short ? "text-rose-400" : "text-slate-100"}`}>{n}</div>
                    </div>
                  );
                })}
              </div>
              {deck.cards.length > 0 && (
                <div>
                  <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-slate-800">
                    {Object.entries(summary.elements)
                      .filter(([, n]) => n > 0)
                      .map(([el, n]) => (
                        <span key={el} className="h-full" style={{ width: `${(n / deck.cards.length) * 100}%`, background: ELEMENT_HEX[el] }} />
                      ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-300">
                    {Object.entries(summary.elements)
                      .filter(([, n]) => n > 0)
                      .map(([el, n]) => (
                        <span key={el} className="tabular inline-flex items-center gap-1">
                          <ElementIcon element={el} titled /> {n}
                        </span>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {valid ? (
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-400"><Icon name="check" /> Ready to play</p>
            ) : (
              <ul className="space-y-1 text-sm text-rose-300">
                {errors.slice(0, 4).map((error) => (
                  <li key={error} className="flex gap-2">
                    <span className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-rose-400" aria-hidden="true" />
                    {error}
                  </li>
                ))}
              </ul>
            )}

            <ol className="border-t border-white/[.06] pr-1 text-sm lg:max-h-72 lg:overflow-y-auto" aria-label="Cards in deck">
              {rows.length === 0 && <li className="py-3 text-slate-500">Tap cards to add them.</li>}
              {rows.map(({ card, n }) => (
                <li key={card.id} className="flex items-center gap-2.5 border-b border-white/[.06] py-1.5 last:border-b-0">
                  <span className="tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 font-display text-xs font-bold text-slate-950">
                    {card.cost}
                  </span>
                  <span className="flex w-4 shrink-0 justify-center">
                    <ElementIcon element={card.element} titled />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-slate-100">{card.name}</span>
                  <i
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: RARITY_FINISHES[card.rarity]?.gem ?? RARITY_COLORS[card.rarity] }}
                    title={card.rarity}
                    aria-hidden="true"
                  />
                  <span className="tabular w-6 text-right text-xs text-slate-400">×{n}</span>
                  <button
                    type="button"
                    onClick={() => remove(card.id)}
                    aria-label={`Remove ${card.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 active:bg-slate-800 lg:h-7 lg:w-7"
                  >
                    <Icon name="minus" />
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
          <p className="border-t border-white/[.06] pt-3 text-xs text-slate-400">
            {deck.cards.length >= DECK_SIZE ? (
              <span className="text-slate-200">Deck is full — remove a card (−) to add another.</span>
            ) : (
              <>
                <span className="tabular font-display font-semibold text-slate-100">{shown.length}</span> cards · tap a card to add it.
              </>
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
                    className={`rounded-2xl transition-transform duration-200 ${
                      check.ok ? "hover:-translate-y-1 active:scale-[0.97]" : "cursor-not-allowed opacity-40"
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
