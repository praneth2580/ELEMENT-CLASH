import React, { useMemo } from "react";
import { hashString, seededRandom } from "../cards/rendering/CardArtwork";
import { PosterField } from "../cards/rendering/poster";

/**
 * A story scene's backdrop: the same flat element poster as the card art —
 * the element sets the colour and motif, the seed varies it.
 */
export default function SceneBackdrop({ element = "Neutral", seed = "story", className = "" }) {
  const field = useMemo(() => <PosterField element={element} r={seededRandom(hashString(seed))} />, [element, seed]);
  return (
    <svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      {field}
    </svg>
  );
}
