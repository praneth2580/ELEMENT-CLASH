// A recycling grid for long lists of cards, on the same idea as Android's
// RecyclerView:
//
// - Only the rows on screen (plus a couple either side) exist in the page. A
//   collection of 130 cards is ~15 cards of DOM at any moment, not 130.
// - Rows are a fixed pool of holders. As you scroll, a holder that leaves the
//   top is moved to the bottom and handed the next cards, instead of being
//   destroyed and built again.
// - Building a card (a few hundred SVG elements) is the expensive part, so a
//   holder given a new card shows a cheap placeholder first. A scheduler then
//   builds cards a few at a time, nearest the screen first, within a small
//   time budget per frame, so a fast fling never blocks scrolling.
//
// The page scrolls (not the grid), so the grid works out which rows are visible
// from its own position in the window.
//
//   <VirtualGrid
//     items={rows}
//     itemKey={(row) => row.id}
//     minColumnWidth={(viewport) => (viewport >= 640 ? 150 : 140)}
//     renderItem={(row, ready) => (ready ? <Card … /> : <CardSlot />)}
//   />

import React, { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

// ---- the build scheduler --------------------------------------------------------

const FRAME_BUDGET_MS = 6; // leaves the rest of a 60fps frame for layout and paint
const queue = new Set(); // { build, priority }
let frame = 0;

function pump() {
  frame = 0;
  const start = performance.now();
  while (queue.size) {
    let next = null;
    for (const job of queue) if (!next || job.priority() < next.priority()) next = job;
    queue.delete(next);
    flushSync(next.build); // render now, so the time spent is real and counted
    if (performance.now() - start > FRAME_BUDGET_MS) break;
  }
  if (queue.size) frame = requestAnimationFrame(pump);
}

function schedule(job) {
  queue.add(job);
  if (!frame) frame = requestAnimationFrame(pump);
  return () => queue.delete(job);
}

// ---- one card holder ------------------------------------------------------------

const Cell = memo(function Cell({ item, itemKey, renderItem, priority }) {
  const key = itemKey(item);
  const [built, setBuilt] = useState(null);
  const ready = built === key;
  useEffect(() => {
    if (ready) return undefined;
    return schedule({ build: () => setBuilt(key), priority });
  }, [ready, key, priority]);
  return renderItem(item, ready);
});

// ---- the grid -------------------------------------------------------------------

const hasWindow = typeof window !== "undefined";
const useIsoLayoutEffect = hasWindow ? useLayoutEffect : useEffect;

export default function VirtualGrid({
  items,
  itemKey,
  renderItem,
  minColumnWidth = 140,
  columnGap = 12,
  rowGap = 20,
  estimatedRowHeight = 260,
  overscan = 2, // rows kept built beyond each edge of the screen
  className = "",
}) {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  const [rowHeight, setRowHeight] = useState(estimatedRowHeight);
  const [range, setRange] = useState({ first: 0, last: 3 });

  const colWidth = typeof minColumnWidth === "function" ? minColumnWidth(hasWindow ? window.innerWidth : 1024) : minColumnWidth;
  const cols = width ? Math.max(1, Math.floor((width + columnGap) / (colWidth + columnGap))) : 2;
  const rowCount = Math.ceil(items.length / cols);
  const pitch = rowHeight + rowGap;

  // Which rows are on (or near) the screen?
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top; // grid top relative to the viewport
    const first = Math.max(0, Math.floor(-top / pitch) - overscan);
    const last = Math.min(rowCount - 1, Math.floor((window.innerHeight - top) / pitch) + overscan);
    setRange((r) => (r.first === first && r.last === last ? r : { first, last }));
  }, [pitch, rowCount, overscan]);

  // Follow the page's scrolling and any change of size.
  const measureRef = useRef(measure);
  measureRef.current = measure;
  useEffect(() => {
    let raf = 0;
    const onChange = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        measureRef.current();
      });
    };
    window.addEventListener("scroll", onChange, { passive: true });
    window.addEventListener("resize", onChange);
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onChange) : null;
    resize?.observe(document.body); // content above the grid can grow or shrink
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onChange);
      window.removeEventListener("resize", onChange);
      resize?.disconnect();
    };
  }, []);
  useIsoLayoutEffect(measure, [measure]);

  // The grid's width sets the number of columns.
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setWidth(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Rows are as tall as their tallest card holder; measure it from the rows built.
  const rowObserver = useMemo(
    () =>
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver((entries) => {
            const tallest = Math.max(...entries.map((e) => Math.ceil(e.borderBoxSize?.[0]?.blockSize ?? e.target.offsetHeight)));
            if (tallest > 0) setRowHeight((h) => (Math.abs(h - tallest) > 1 ? tallest : h));
          }),
    []
  );
  useEffect(() => () => rowObserver?.disconnect(), [rowObserver]);
  const observeRow = useCallback(
    (el) => {
      if (el) rowObserver?.observe(el);
    },
    [rowObserver]
  );

  // Builds nearest the middle of the screen go first.
  const centre = (range.first + range.last) / 2;
  const centreRef = useRef(centre);
  centreRef.current = centre;
  const priorities = useRef(new Map());
  const priorityFor = (row) => {
    let fn = priorities.current.get(row);
    if (!fn) {
      fn = () => Math.abs(row - centreRef.current);
      priorities.current.set(row, fn);
    }
    return fn;
  };

  // The holder pool: row N always uses holder N mod pool, so a scrolled-off row's
  // holder (and its cells) is reused for the row scrolling on. The pool is sized
  // for the tallest the screen can get, so it doesn't change (and rebuild every
  // holder) when a phone's address bar slides in or out.
  const screenHeight = hasWindow ? Math.max(window.innerHeight, window.screen?.height || 0) : 1000;
  const pool = Math.ceil(screenHeight / pitch) + 2 * overscan + 2;
  const rows = [];
  for (let row = range.first; row <= range.last && row < rowCount; row++) {
    const start = row * cols;
    rows.push(
      <div
        key={row % pool}
        ref={observeRow}
        role="presentation"
        className="absolute inset-x-0 top-0 grid justify-items-center"
        style={{ transform: `translateY(${row * pitch}px)`, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, columnGap }}
      >
        {items.slice(start, start + cols).map((item, col) => (
          <Cell key={col} item={item} itemKey={itemKey} renderItem={renderItem} priority={priorityFor(row)} />
        ))}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={`relative ${className}`}
      style={{ height: rowCount ? rowCount * pitch - rowGap : 0, contain: "layout size" }}
    >
      {rows}
    </div>
  );
}

/** The cheap stand-in shown while a card waits to be built. */
export function CardSlot({ size = "sm" }) {
  return <div className={`card card-slot size-${size}`} aria-hidden="true" />;
}
