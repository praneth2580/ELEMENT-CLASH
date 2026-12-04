import React, { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon";
import { Button, Chip, ElementIcon, Modal, Panel, Screen, buttonClass } from "../../components/ui";
import { PillSelect, SearchInput } from "../../components/CardFilters";
import CardView from "../../cards/rendering/CardView";
import { ArtAsPicture, usePrefetchArt } from "../../cards/rendering/CardArtwork";
import VirtualGrid, { CardSlot } from "../../components/VirtualGrid";
import { ELEMENT_IDS } from "../../cards/elements/elements";
import { masteryLevel } from "../../cards/progression/cardProgression";
import { isDuelReady } from "../../cards/core/legacy";
import { RARITY_IDS } from "../../cards/rarities/rarities";
import { RARITY_FINISHES } from "../../cards/themes/themes";
import { FAMILIES, FAMILY_IDS } from "../../cards/types/families";
import { RARITY_ORDER, copyLimit, getCard } from "../../scripts/cardPool";
import { FEATURES, isUnlocked } from "../../scripts/journey";
import { PACK_COST, PACK_SIZE, PACK_WEIGHTS, canOpenPack } from "../../scripts/progression";
import { useProfile } from "../../state/ProfileContext";
import Card from "../../components/Card";
import CardDetailsModal from "../card-details/CardDetailsModal";
import { EMPTY_COLLECTION_FILTERS, OWNERSHIP_OPTIONS, SORTS, completionStats, queryCollection } from "./collectionQuery";

const LEVEL_FILTERS = [0, 2, 3, 5, 8];
const rowKey = (row) => row.def.id;
const columnWidth = (viewport) => (viewport >= 640 ? 150 : 140);

function Completion({ stats }) {
  const pct = stats.overall.total ? Math.round((stats.overall.have / stats.overall.total) * 100) : 0;
  return (
    <Panel className="p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="ec-label">Collection</div>
          <div className="tabular mt-1 font-display text-2xl font-semibold text-slate-100">
            {stats.overall.have}
            <span className="text-base font-medium text-slate-500"> / {stats.overall.total}</span>
          </div>
        </div>
        <div className="text-right text-xs text-slate-400">
          <div className="tabular font-display text-lg font-semibold text-slate-100">{pct}%</div>
          <span className="tabular">
            {stats.copies} copies · {stats.duplicates} duplicated
          </span>
        </div>
      </div>
      <div className="mt-4 hidden grid-cols-2 gap-x-5 gap-y-3 text-xs sm:grid sm:grid-cols-3 lg:grid-cols-2">
        {stats.byRarity.map((r) => (
          <div key={r.id}>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-slate-300">
                <i className="h-1.5 w-1.5 rounded-full" style={{ background: RARITY_FINISHES[r.id].gem }} aria-hidden="true" />
                {r.id}
              </span>
              <span className="tabular text-slate-500">
                {r.have}/{r.total}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full" style={{ width: `${(r.have / r.total) * 100}%`, background: RARITY_FINISHES[r.id].gem }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 hidden flex-wrap gap-1.5 border-t border-white/[.06] pt-4 sm:flex">
        {stats.byFamily.map((f) => (
          <span key={f.id} className="ec-tag">
            <Icon name={FAMILIES[f.id].icon} className="text-slate-500" /> {f.id} <span className="tabular text-slate-400">{f.have}/{f.total}</span>
          </span>
        ))}
      </div>
    </Panel>
  );
}

function PackPanel({ onOpen }) {
  const { profile, level } = useProfile();
  const open = isUnlocked("packs", level);
  const totalOdds = Object.values(PACK_WEIGHTS).reduce((a, b) => a + b, 0);
  const label = profile.freePacks > 0 ? `Open free pack (${profile.freePacks} left)` : `Open pack · ${PACK_COST}`;
  return (
    <Panel className="p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xl text-fuchsia-400">
          <Icon name="pack" />
        </span>
        <div className="min-w-0">
          <h2 className="ec-title text-sm text-slate-100">Card pack</h2>
          <p className="mt-0.5 text-xs text-slate-400">{PACK_SIZE} duel cards, the last Uncommon or better.</p>
        </div>
      </div>
      {open ? (
        <>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            Odds: {RARITY_ORDER.map((r) => `${r} ${Math.round((PACK_WEIGHTS[r] / totalOdds) * 100)}%`).join(" · ")}. Copies over the limit become shards.
          </p>
          <Button variant="primary" className="mt-3 w-full" disabled={!canOpenPack(profile)} onClick={onOpen}>
            <Icon name="pack" /> {label}
          </Button>
          {!canOpenPack(profile) && <p className="mt-2 text-xs text-slate-400">Win duels to earn more shards.</p>}
        </>
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-400">
          <Icon name="lock" className="text-slate-500" /> Unlocks at level {FEATURES.packs.level}.
        </p>
      )}
    </Panel>
  );
}

export default function CollectionPage() {
  const { profile, registry, openPack, toggleFavourite } = useProfile();
  const [filters, setFilters] = useState(EMPTY_COLLECTION_FILTERS);
  const [packResults, setPackResults] = useState(null);
  const [inspect, setInspect] = useState(null);
  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value, ...(key === "family" ? { subtype: "" } : {}) }));

  const all = registry.all();
  const rows = useMemo(() => queryCollection(all, profile, filters), [all, profile, filters]);
  const stats = useMemo(() => completionStats(all, profile), [all, profile]);
  // Every card's art, drawn ahead in idle time, so scrolling finds it ready.
  const allArt = useMemo(() => queryCollection(all, profile, EMPTY_COLLECTION_FILTERS).map((row) => row.card), [all, profile]);
  usePrefetchArt(allArt);

  // One card holder of the grid; `ready` is false while the card waits its turn to be built.
  const renderCard = useCallback(
    ({ def, card, progress, owned, limit, favourite }, ready) => (
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => setInspect(def.id)}
          aria-label={`${def.name} details`}
          className="rounded-xl transition-transform duration-200 hover:-translate-y-1 active:scale-[0.97]"
        >
          {ready ? (
            <CardView
              card={card}
              progress={owned ? progress : undefined}
              mastery={owned ? masteryLevel(progress) : 0}
              size="sm"
              locked={!owned}
              count={`${owned}/${limit}`}
            />
          ) : (
            <CardSlot />
          )}
        </button>
        <span className="flex min-h-[32px] items-center gap-2 whitespace-nowrap text-[11px] text-slate-500">
          <button
            type="button"
            onClick={() => toggleFavourite(def.id)}
            aria-label={favourite ? `Unfavourite ${def.name}` : `Favourite ${def.name}`}
            aria-pressed={favourite}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              favourite ? "bg-slate-800 text-slate-100" : "text-slate-600 hover:bg-slate-800 hover:text-slate-300"
            }`}
          >
            <Icon name="star" filled={favourite} />
          </button>
          {owned > 0 && progress.level > 1 && <span className="tabular font-display font-semibold text-amber-400">Lv {progress.level}</span>}
          {!isDuelReady(def) && (
            <span className="inline-flex items-center gap-1" title="Collection only — not playable in duels yet">
              <Icon name="book" /> Collection
            </span>
          )}
        </span>
      </div>
    ),
    [toggleFavourite]
  );

  return (
    <Screen
      title="Collection"
      wide
      actions={
        <>
        <Link to="/analysis?scope=collection" className={buttonClass("ghost", "sm", "hidden sm:inline-flex")}>
          <Icon name="stats" /> Analysis
        </Link>
        <Link to="/workshop" className={buttonClass("ghost", "sm", "hidden sm:inline-flex")}>
          <Icon name="workshop" /> Workshop
        </Link>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_19rem]">
        <section className="min-w-0 space-y-3 sm:space-y-4">
          {/* Filters: a search field, then pill selects and chips */}
          <div className="space-y-2.5">
            <SearchInput
              value={filters.search}
              onChange={(e) => set("search", e.target.value)}
              placeholder="Search name, ability, faction…"
              aria-label="Search cards"
            />
            <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              <PillSelect value={filters.sort} onChange={(e) => set("sort", e.target.value)} aria-label="Sort by">
                {Object.entries(SORTS).map(([k, v]) => (
                  <option key={k} value={k}>
                    Sort: {v}
                  </option>
                ))}
              </PillSelect>
              <span className="mx-1 h-5 w-px shrink-0 bg-slate-700" aria-hidden="true" />
              <PillSelect value={filters.family} onChange={(e) => set("family", e.target.value)} aria-label="Card type" active={Boolean(filters.family)}>
                <option value="">All types</option>
                {FAMILY_IDS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </PillSelect>
              <PillSelect value={filters.subtype} onChange={(e) => set("subtype", e.target.value)} aria-label="Subtype" disabled={!filters.family} active={Boolean(filters.subtype)}>
                <option value="">{filters.family ? "All subtypes" : "Subtype"}</option>
                {(FAMILIES[filters.family]?.subtypes ?? []).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </PillSelect>
              <PillSelect value={filters.rarity} onChange={(e) => set("rarity", e.target.value)} aria-label="Rarity" active={Boolean(filters.rarity)}>
                <option value="">All rarities</option>
                {RARITY_IDS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </PillSelect>
              <PillSelect value={filters.minLevel} onChange={(e) => set("minLevel", Number(e.target.value))} aria-label="Level" active={filters.minLevel > 0}>
                {LEVEL_FILTERS.map((l) => (
                  <option key={l} value={l}>
                    {l ? `Level ${l}+` : "Any level"}
                  </option>
                ))}
              </PillSelect>
            </div>
            <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {ELEMENT_IDS.map((el) => (
                <Chip key={el} active={filters.element === el} onClick={() => set("element", filters.element === el ? "" : el)}>
                  <ElementIcon element={el} /> {el}
                </Chip>
              ))}
              <span className="mx-1 h-5 w-px shrink-0 bg-slate-700" aria-hidden="true" />
              {Object.entries(OWNERSHIP_OPTIONS).map(([k, v]) => (
                <Chip key={k} active={filters.ownership === k} onClick={() => set("ownership", k)}>
                  {k === "favourites" && <Icon name="star" />}
                  {k === "duel" && <Icon name="swords" />}
                  {v}
                </Chip>
              ))}
            </div>
          </div>

          <p className="flex min-h-[32px] items-center justify-between gap-3 border-t border-white/[.06] pt-3 text-xs text-slate-400">
            <span>
              <span className="tabular font-display font-semibold text-slate-100">{rows.length}</span> card{rows.length === 1 ? "" : "s"} · tap a card for
              details, upgrades and fusion
            </span>
            {JSON.stringify(filters) !== JSON.stringify(EMPTY_COLLECTION_FILTERS) && (
              <button
                type="button"
                className="shrink-0 rounded-full px-2 py-1 text-slate-300 underline decoration-slate-600 underline-offset-2 hover:text-slate-100"
                onClick={() => setFilters(EMPTY_COLLECTION_FILTERS)}
              >
                Clear filters
              </button>
            )}
          </p>

          <ArtAsPicture>
            <VirtualGrid items={rows} itemKey={rowKey} renderItem={renderCard} minColumnWidth={columnWidth} columnGap={12} rowGap={20} />
          </ArtAsPicture>
          {rows.length === 0 && <p className="py-10 text-center text-slate-400">No cards match these filters.</p>}
        </section>

        {/* On phones this sits above the cards, pack first, so opening packs is one tap away */}
        <aside className="order-first grid min-w-0 gap-3 sm:grid-cols-2 lg:order-none lg:sticky lg:top-20 lg:grid-cols-1 lg:self-start">
          <PackPanel onOpen={() => setPackResults(openPack())} />
          <Completion stats={stats} />
        </aside>
      </div>

      {/* Pack reveal */}
      <Modal open={Boolean(packResults)} onClose={() => setPackResults(null)} title="Pack opened!" wide>
        {packResults && (
          <>
            <div className="flex flex-wrap justify-center gap-3 sm:gap-4">
              {packResults.map((result, i) => {
                const card = getCard(result.id);
                return (
                  <div key={i} className="pack-reveal flex flex-col items-center gap-2" style={{ animationDelay: `${i * 250}ms` }}>
                    <Card {...card} size="pack" badge={result.isNew ? "NEW" : undefined} />
                    <span className="text-xs text-slate-300 sm:text-sm">
                      {result.refund
                        ? `Max copies — +${result.refund} shards`
                        : result.isNew
                        ? "New card!"
                        : `Copy ${profile.collection[card.id]}/${copyLimit(card)}`}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 grid gap-2 sm:mt-6 sm:grid-cols-2">
              <Button variant="primary" disabled={!canOpenPack(profile)} onClick={() => setPackResults(openPack())}>
                {profile.freePacks > 0 ? `Open another free pack (${profile.freePacks})` : `Open another · ${PACK_COST}`}
              </Button>
              <Button onClick={() => setPackResults(null)}>Done</Button>
            </div>
          </>
        )}
      </Modal>

      <CardDetailsModal cardId={inspect} onClose={() => setInspect(null)} onOpenCard={setInspect} />
    </Screen>
  );
}
