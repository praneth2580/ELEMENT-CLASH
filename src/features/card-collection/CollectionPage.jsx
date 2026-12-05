import React, { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../../components/Icon";
import { Button, Chip, ElementIcon, Modal, Panel, Screen, buttonClass } from "../../components/ui";
import { PillDivider, PillSelect, SearchInput } from "../../components/CardFilters";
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
import { sfx } from "../../audio";
import Card from "../../components/Card";
import CardDetailsModal from "../card-details/CardDetailsModal";
import { GlossBar, HexIcon } from "./kit";
import { EMPTY_COLLECTION_FILTERS, OWNERSHIP_OPTIONS, SORTS, completionStats, queryCollection } from "./collectionQuery";

const LEVEL_FILTERS = [0, 2, 3, 5, 8];
const rowKey = (row) => row.def.id;
const columnWidth = (viewport) => (viewport >= 640 ? 150 : 140);

function Completion({ stats }) {
  const pct = stats.overall.total ? Math.round((stats.overall.have / stats.overall.total) * 100) : 0;
  return (
    <Panel className="p-4">
      <div className="flex items-center gap-3">
        <HexIcon name="collection" color="#1f86ff" className="h-11 w-12 text-xl" />
        <div className="min-w-0 flex-1">
          <div className="ec-label">Collection</div>
          <div className="tabular whitespace-nowrap font-display text-[1.7rem] leading-tight text-white">
            {stats.overall.have}
            <span className="text-lg text-slate-300"> / {stats.overall.total}</span>
          </div>
        </div>
        <div className="tabular font-display text-[1.7rem] leading-tight text-amber-400">{pct}%</div>
      </div>
      <GlossBar value={stats.overall.have} max={stats.overall.total} fill="#fac602" lip="#d48a00" className="mt-3 h-5" />
      <div className="tabular mt-1.5 text-xs font-extrabold text-slate-300">
        {stats.copies} copies · {stats.duplicates} duplicated
      </div>
      <div className="mt-4 hidden grid-cols-2 gap-x-4 gap-y-2.5 text-xs sm:grid sm:grid-cols-3 lg:grid-cols-2">
        {stats.byRarity.map((r) => (
          <div key={r.id}>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-extrabold text-slate-100">
                <i className="h-3 w-3 rounded-full border-2 border-outline" style={{ background: RARITY_FINISHES[r.id].gem }} aria-hidden="true" />
                {r.id}
              </span>
              <span className="tabular font-display text-[0.8rem] text-white">
                {r.have}/{r.total}
              </span>
            </div>
            <GlossBar value={r.have} max={r.total} fill={RARITY_FINISHES[r.id].gem} className="mt-1 h-3.5" />
          </div>
        ))}
      </div>
      <div className="ec-divider mt-4 hidden sm:block" />
      <div className="mt-3 hidden flex-wrap gap-1.5 sm:flex">
        {stats.byFamily.map((f) => (
          <span key={f.id} className="ec-tag">
            <Icon name={FAMILIES[f.id].icon} className="text-amber-400" /> {f.id} <span className="tabular font-display font-normal text-white">{f.have}/{f.total}</span>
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
        <HexIcon name="pack" color="#8f45f5" className="h-11 w-12 text-xl" />
        <div className="min-w-0">
          <h2 className="ec-title text-lg">Card pack</h2>
          <p className="mt-0.5 text-xs text-slate-300">{PACK_SIZE} duel cards, the last Uncommon or better.</p>
        </div>
      </div>
      {open ? (
        <>
          <p className="mt-3 rounded-[0.8rem] border-2 border-outline bg-slate-950/60 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-300">
            Odds: {RARITY_ORDER.map((r) => `${r} ${Math.round((PACK_WEIGHTS[r] / totalOdds) * 100)}%`).join(" · ")}. Copies over the limit become shards.
          </p>
          <Button variant="primary" className="mt-3 w-full" disabled={!canOpenPack(profile)} onClick={onOpen}>
            <Icon name="pack" /> {label}
          </Button>
          {!canOpenPack(profile) && <p className="mt-2 text-xs text-slate-300">Win duels to earn more shards.</p>}
        </>
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-extrabold text-slate-300">
          <Icon name="lock" className="text-amber-400" /> Unlocks at level {FEATURES.packs.level}.
        </p>
      )}
    </Panel>
  );
}

export default function CollectionPage() {
  const { profile, registry, openPack, toggleFavourite } = useProfile();
  // The foil rips, then each card is revealed in turn (grander the rarer it is), in step with its animation.
  const openPackWithSound = () => {
    const results = openPack();
    sfx("packOpen");
    results.forEach((r, i) => sfx("reveal", { rarity: getCard(r.id)?.rarity, delay: 0.35 + i * 0.25 }));
    if (results.some((r) => r.refund)) sfx("shards", { delay: 0.35 + results.length * 0.25 });
    setPackResults(results);
  };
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
        <span className="flex min-h-[36px] items-center gap-1.5 whitespace-nowrap text-[11px] font-extrabold text-white">
          <button
            type="button"
            onClick={() => toggleFavourite(def.id)}
            aria-label={favourite ? `Unfavourite ${def.name}` : `Favourite ${def.name}`}
            aria-pressed={favourite}
            className={`flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-outline text-base transition-[background-color,color,transform] active:translate-y-px ${
              favourite
                ? "bg-amber-400 text-white shadow-[inset_0_-3px_0_#d48a00,inset_0_2px_0_rgba(255,255,255,.4)]"
                : "bg-slate-950/70 text-slate-400 hover:text-white"
            }`}
          >
            <Icon name="star" filled={favourite} strokeWidth={2.2} className={favourite ? "drop-shadow-[0_2px_0_#0b1b45]" : ""} />
          </button>
          {owned > 0 && progress.level > 1 && (
            <span className="tabular rounded-full border-2 border-outline bg-[#1f86ff] px-2 py-px font-display text-[0.8rem] text-white">Lv {progress.level}</span>
          )}
          {!isDuelReady(def) && (
            <span className="ec-tag" title="Collection only — not playable in duels yet">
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
            <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 py-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              <PillSelect value={filters.sort} onChange={(e) => set("sort", e.target.value)} aria-label="Sort by">
                {Object.entries(SORTS).map(([k, v]) => (
                  <option key={k} value={k}>
                    Sort: {v}
                  </option>
                ))}
              </PillSelect>
              <PillDivider />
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
            <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 py-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              {ELEMENT_IDS.map((el) => (
                <Chip key={el} active={filters.element === el} onClick={() => set("element", filters.element === el ? "" : el)}>
                  <ElementIcon element={el} /> {el}
                </Chip>
              ))}
              <PillDivider />
              {Object.entries(OWNERSHIP_OPTIONS).map(([k, v]) => (
                <Chip key={k} active={filters.ownership === k} onClick={() => set("ownership", k)}>
                  {k === "favourites" && <Icon name="star" />}
                  {k === "duel" && <Icon name="swords" />}
                  {v}
                </Chip>
              ))}
            </div>
          </div>

          <p className="flex min-h-[36px] items-center justify-between gap-3 text-xs font-extrabold text-white">
            <span>
              <span className="tabular font-display text-base font-normal">{rows.length}</span> card{rows.length === 1 ? "" : "s"} · tap a card for
              details, upgrades and fusion
            </span>
            {JSON.stringify(filters) !== JSON.stringify(EMPTY_COLLECTION_FILTERS) && (
              <Button size="sm" variant="neutral" className="shrink-0" onClick={() => setFilters(EMPTY_COLLECTION_FILTERS)}>
                <Icon name="close" /> Clear filters
              </Button>
            )}
          </p>

          <ArtAsPicture>
            <VirtualGrid items={rows} itemKey={rowKey} renderItem={renderCard} minColumnWidth={columnWidth} columnGap={12} rowGap={20} />
          </ArtAsPicture>
          {rows.length === 0 && <p className="ec-title py-10 text-center text-lg">No cards match these filters.</p>}
        </section>

        {/* On phones this sits above the cards, pack first, so opening packs is one tap away */}
        <aside className="order-first grid min-w-0 gap-3 sm:grid-cols-2 lg:order-none lg:sticky lg:top-20 lg:grid-cols-1 lg:self-start">
          <PackPanel onOpen={() => openPackWithSound()} />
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
                    <span className="ec-tag text-xs sm:text-sm">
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
              <Button variant="primary" disabled={!canOpenPack(profile)} onClick={() => openPackWithSound()}>
                {profile.freePacks > 0 ? `Open another free pack (${profile.freePacks})` : `Open another · ${PACK_COST}`}
              </Button>
              <Button variant="success" onClick={() => setPackResults(null)}>Done</Button>
            </div>
          </>
        )}
      </Modal>

      <CardDetailsModal cardId={inspect} onClose={() => setInspect(null)} onOpenCard={setInspect} />
    </Screen>
  );
}
