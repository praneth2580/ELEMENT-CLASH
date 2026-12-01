import React, { useMemo, useState } from "react";
import Card from "../components/Card";
import CardFilters, { EMPTY_FILTERS } from "../components/CardFilters";
import { Button, Chip, Modal, Screen } from "../components/ui";
import { CARDS, RARITY_COLORS, RARITY_ORDER, copyLimit, getCard, queryCards } from "../scripts/cardPool";
import {
  CRAFT_COST,
  PACK_COST,
  PACK_SIZE,
  PACK_WEIGHTS,
  canCraft,
  canOpenPack,
  craftCost,
  uniqueOwned,
} from "../scripts/progression";
import { FEATURES, isUnlocked } from "../scripts/journey";
import { useProfile } from "../state/ProfileContext";
import "../Card.css";

const OWNERSHIP = { all: "All", owned: "Owned", missing: "Missing" };

export default function Collection() {
  const { profile, level, openPack, craftCard } = useProfile();
  const packsOpen = isUnlocked("packs", level);
  const craftingOpen = isUnlocked("crafting", level);
  const packLabel = profile.freePacks > 0 ? `Open free pack (${profile.freePacks} left)` : `Open pack · 💎${PACK_COST}`;
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [ownership, setOwnership] = useState("all");
  const [packResults, setPackResults] = useState(null);
  const [inspect, setInspect] = useState(null);

  const collection = profile.collection;
  const shown = useMemo(
    () =>
      queryCards(CARDS, filters).filter((card) => {
        const owned = (collection[card.id] || 0) > 0;
        return ownership === "all" || (ownership === "owned" ? owned : !owned);
      }),
    [filters, ownership, collection]
  );

  const totalOdds = Object.values(PACK_WEIGHTS).reduce((a, b) => a + b, 0);

  return (
    <Screen title="Collection" wide>
      <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
        <section className="space-y-4">
          <CardFilters filters={filters} onChange={setFilters}>
            <span className="mx-1 hidden h-5 w-px bg-slate-700 sm:block" />
            {Object.entries(OWNERSHIP).map(([key, label]) => (
              <Chip key={key} active={ownership === key} onClick={() => setOwnership(key)}>
                {label}
              </Chip>
            ))}
          </CardFilters>
          <p className="text-sm text-slate-400">
            {shown.length} cards · click a card for details and crafting. Badge shows copies owned / max.
          </p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] justify-items-center gap-4">
            {shown.map((card) => {
              const owned = collection[card.id] || 0;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setInspect(card.id)}
                  aria-label={`${card.name} details`}
                  className="rounded-2xl transition-transform hover:-translate-y-1"
                >
                  <Card {...card} size="sm" locked={owned === 0} count={`${owned}/${copyLimit(card)}`} />
                </button>
              );
            })}
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
            <h2 className="font-semibold">Progress</h2>
            <p className="mt-1 text-sm text-slate-400">
              {uniqueOwned(profile)}/{CARDS.length} unique cards
            </p>
            <ul className="mt-3 space-y-2 text-sm">
              {RARITY_ORDER.map((rarity) => {
                const all = CARDS.filter((c) => c.rarity === rarity);
                const have = all.filter((c) => (collection[c.id] || 0) > 0).length;
                return (
                  <li key={rarity}>
                    <div className="flex justify-between">
                      <span style={{ color: RARITY_COLORS[rarity] }}>{rarity}</span>
                      <span className="text-slate-400">
                        {have}/{all.length}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-700">
                      <div
                        className="h-full"
                        style={{ width: `${(have / all.length) * 100}%`, background: RARITY_COLORS[rarity] }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-xl border border-cyan-800 bg-cyan-950/30 p-4">
            <h2 className="font-semibold">🎁 Card pack</h2>
            {packsOpen ? (
              <>
                <p className="mt-1 text-sm text-slate-300">
                  {PACK_SIZE} random cards, the last one Uncommon or better. Extra copies above the limit turn into
                  shards.
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Odds:{" "}
                  {RARITY_ORDER.map((r) => `${r} ${Math.round((PACK_WEIGHTS[r] / totalOdds) * 100)}%`).join(" · ")}
                </p>
                <Button
                  variant="primary"
                  className="mt-3 w-full"
                  disabled={!canOpenPack(profile)}
                  onClick={() => setPackResults(openPack())}
                >
                  {packLabel}
                </Button>
                {!canOpenPack(profile) && <p className="mt-2 text-xs text-slate-400">Win duels to earn more shards.</p>}
              </>
            ) : (
              <p className="mt-1 text-sm text-slate-400">🔒 Unlocks at level {FEATURES.packs.level}.</p>
            )}
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4 text-sm text-slate-300">
            <h2 className="font-semibold text-slate-100">🔨 Crafting</h2>
            {craftingOpen ? (
              <>
                <p className="mt-1">Click any card to craft a copy you're missing:</p>
                <ul className="mt-2 space-y-0.5">
                  {RARITY_ORDER.map((r) => (
                    <li key={r} className="flex justify-between">
                      <span style={{ color: RARITY_COLORS[r] }}>{r}</span>
                      <span>💎{CRAFT_COST[r]}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-1 text-slate-400">🔒 Unlocks at level {FEATURES.crafting.level}.</p>
            )}
          </div>
        </aside>
      </div>

      {/* Pack reveal */}
      <Modal open={Boolean(packResults)} onClose={() => setPackResults(null)} title="Pack opened!" wide>
        {packResults && (
          <>
            <div className="flex flex-wrap justify-center gap-4">
              {packResults.map((result, i) => {
                const card = getCard(result.id);
                return (
                  <div
                    key={i}
                    className="pack-reveal flex flex-col items-center gap-2"
                    style={{ animationDelay: `${i * 250}ms` }}
                  >
                    <Card {...card} badge={result.isNew ? "NEW" : undefined} />
                    <span className="text-sm text-slate-300">
                      {result.refund
                        ? `Max copies — +💎${result.refund}`
                        : result.isNew
                        ? "New card!"
                        : `Copy ${collection[card.id]}/${copyLimit(card)}`}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Button variant="primary" disabled={!canOpenPack(profile)} onClick={() => setPackResults(openPack())}>
                {profile.freePacks > 0 ? `Open another free pack (${profile.freePacks})` : `Open another · 💎${PACK_COST}`}
              </Button>
              <Button onClick={() => setPackResults(null)}>Done</Button>
            </div>
          </>
        )}
      </Modal>

      {/* Card details / crafting */}
      <CardDetails
        cardId={inspect}
        onClose={() => setInspect(null)}
        profile={profile}
        craftingOpen={craftingOpen}
        onCraft={(id) => craftCard(id)}
      />
    </Screen>
  );
}

function CardDetails({ cardId, onClose, profile, onCraft, craftingOpen }) {
  const card = cardId && getCard(cardId);
  if (!card) return null;
  const owned = profile.collection[card.id] || 0;
  const maxed = owned >= copyLimit(card);
  const affordable = profile.shards >= craftCost(card);

  return (
    <Modal open onClose={onClose} title={card.name}>
      <div className="flex flex-col items-center gap-4">
        <Card {...card} size="lg" locked={owned === 0} count={`${owned}/${copyLimit(card)}`} />
        <p className="text-center text-sm text-slate-300">
          You own {owned} of {copyLimit(card)} allowed copies.
        </p>
        {craftingOpen ? (
          <Button variant="primary" className="w-full" disabled={!canCraft(profile, card)} onClick={() => onCraft(card.id)}>
            {maxed ? "Max copies owned" : `🔨 Craft a copy · 💎${craftCost(card)}`}
          </Button>
        ) : (
          <p className="text-sm text-slate-400">🔒 Crafting unlocks at level {FEATURES.crafting.level}.</p>
        )}
        {craftingOpen && !maxed && !affordable && (
          <p className="text-xs text-slate-400">
            You need 💎{craftCost(card) - profile.shards} more shards.
          </p>
        )}
        <Button variant="ghost" className="w-full" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}
