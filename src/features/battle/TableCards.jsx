// The middle of the card table: the cards the side whose turn it is has played
// this turn, laid out in an overlapping row. When the turn ends they're swept
// off, and the other side's cards land on an empty table. A combo shows as a
// burst over the table, and the cards that made it glow in their colours.

import React, { useEffect, useRef, useState } from "react";
import Card from "../../components/Card";
import { ElementIcon } from "../../components/ui";
import { ELEMENT_THEMES } from "../../cards/themes/themes";

/** Each card after the first shows TABLE_STEP of its 20em width. */
export const TABLE_STEP = 12;
export const tableWidth = (n) => (20 + (Math.max(1, n) - 1) * TABLE_STEP) / 20;

const SWEEP_MS = 650;

/** The live table, or — just after a turn ended — the cards being swept off. */
function useTableView(table, matchId) {
  const [leaving, setLeaving] = useState(null);
  const prev = useRef({ table, matchId });
  const timer = useRef(null);

  useEffect(() => {
    const p = prev.current;
    prev.current = { table, matchId };
    if (p.matchId !== matchId) {
      setLeaving(null);
      return;
    }
    if (p.table.cards.length && !table.cards.length) {
      setLeaving(p.table);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setLeaving(null), SWEEP_MS);
    } else if (table.cards.length) setLeaving(null);
  }, [table, matchId]);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (table.cards.length) return { ...table, leaving: false };
  if (leaving) return { ...leaving, leaving: true };
  return { ...table, leaving: false };
}

const tierLabel = (combo) => (combo.tier === 3 ? "Fusion" : combo.tier === 2 ? `${combo.lean} surge` : "Combo");

function ComboBurst({ card }) {
  const combos = card.combos ?? [];
  const main = combos[combos.length - 1];
  const [c1, c2] = main ? main.elements.map((e) => ELEMENT_THEMES[e]?.glow ?? "#fbbf24") : [ELEMENT_THEMES[card.element]?.glow ?? "#fbbf24"];
  const big = main?.tier === 3;
  return (
    <div
      className={`combo-burst pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center ${big ? "is-fusion" : ""}`}
      style={{ "--c1": c1, "--c2": c2 ?? c1 }}
      aria-live="polite"
    >
      <div className="combo-ring" />
      <div className="combo-sparks" aria-hidden="true">
        {Array.from({ length: big ? 18 : 12 }, (_, i) => (
          <i key={i} style={{ "--a": `${(360 / (big ? 18 : 12)) * i}deg`, "--d": `${(i % 3) * 60}ms` }} />
        ))}
      </div>
      {combos.length ? (
        combos.map((c, i) => (
          <div key={c.id} className="combo-name" style={{ animationDelay: `${i * 220}ms` }}>
            <span className="combo-tier">{tierLabel(c)}</span>
            <span className="combo-title">
              <ElementIcon element={c.elements[0]} /> {c.name} <ElementIcon element={c.elements[1]} />
            </span>
          </div>
        ))
      ) : (
        <div className="combo-name is-small">
          <span className="combo-title">
            <ElementIcon element={card.element} /> Resonance +{card.resonance}
          </span>
        </div>
      )}
    </div>
  );
}

export default function TableCards({ table, matchId, emptyText }) {
  const view = useTableView(table, matchId);
  const cards = view.cards;
  const latest = cards[cards.length - 1];
  const fresh = !view.leaving && latest;
  const lit = new Set(fresh ? (latest.combos ?? []).flatMap((c) => c.elements) : []);
  if (fresh && latest.resonance && !latest.combos?.length) lit.add(latest.element);

  if (!cards.length) {
    return <p className="table-engraving text-center font-display text-xs uppercase tracking-[0.25em] sm:text-sm">{emptyText}</p>;
  }
  return (
    <div
      className="relative"
      aria-label={`On the table: ${cards.map((c) => c.name).join(", ")}`}
      style={{ width: `calc(var(--field-fs) * ${20 + (cards.length - 1) * TABLE_STEP})`, height: "calc(var(--field-fs) * 30)" }}
    >
      {cards.map((card, i) => {
        const isLatest = card === latest;
        const tilt = ((i * 37) % 7) - 3; // a hand-placed look, the same every render
        return (
          <div
            key={card.uid}
            className={`absolute top-0 ${view.leaving ? "table-leave" : ""}`}
            style={{ left: `calc(var(--field-fs) * ${i * TABLE_STEP})`, zIndex: i, "--tilt": `${tilt}deg`, transform: `rotate(${tilt}deg)` }}
          >
            <div
              className={`${isLatest && !view.leaving ? (view.side === "ai" ? "anim-slam-down" : "anim-slam-up") : ""} ${lit.has(card.element) ? "combo-glow" : ""}`}
              style={{ "--glow": ELEMENT_THEMES[card.element]?.glow }}
            >
              <Card {...card} size="field" specialReady={isLatest && !view.leaving && card.specialTriggered} />
            </div>
          </div>
        );
      })}
      {fresh && (latest.combos?.length > 0 || latest.resonance > 0) && <ComboBurst key={latest.uid} card={latest} />}
    </div>
  );
}
