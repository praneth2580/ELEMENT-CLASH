// The comic look shared by every story drawing: one ink colour for outlines,
// halftone dots for shadow and light, hatching for deep shade, and a few
// colour helpers. Light always comes from the upper left.

import React, { useId } from "react";

export const INK = "#17111f";
export const PAPER = "#fff8ec";

/** Unique ids for one SVG's patterns (several drawings share the page). */
export function useInkIds() {
  const raw = useId().replace(/:/g, "");
  return { dots: `${raw}-dots`, light: `${raw}-light`, hatch: `${raw}-hatch`, fine: `${raw}-fine`, id: raw };
}

/** Halftone and hatch patterns. Put once inside each <svg>. */
export function InkDefs({ ids }) {
  return (
    <defs>
      <pattern id={ids.dots} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <circle cx="3.5" cy="3.5" r="1.7" fill={INK} />
      </pattern>
      <pattern id={ids.fine} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <circle cx="2.5" cy="2.5" r="1" fill={INK} />
      </pattern>
      <pattern id={ids.light} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <circle cx="3.5" cy="3.5" r="1.5" fill="#ffffff" />
      </pattern>
      <pattern id={ids.hatch} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="7" stroke={INK} strokeWidth="1.6" />
      </pattern>
    </defs>
  );
}

const parse = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** `a` moved `t` of the way to `b` (hex colours). */
export function mix(a, b, t) {
  const pa = parse(a);
  const pb = parse(b);
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}
export const shade = (c, t = 0.3) => mix(c, "#1a1030", t);
export const tint = (c, t = 0.3) => mix(c, "#ffffff", t);

/** Outline props: the heavy outer ink line, or a lighter inner one. */
export const ink = (w = 4.5) => ({ stroke: INK, strokeWidth: w, strokeLinejoin: "round", strokeLinecap: "round" });

/**
 * A character's mood for a line, from the words: shouted (capitals), a
 * question or trailing off, an exclamation — or their usual face.
 */
export function moodFor(text = "", usual = "calm") {
  const letters = text.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 3 && letters.replace(/[^A-Z]/g, "").length / letters.length > 0.6) return "shout";
  if (/\?\s*$|…\s*$|\.\.\.\s*$/.test(text)) return usual === "angry" ? "angry" : "worried";
  if (/!/.test(text)) return usual === "calm" ? "happy" : usual;
  return usual;
}
