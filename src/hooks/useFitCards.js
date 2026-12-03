import { useLayoutEffect } from "react";

// Card faces are 20em × 30em, so one font size scales a whole card. This hook
// watches a box and sets a CSS variable (e.g. --hand-fs) on it to the largest
// font size at which `cols` cards fit inside the box — by width and by height —
// clamped to [min, max]. The box should get its height from the layout (a
// flex-1 / min-h-0 item), never from the cards inside it, so there's no loop.
//
// The box's own padding and gap are accounted for; extraW / extraH are any
// other room it needs (a "VS" divider, labels above the cards); padEm is extra
// height in card units (em), for cards that tilt or lift.
// reserve: give the box a min-height for the smallest card (default), so on a
// tiny screen the page scrolls rather than the cards overflowing the box.
// capHeight: also cap the box's own max-height at what the width allows, so
// spare height flows to the rest of the screen instead of sitting empty here.

const CARD_W = 20;
const CARD_H = 30;

export function fitFontSize({ width, height }, { cols, extraW = 0, extraH = 0, padEm = 0, min, max }) {
  const byWidth = (width - extraW) / (cols * CARD_W);
  const byHeight = (height - extraH) / (CARD_H + padEm);
  return Math.max(min, Math.min(max, byWidth, byHeight));
}

export default function useFitCards(ref, varName, { cols, extraW = 0, extraH = 0, padEm = 0, min, max, capHeight = false, reserve = true }) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    let last = "";
    const fit = () => {
      const cs = getComputedStyle(el);
      const px = (v) => parseFloat(v) || 0;
      const padX = px(cs.paddingLeft) + px(cs.paddingRight) + px(cs.columnGap) * (cols - 1) + extraW;
      const padY = px(cs.paddingTop) + px(cs.paddingBottom) + extraH;
      const width = el.clientWidth;
      if (capHeight) {
        const widest = fitFontSize({ width, height: Infinity }, { cols, extraW: padX, extraH: padY, padEm, min, max });
        el.style.maxHeight = `${Math.ceil(widest * (CARD_H + padEm) + padY)}px`;
      }
      const fs = `${fitFontSize({ width, height: el.clientHeight }, { cols, extraW: padX, extraH: padY, padEm, min, max }).toFixed(2)}px`;
      // The smallest card still has to fit; below that the page scrolls instead.
      if (reserve) el.style.minHeight = `${Math.ceil(min * (CARD_H + padEm) + padY)}px`;
      if (fs !== last) {
        last = fs;
        el.style.setProperty(varName, fs);
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, varName, cols, extraW, extraH, padEm, min, max, capHeight, reserve]);
}
