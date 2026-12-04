import React, { useMemo } from "react";
import { fromLegacy } from "../cards/core/legacy";
import { getBaseCard } from "../cards/core/registry";
import CardView from "../cards/rendering/CardView";
import "../Card.css";

// Duel-card adapter. The battle screen, deck builder and older pages pass
// the original flat card props ({ id, name, element, type, value, cost,
// special, keyword, rarity, … }); this converts them to a schema v2 definition and
// draws it with the universal renderer. Upgraded cards (values that differ
// from the base card) render with their upgraded numbers.
//
// For any registry card, use <CardView card={definition} /> directly.

/** Short special description, e.g. "17 dmg / 3 turns". */
export function describeSpecial(special) {
  if (!special) return "";
  switch (special.type) {
    case "damage-over-time": {
      const duration = special.duration || 1;
      return `${special.value} dmg / ${duration} turn${duration > 1 ? "s" : ""}`;
    }
    case "buff":
      return `+${special.value} next hit`;
    case "debuff":
      return `Foe −${special.value}`;
    default:
      return `${special.name} ${special.value}`;
  }
}

const Card = ({
  id,
  name,
  element,
  value,
  cost,
  type,
  special,
  keyword,
  rarity,
  board,
  ascended,
  progress,
  size = "md",
  specialReady,
  matchup,
  displayValue,
  count,
  locked,
  badge,
  className = "",
}) => {
  // Ascendant (a rarity above Mythic, only ever in a duel) wears the Mythic frame and more on top.
  const shownRarity = ascended ? "Mythic" : rarity;
  const def = useMemo(() => {
    const base = getBaseCard(id);
    // Board cards (units, gear, relics, fields, traps) draw their own definition, duel rules and all.
    if (board && base?.duel) return ascended ? { ...base, rarity: shownRarity, duel: { ...base.duel, ...board } } : base;
    const record = { id, name, element, type, rarity: shownRarity, value, cost, ...(special ? { special } : {}), ...(keyword ? { keyword } : {}) };
    return fromLegacy(record, base ? { visual: base.visual, collectionNumber: base.collectionNumber } : {});
    // special is an object that may be recreated with the same contents
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, name, element, type, shownRarity, value, cost, Boolean(board), board?.attack, board?.health, Boolean(ascended), special?.type, special?.value, special?.duration, keyword?.type, keyword?.value]);

  return (
    <CardView
      card={def}
      progress={progress}
      size={size}
      specialReady={specialReady}
      matchup={matchup}
      displayValue={displayValue !== value ? displayValue : undefined}
      count={count}
      locked={locked}
      badge={badge ?? (ascended ? `Ascendant ×${+ascended.mult.toFixed(2)}` : undefined)}
      className={`${className} ${ascended ? "cv-ascendant" : ""}`}
    />
  );
};

/** The back of a card (AI hand, deck piles): graphite, with the four-element pinwheel. */
export function CardBack({ size = "xs", className = "" }) {
  return (
    <div className={`card card-back size-${size} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 150" className="card-back-svg">
        <rect x="0.5" y="0.5" width="99" height="149" rx="6" fill="#1d2025" stroke="#33373e" />
        <rect x="6" y="6" width="88" height="138" rx="3.5" fill="none" stroke="#2b2f36" />
        <g transform="translate(50 75) scale(0.11) translate(-256 -256)">
          <path d="M250 70 L250 250 A180 180 0 0 1 70 70 Z" fill="#ff6a3d" />
          <path d="M442 250 L262 250 A180 180 0 0 1 442 70 Z" fill="#7fd8e6" />
          <path d="M262 442 L262 262 A180 180 0 0 1 442 442 Z" fill="#3e8eff" />
          <path d="M70 262 L250 262 A180 180 0 0 1 70 442 Z" fill="#3fb57a" />
        </g>
      </svg>
    </div>
  );
}

// Effects (special, keyword) arrive as fresh objects whenever the duel's state
// is copied; compare what they say, not which object they are.
const sameEffect = (a, b) => a === b || (a?.type === b?.type && a?.value === b?.value && a?.duration === b?.duration && a?.name === b?.name);

/** Re-renders only when something the card shows has changed (a duel re-renders often). */
function sameCard(prev, next) {
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const k of keys) {
    if (k === "special" || k === "keyword") {
      if (!sameEffect(prev[k], next[k])) return false;
    } else if (prev[k] !== next[k]) return false;
  }
  return true;
}

export default React.memo(Card, sameCard);
