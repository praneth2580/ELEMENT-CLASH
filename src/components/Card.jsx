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

/** The back of a card (AI hand, deck piles): navy with a heavy outline, a
 *  diamond lattice, and the four-element pinwheel on a bright hexagon. */
export function CardBack({ size = "xs", className = "" }) {
  return (
    <div className={`card card-back size-${size} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 150" className="card-back-svg">
        <defs>
          <pattern id="ec-back-lattice" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="12" height="12" fill="#15306a" />
            <rect width="6" height="6" fill="#1a3876" />
          </pattern>
        </defs>
        {/* heavy outline, navy body, inner bevel */}
        <rect x="0" y="0" width="100" height="150" rx="9" fill="#0b1b45" />
        <rect x="4" y="4" width="92" height="142" rx="6" fill="url(#ec-back-lattice)" />
        <rect x="4" y="4" width="92" height="142" rx="6" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="2" />
        <rect x="9" y="9" width="82" height="132" rx="4" fill="none" stroke="#0b1b45" strokeWidth="2.5" />
        {/* the emblem: a bright blue hexagon with a lip, holding the pinwheel */}
        <g transform="translate(50 75)">
          <polygon points="0,-31 27,-15.5 27,15.5 0,31 -27,15.5 -27,-15.5" fill="#0b1b45" stroke="#0b1b45" strokeWidth="6" strokeLinejoin="round" />
          <polygon points="0,-27 23.4,-13.5 23.4,13.5 0,27 -23.4,13.5 -23.4,-13.5" fill="#0b58c2" />
          <polygon points="0,-27 23.4,-13.5 23.4,10 0,23.5 -23.4,10 -23.4,-13.5" fill="#1f86ff" />
          <path d="M-23.4,-13.5 L0,-27 L23.4,-13.5 L19.5,-11.2 L0,-22.5 L-19.5,-11.2 Z" fill="#fff" fillOpacity="0.3" />
          <g transform="translate(0 -1.5) scale(0.068) translate(-256 -256)" stroke="#0b1b45" strokeWidth="26" strokeLinejoin="round">
            <path d="M250 70 L250 250 A180 180 0 0 1 70 70 Z" fill="#ff6a1a" />
            <path d="M442 250 L262 250 A180 180 0 0 1 442 70 Z" fill="#3dd8f5" />
            <path d="M262 442 L262 262 A180 180 0 0 1 442 442 Z" fill="#fac602" />
            <path d="M70 262 L250 262 A180 180 0 0 1 70 442 Z" fill="#53ce17" />
          </g>
        </g>
        {/* corner pips */}
        <g fill="#fac602" stroke="#0b1b45" strokeWidth="1.6">
          <circle cx="16" cy="16" r="3.2" />
          <circle cx="84" cy="16" r="3.2" />
          <circle cx="16" cy="134" r="3.2" />
          <circle cx="84" cy="134" r="3.2" />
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
