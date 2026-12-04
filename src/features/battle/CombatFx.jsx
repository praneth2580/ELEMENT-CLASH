// Combat effects over the battle screen, driven by the engine's events:
//  - a card landing on the table sends a fat ring out in its element's colour;
//  - a hit draws an outlined streak from where the blow came from (the table, or
//    the attacking side's units) to the side that takes it, where an outlined
//    starburst pops, a ring opens out and chunky sparks fly;
//  - hits shake the table, and a big hit on you flashes a thick red frame.
// Pure decoration: positions come from the seats on screen, and nothing here
// changes the duel.

import React, { useEffect, useRef, useState } from "react";
import { ELEMENT_THEMES } from "../../cards/themes/themes";

const FLY_MS = 300;
const BURST_MS = 650;
const BIG_HIT = 12;
// Directions the sparks of an impact fly off in.
const SPARKS = [-80, -20, 35, 95, 150, 215];

let fxId = 0;
const colorOf = (element) => ELEMENT_THEMES[element]?.glow ?? "#b8b2a7";

function centre(el, bias = 0.5) {
  const r = el?.getBoundingClientRect();
  if (!r || !r.width) return null;
  return { x: r.left + r.width / 2, y: r.top + r.height * bias };
}

/**
 * events: the duel's event list. table: this turn's cards (for the element of
 * what was just played). anchors: refs to { field, foe, you }. stage: a ref to
 * the element that shakes.
 */
export default function CombatFx({ events, table, anchors, stage }) {
  const [items, setItems] = useState([]);
  const seen = useRef(null);
  const timers = useRef([]);
  const tableRef = useRef(table);
  tableRef.current = table;

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    // The first look at a duel only notes where it is: no effects for the past.
    if (seen.current === null) {
      seen.current = events[events.length - 1]?.id ?? -1;
      return;
    }
    const fresh = events.filter((e) => e.id > seen.current);
    if (!fresh.length) return;
    seen.current = fresh[fresh.length - 1].id;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
    const add = (item, life) => {
      const id = fxId++;
      setItems((list) => [...list, { ...item, id }]);
      later(life, () => setItems((list) => list.filter((i) => i.id !== id)));
    };
    const cards = tableRef.current?.cards ?? [];
    const lastElement = cards[cards.length - 1]?.element;
    const seat = (side) => (side === "AI" ? anchors.foe.current : anchors.you.current);

    for (const e of fresh) {
      if (e.type === "play") {
        const at = centre(anchors.field.current);
        const card = cards.find((c) => c.uid === e.uid);
        if (at) add({ kind: "wave", ...at, color: colorOf(card?.element ?? lastElement) }, 700);
      }
      if (e.type === "hit" && e.amount > 0) {
        const to = centre(seat(e.side), 0.35);
        if (!to) continue;
        // A unit's strike comes from the attacker's side; a card's, from the table.
        const fromUnits = fresh.some((x) => x.type === "unitAttack" && x.side !== e.side);
        const from = fromUnits ? centre(seat(e.side === "AI" ? "Player" : "AI"), 0.2) : centre(anchors.field.current);
        const color = colorOf(lastElement);
        const big = e.amount >= BIG_HIT;
        if (from) add({ kind: "bolt", x: from.x, y: from.y, dx: to.x - from.x, dy: to.y - from.y, color, big }, FLY_MS);
        later(from ? FLY_MS - 30 : 0, () => {
          add({ kind: "burst", ...to, color, big }, BURST_MS);
          const el = stage.current;
          if (el) {
            const cls = big ? "fx-shake-lg" : "fx-shake";
            el.classList.remove("fx-shake", "fx-shake-lg");
            void el.offsetWidth; // restart the animation
            el.classList.add(cls);
            later(450, () => el.classList.remove(cls));
          }
          if (big && e.side === "Player") add({ kind: "hurt" }, 600);
        });
      }
      if (e.type === "unitHit") {
        const to = centre(seat(e.side), 0.15);
        if (to) add({ kind: "burst", ...to, color: "#ef4a52", small: true }, BURST_MS);
      }
    }
  }, [events, anchors, stage]);

  return (
    <div className="combat-fx" aria-hidden="true">
      {items.map((i) => {
        if (i.kind === "hurt") return <div key={i.id} className="fx-hurt" />;
        const style = { left: i.x, top: i.y, "--c": i.color };
        if (i.kind === "bolt") {
          const angle = (Math.atan2(i.dy, i.dx) * 180) / Math.PI;
          const len = Math.hypot(i.dx, i.dy);
          return <div key={i.id} className={`fx-bolt ${i.big ? "is-big" : ""}`} style={{ ...style, "--dx": `${i.dx}px`, "--dy": `${i.dy}px`, "--len": `${len}px`, "--angle": `${angle}deg` }} />;
        }
        if (i.kind === "wave") return <div key={i.id} className="fx-wave" style={style} />;
        return (
          <div key={i.id} className={`fx-burst ${i.big ? "is-big" : ""} ${i.small ? "is-small" : ""}`} style={style}>
            <i className="fx-flash" />
            <i className="fx-ring" />
            <i className="fx-ring is-late" />
            {SPARKS.map((a) => (
              <i key={a} className="fx-spark" style={{ "--a": `${a}deg` }} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
