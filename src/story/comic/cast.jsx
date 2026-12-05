// The story's cast as comic figures: CastFigure draws a character by id in a
// mood, as a bust (for scenes) or a head (for portraits).

import React from "react";
import { InkDefs, useInkIds } from "./ink";
import { Mara, Nyx, Pip, Player, Sel, Zephyra } from "./humans";
import { Brakk, Ignis, Sovereign } from "./creatures";

/** id → { draw, usual mood }. */
export const CAST = {
  pip: { draw: Pip, usual: "happy" },
  mara: { draw: Mara, usual: "calm" },
  sel: { draw: Sel, usual: "calm" },
  zephyra: { draw: Zephyra, usual: "smirk" },
  nyx: { draw: Nyx, usual: "calm" },
  brakk: { draw: Brakk, usual: "angry" },
  ignis: { draw: Ignis, usual: "calm" },
  sovereign: { draw: Sovereign, usual: "calm" },
  player: { draw: Player, usual: "calm" },
};

export const hasComicArt = (id) => Boolean(CAST[id]);
export const MOODS = ["calm", "happy", "angry", "worried", "shout", "smirk"];

const CROPS = { bust: "0 0 300 360", head: "50 20 200 200" };

/** The drawing itself (an SVG <g> in the 300 × 360 bust space), for embedding in another SVG. */
export function CastDrawing({ id, mood, ids }) {
  const who = CAST[id];
  if (!who) return null;
  const Draw = who.draw;
  return <Draw mood={mood ?? who.usual} ids={ids} />;
}

/** A character drawn in ink. `crop`: "bust" (head and shoulders) or "head". */
export function CastFigure({ id, mood, crop = "bust", className = "", title }) {
  const ids = useInkIds();
  const who = CAST[id];
  if (!who) return null;
  const Draw = who.draw;
  return (
    <svg viewBox={CROPS[crop] ?? CROPS.bust} className={className} role="img" aria-label={title ?? id} overflow="visible">
      <InkDefs ids={ids} />
      <Draw mood={mood ?? who.usual} ids={ids} />
    </svg>
  );
}
