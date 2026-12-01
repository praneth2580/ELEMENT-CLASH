import React from "react";
import { RARITY_COLORS } from "../scripts/cardPool";
import CardArt from "./CardArt";
import "../Card.css";

export const elementIcons = {
  Fire: "🔥",
  Water: "💧",
  Earth: "🌿",
  Air: "🌪️",
};

const typeIcons = {
  Attack: "⚔️",
  Defend: "🛡️",
  Heal: "❤️",
};

export const specialIcons = {
  "damage-over-time": "🔥",
  heal: "❤️",
  buff: "✨",
  debuff: "☠️",
  block: "🛡️",
};

const matchupText = {
  strong: "▲ ×1.5",
  weak: "▼ ×0.75",
};

/** Short special description, e.g. "17 dmg / 3 rds". */
export function describeSpecial(special) {
  if (!special) return "";
  switch (special.type) {
    case "damage-over-time": {
      const duration = special.duration || 1;
      return `${special.value} dmg / ${duration} rd${duration > 1 ? "s" : ""}`;
    }
    case "buff":
      return `+${special.value} next hit`;
    case "debuff":
      return `Foe −${special.value}`;
    default:
      return `${special.name} ${special.value}`;
  }
}

/** Full sentence for the card text box. */
function specialSentence(special) {
  switch (special.type) {
    case "damage-over-time": {
      const d = special.duration || 1;
      return `Burn the foe for ${special.value} damage over ${d} round${d > 1 ? "s" : ""}.`;
    }
    case "heal":
      return `Heal ${special.value} more HP.`;
    case "block":
      return `Block ${special.value} damage from the next hit.`;
    case "buff":
      return `Your next attack deals +${special.value}.`;
    case "debuff":
      return `Foe's next attack deals −${special.value}.`;
    default:
      return special.name;
  }
}

const mainSentence = {
  Attack: (v) => `Deal ${v} damage.`,
  Defend: (v) => `Gain ${v} shield.`,
  Heal: (v) => `Restore ${v} HP.`,
};

/**
 * A playing card. Sizes: "lg" | "md" (default) | "sm" | "xs" — everything
 * inside is measured in em, so the whole card scales with its font size.
 */
const Card = ({
  id,
  name,
  element,
  value,
  cost,
  type,
  special,
  rarity,
  size = "md",
  specialReady,
  matchup, // "strong" | "weak" | "neutral" vs the opponent's stance
  displayValue, // e.g. the real damage after buffs and elemental advantage
  count, // e.g. "2/3" copies — shown as a badge
  locked, // not owned: greyed out
  badge, // short label in the top-left corner, e.g. "NEW"
  className = "",
}) => {
  const shownValue = displayValue ?? value;
  const classes = [
    "card",
    `size-${size}`,
    `el-${element.toLowerCase()}`,
    `r-${rarity.toLowerCase()}`,
    specialReady && "special-ready",
    locked && "locked",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} style={{ "--rarity": RARITY_COLORS[rarity] }}>
      <div className="card-inner">
        <div className="card-art">
          <CardArt id={id} element={element} type={type} rarity={rarity} />
        </div>

        <div className="card-cost" title={`Special costs ${cost} aura`}>
          {cost}
        </div>
        <div className="card-gem" title={rarity} />

        <div className="card-title">{name}</div>
        <div className="card-meta">
          <span>
            {typeIcons[type]} {type}
          </span>
          <span className="card-rarity">{rarity}</span>
        </div>

        <div className="card-text">
          <p>{mainSentence[type]?.(shownValue)}</p>
          {special && (
            <p className="card-special">
              <span className="card-special-icon">{specialIcons[special.type]}</span>
              {specialSentence(special)}
            </p>
          )}
        </div>

        <div className="card-value" title={type}>
          <span className="card-value-num">{shownValue}</span>
          {shownValue !== value && <span className="card-value-base">{value}</span>}
        </div>
        <div className="card-element" title={element}>
          {elementIcons[element]}
        </div>
      </div>

      <div className="card-shine" />

      {matchupText[matchup] && <div className={`card-matchup ${matchup}`}>{matchupText[matchup]}</div>}
      {count !== undefined && <div className="card-count">{count}</div>}
      {badge && <div className="card-badge">{badge}</div>}
      {locked && <div className="card-lock">🔒</div>}
    </div>
  );
};

/** The back of a card (AI hand, deck piles). */
export function CardBack({ size = "xs", className = "" }) {
  return (
    <div className={`card card-back size-${size} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 100 150" className="card-back-svg">
        <defs>
          <radialGradient id="cb-glow" cx="0.5" cy="0.5" r="0.6">
            <stop offset="0" stopColor="#a78bfa" stopOpacity="0.55" />
            <stop offset="1" stopColor="#1e1b4b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100" height="150" rx="8" fill="#1e1b4b" />
        <rect x="6" y="6" width="88" height="138" rx="6" fill="none" stroke="#a78bfa" strokeOpacity="0.6" strokeWidth="1.5" />
        <rect x="11" y="11" width="78" height="128" rx="4" fill="url(#cb-glow)" />
        <g transform="translate(50 75)">
          <polygon points="0,-34 34,0 0,34 -34,0" fill="none" stroke="#c4b5fd" strokeWidth="2" />
          <polygon points="0,-22 22,0 0,22 -22,0" fill="#312e81" stroke="#c4b5fd" strokeWidth="1" />
          <circle cx="0" cy="-34" r="5" fill="#f97316" />
          <circle cx="34" cy="0" r="5" fill="#38bdf8" />
          <circle cx="0" cy="34" r="5" fill="#84cc16" />
          <circle cx="-34" cy="0" r="5" fill="#e2e8f0" />
          <text y="5" textAnchor="middle" fontSize="14" fill="#ede9fe" fontWeight="bold">
            EC
          </text>
        </g>
      </svg>
    </div>
  );
}

export default Card;
