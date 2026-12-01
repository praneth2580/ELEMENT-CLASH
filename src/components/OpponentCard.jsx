import React from "react";
import { ELEMENT_ICONS } from "../scripts/rules";
import Portrait from "./Portrait";

const TIER_STARS = (tier) => "★".repeat(Math.min(tier, 7));

/** Small opponent tile: portrait, name, title, lock / defeated state. */
export default function OpponentCard({ opponent, locked, defeated, selected, onClick, compact = false }) {
  const content = (
    <>
      <div className="relative">
        <Portrait portrait={opponent.portrait} size={compact ? 56 : 80} title={opponent.name} dim={locked} />
        {defeated && (
          <span className="absolute -bottom-1 -right-1 rounded-full bg-emerald-500 px-1.5 text-xs font-bold text-slate-950" title="Defeated">
            ✓
          </span>
        )}
        {locked && <span className="absolute inset-0 flex items-center justify-center text-2xl">🔒</span>}
      </div>
      <div className="min-w-0 text-left">
        <div className={`truncate font-bold ${locked ? "text-slate-500" : ""}`}>{locked ? "???" : opponent.name}</div>
        <div className="truncate text-xs text-slate-400">
          {locked ? `Unlocks at level ${opponent.unlockLevel}` : opponent.title}
        </div>
        {!compact && (
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="text-amber-300" title={`Difficulty ${opponent.tier}/7`}>
              {TIER_STARS(opponent.tier)}
            </span>
            {!locked && (
              <span>
                {(opponent.elements.length === 4 ? ["✨"] : opponent.elements.map((e) => ELEMENT_ICONS[e])).join(" ") ||
                  "❓"}
              </span>
            )}
            {opponent.boss && !locked && <span className="rounded bg-rose-700 px-1 font-bold">BOSS</span>}
          </div>
        )}
      </div>
    </>
  );

  const classes = `flex w-full items-center gap-3 rounded-xl border p-3 transition-all ${
    selected
      ? "border-amber-400 bg-amber-400/10 shadow-[0_0_20px_-6px_#f59e0b]"
      : "border-slate-700 bg-slate-900/60 hover:border-slate-500"
  } ${locked ? "cursor-not-allowed opacity-70" : "hover:-translate-y-0.5"}`;

  if (!onClick) return <div className={classes}>{content}</div>;
  return (
    <button type="button" className={classes} onClick={onClick} disabled={locked} aria-pressed={selected}>
      {content}
    </button>
  );
}
