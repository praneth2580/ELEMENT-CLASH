// The middle of the card table: the cards the side whose turn it is has played
// this turn, laid out in an overlapping row. When the turn ends they're swept
// off, and the other side's cards land on an empty table.

import React, { useEffect, useRef, useState } from "react";
import Card from "../../components/Card";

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

export default function TableCards({ table, matchId, emptyText }) {
  const view = useTableView(table, matchId);
  const cards = view.cards;
  const latest = cards[cards.length - 1];

  if (!cards.length) {
    return (
      <div className="field-slot">
        <p className="table-engraving text-center text-xs sm:text-sm">{emptyText}</p>
      </div>
    );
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
            <div className={isLatest && !view.leaving ? (view.side === "ai" ? "anim-slam-down" : "anim-slam-up") : ""}>
              <Card {...card} size="field" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
