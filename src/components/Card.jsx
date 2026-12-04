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

/** The back of a card (AI hand, deck piles): engraved steel with the four-element sigil. */
export function CardBack({ size = "xs", className = "" }) {
  return (
    <div className={`card card-back size-${size} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 150" className="card-back-svg">
        <defs>
          <linearGradient id="cb-metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f4dc8f" />
            <stop offset="0.35" stopColor="#94701f" />
            <stop offset="0.6" stopColor="#e2c46c" />
            <stop offset="1" stopColor="#4d3a12" />
          </linearGradient>
          <radialGradient id="cb-core" cx="0.5" cy="0.5" r="0.6">
            <stop offset="0" stopColor="#2c313c" />
            <stop offset="1" stopColor="#090b10" />
          </radialGradient>
          <pattern id="cb-weave" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#0e1117" />
            <path d="M0 0 H6" stroke="#1c2029" strokeWidth="1.2" />
          </pattern>
        </defs>
        <rect width="100" height="150" rx="8" fill="url(#cb-metal)" />
        <rect x="3.5" y="3.5" width="93" height="143" rx="6" fill="#000" />
        <rect x="5" y="5" width="90" height="140" rx="5" fill="url(#cb-weave)" />
        <rect x="9" y="9" width="82" height="132" rx="3" fill="none" stroke="#b98e32" strokeOpacity="0.55" strokeWidth="0.8" />
        <g transform="translate(50 75)">
          <circle r="30" fill="url(#cb-core)" stroke="url(#cb-metal)" strokeWidth="2.2" />
          <circle r="24" fill="none" stroke="#b98e32" strokeOpacity="0.6" strokeWidth="0.6" strokeDasharray="2 2" />
          <polygon points="0,-20 20,0 0,20 -20,0" fill="none" stroke="url(#cb-metal)" strokeWidth="1.6" />
          <circle cx="0" cy="-20" r="3.4" fill="#e8682a" stroke="#000" strokeWidth="0.6" />
          <circle cx="20" cy="0" r="3.4" fill="#2aa3d6" stroke="#000" strokeWidth="0.6" />
          <circle cx="0" cy="20" r="3.4" fill="#9bc24a" stroke="#000" strokeWidth="0.6" />
          <circle cx="-20" cy="0" r="3.4" fill="#d8e6ee" stroke="#000" strokeWidth="0.6" />
          <text y="3.6" textAnchor="middle" fontSize="10" fontFamily="Cinzel, Georgia, serif" fontWeight="700" fill="#e2c46c">
            EC
          </text>
        </g>
        <path d="M50 14 l4 6 -4 6 -4 -6Z M50 124 l4 6 -4 6 -4 -6Z" fill="#b98e32" />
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
