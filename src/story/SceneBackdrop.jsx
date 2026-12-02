import React, { useId, useMemo } from "react";
import { hashString, seededRandom } from "../cards/rendering/CardArtwork";
import { Grade } from "../cards/rendering/sceneKit";
import { buildScene } from "../cards/rendering/scenes";

/**
 * A full painted landscape for a story scene, built from the same scene kit
 * as the card art: the element sets the place, the seed varies it.
 */
export default function SceneBackdrop({ element = "Neutral", seed = "story", className = "" }) {
  const uid = useId().replace(/:/g, "");
  const scene = useMemo(() => buildScene(element, seededRandom(hashString(seed)), `${uid}-bd`), [element, seed, uid]);
  return (
    <svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      {scene.back}
      {scene.front}
      <Grade id={`${uid}-g`} pal={scene.pal} r={seededRandom(hashString(`${seed}-grade`))} />
    </svg>
  );
}
