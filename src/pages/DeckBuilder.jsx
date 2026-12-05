import React, { useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import Card from "../components/Card";
import { ArtAsPicture } from "../cards/rendering/CardArtwork";
import VirtualGrid, { CardSlot } from "../components/VirtualGrid";
import CardFilters, { EMPTY_FILTERS } from "../components/CardFilters";
import { Button, Chip, LockedNotice, Screen, buttonClass } from "../components/ui";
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
import { GlossBar } from "../features/card-collection/kit";
import { DeckLookPanel } from "../cosmetics/DeckLook";
import "../Card.css";

const TYPE_ICONS = {
  Attack: "sword",
  Defend: "shield",
  Heal: "heart",
  Unit: "character",
  Spell: "spell",
  Equipment: "equipment",
  Relic: "relic",
  Field: "field",
  Trap: "trap",
};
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
          <div className="max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] space-y-3 overflow-y-auto overscroll-contain border-b-[3px] border-outline bg-slate-900/95 px-3 py-3 shadow-[inset_0_-4px_0_rgba(0,0,0,.18),0_3px_0_rgba(11,27,69,.45)] backdrop-blur-md sm:px-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:space-y-4 lg:rounded-[1.25rem] lg:border-[3px] lg:bg-slate-900 lg:p-4 lg:shadow-[inset_0_3px_0_rgba(255,255,255,.09),inset_0_-4px_0_rgba(0,0,0,.18),0_4px_0_rgba(11,27,69,.55)] lg:backdrop-blur-none">
            {/* Always visible: count, progress, status */}
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-expanded={expanded}
              className="block w-full text-left lg:cursor-default"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="tabular font-display text-lg leading-none text-white">
                  {deck.cards.length}/{DECK_SIZE} cards
                </span>
                <span className="flex items-center gap-1.5 text-xs">
                  <span className={`ec-tag ${valid ? "font-display bg-emerald-500 text-[0.8rem] text-white" : "text-slate-300"}`}>
                    {valid ? "Valid" : "Incomplete"}
                  </span>
                  <span className="ec-tag tabular">
                    <Icon name="aura" className="text-cyan-300" /> avg {summary.avgCost.toFixed(1)}
                  </span>
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-outline bg-slate-950 text-white lg:hidden"
                    aria-hidden="true"
                  >
                    <Icon name="chevronDown" strokeWidth={3} className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
                  </span>
                </span>
              </div>
              <GlossBar
                value={deck.cards.length}
                max={DECK_SIZE}
                fill={valid ? "#53ce17" : "#fac602"}
                lip={valid ? "#2f9a06" : "#d48a00"}
                className="h-5"
              />
            </button>

            {/* Actions stay visible on phones even when the panel is collapsed */}
            <div className="grid grid-cols-3 gap-2 [&>button]:!px-1.5 [&>button]:!text-[0.8rem] lg:[&>button>svg]:hidden">
              <Button
                size="sm"
                disabled={deck.cards.length >= DECK_SIZE}
                onClick={() => update({ cards: autoFillDeck(deck.cards, collection) })}
                title="Fill the empty slots with cards you own"
              >
                <Icon name="sparkle" /> Auto-fill
              </Button>
              <Button size="sm" variant="danger" disabled={deck.cards.length === 0} onClick={() => update({ cards: [] })}>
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

            <DeckLookPanel profile={profile} deck={deck} onChange={update} />

            {/* Deck stats: card types as quiet tiles, elements as one segmented bar */}
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(summary.types)
                  .filter(([type, n]) => n > 0 || type === "Attack")
                  .map(([type, n]) => {
                  const short = type === "Attack" && n < MIN_ATTACKS;
                  return (
                    <div
                      key={type}
                      className={`rounded-[0.9rem] border-[3px] border-outline px-2.5 py-1.5 shadow-[inset_0_-3px_0_rgba(0,0,0,.22)] ${
                        short ? "bg-rose-500/25" : "bg-slate-800"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-1 text-[11px] font-extrabold text-slate-300">
                        <Icon name={TYPE_ICONS[type] ?? "deck"} className="shrink-0 text-amber-400" /> <span className="truncate">{type}</span>
                      </div>
                      <div className={`tabular font-display text-2xl leading-tight ${short ? "text-rose-300" : "text-white"}`}>{n}</div>
                    </div>
                  );
                })}
              </div>
              {deck.cards.length > 0 && (
                <div>
                  <div className="flex h-5 overflow-hidden rounded-full border-[3px] border-outline bg-slate-950">
                    {Object.entries(summary.elements)
                      .filter(([, n]) => n > 0)
                      .map(([el, n]) => (
                        <span
                          key={el}
                          className="h-full border-r-[3px] border-outline last:border-r-0"
                          style={{
                            width: `${(n / deck.cards.length) * 100}%`,
                            background: ELEMENT_HEX[el],
                            boxShadow: "inset 0 -3px 0 rgba(0,0,0,.25), inset 0 2px 0 rgba(255,255,255,.45)",
                          }}
                        />
                      ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                    {Object.entries(summary.elements)
                      .filter(([, n]) => n > 0)
                      .map(([el, n]) => (
                        <span key={el} className="ec-tag tabular">
                          <ElementIcon element={el} titled /> <span className="font-display font-normal text-white">{n}</span>
                        </span>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {valid ? (
              <p className="flex items-center gap-2 font-display text-base text-emerald-400">
                <Icon name="check" strokeWidth={3} /> Ready to play
              </p>
            ) : (
              <ul className="space-y-1 rounded-[0.9rem] border-[3px] border-outline bg-rose-500/20 px-3 py-2 text-sm font-extrabold text-rose-200">
                {errors.slice(0, 4).map((error) => (
                  <li key={error} className="flex gap-2">
                    <span className="mt-[0.4rem] h-2 w-2 shrink-0 rounded-full border border-outline bg-rose-400" aria-hidden="true" />
                    {error}
                  </li>
                ))}
              </ul>
            )}

            <ol className="space-y-1.5 pb-1 pr-1 text-sm lg:max-h-80 lg:overflow-y-auto" aria-label="Cards in deck">
              {rows.length === 0 && (
                <li className="rounded-[0.9rem] border-[3px] border-dashed border-slate-700 py-3 text-center font-extrabold text-slate-300">Tap cards to add them.</li>
              )}
              {rows.map(({ card, n }) => (
                <li
                  key={card.id}
                  className="flex min-h-[46px] items-center gap-2 rounded-[0.9rem] border-[3px] border-outline bg-slate-800 py-1 pl-1 pr-1 shadow-[inset_0_-4px_0_rgba(0,0,0,.22),inset_0_2px_0_rgba(255,255,255,.08)]"
                >
                  <span className="ec-hex flex h-8 w-9 shrink-0 items-stretch bg-outline p-[2px]" title={`Costs ${card.cost} aura`}>
                    <span className="ec-hex tabular flex flex-1 items-center justify-center bg-[#1f86ff] font-display text-[0.95rem] text-white shadow-[inset_0_-3px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.35)]">
                      {card.cost}
                    </span>
                  </span>
                  <span className="flex w-4 shrink-0 justify-center">
                    <ElementIcon element={card.element} titled />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-extrabold text-white">{card.name}</span>
                  <i
                    className="h-3 w-3 shrink-0 rounded-full border-2 border-outline"
                    style={{ background: RARITY_FINISHES[card.rarity]?.gem ?? RARITY_COLORS[card.rarity] }}
                    title={card.rarity}
                    aria-hidden="true"
                  />
                  <span className="tabular w-7 text-right font-display text-base text-amber-400">×{n}</span>
                  <button
                    type="button"
                    onClick={() => remove(card.id)}
                    aria-label={`Remove ${card.name}`}
                    className={buttonClass("danger", "sm", "!h-9 !min-h-0 !w-9 shrink-0 !rounded-[0.7rem] !p-0 sm:!min-h-0 lg:!h-8 lg:!w-8")}
                  >
                    <Icon name="minus" strokeWidth={3.2} />
                  </button>
                </li>
              ))}
            </ol>

            <p className="text-xs font-extrabold text-slate-400">Changes are saved automatically.</p>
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
          <p className="text-xs font-extrabold text-white">
            {deck.cards.length >= DECK_SIZE ? (
              <span className="ec-tag mr-1 !whitespace-normal bg-amber-400 text-outline">Deck is full — remove a card (−) to add another.</span>
            ) : (
              <>
                <span className="tabular font-display text-base font-normal">{shown.length}</span> cards · tap a card to add it.
              </>
            )}{" "}
            <span className="text-white/85">Badge shows copies in deck / copies you can use.</span>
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
                      check.ok ? "hover:-translate-y-1 active:scale-[0.97]" : "cursor-not-allowed brightness-[.72] saturate-[.35]"
                    }`}
                  >
                    {ready ? <Card {...card} size="sm" locked={owned === 0} count={`${counts[card.id] || 0}/${usable}`} /> : <CardSlot />}
                  </button>
                );
              }}
            />
          </ArtAsPicture>
          {shown.length === 0 && (
            <p className="ec-title py-8 text-center text-lg">
              No cards match.{ownedOnly && " Try turning off “Owned only”."}
            </p>
          )}
        </section>
      </div>
    </Screen>
  );
}
