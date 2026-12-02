import React from "react";
import Icon from "./Icon";
import Portrait from "./Portrait";
import { ElementIcon } from "./ui";

/** Small opponent tile: portrait, name, title, lock / defeated state. */
export default function OpponentCard({ opponent, locked, defeated, selected, onClick, compact = false }) {
  const content = (
    <>
      <div className="relative">
        <Portrait portrait={opponent.portrait} size={compact ? 56 : 80} title={opponent.name} dim={locked} />
        {defeated && (
          <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-emerald-300 bg-emerald-700 text-xs text-emerald-50" title="Defeated">
            <Icon name="check" />
          </span>
        )}
        {locked && (
          <span className="absolute inset-0 flex items-center justify-center text-xl text-slate-300">
            <Icon name="lock" />
          </span>
        )}
      </div>
      <div className="min-w-0 text-left">
        <div className={`truncate font-display text-sm font-bold ${locked ? "text-slate-500" : "text-amber-50"}`}>{locked ? "???" : opponent.name}</div>
        <div className="truncate text-xs text-slate-400">{locked ? `Unlocks at level ${opponent.unlockLevel}` : opponent.title}</div>
        {!locked && opponent.generated && (
          <div className="truncate text-[10px] uppercase tracking-wider text-slate-500">
            Lv {opponent.unlockLevel} · {opponent.regionName.replace(/^The /, "")}
          </div>
        )}
        {!compact && (
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="flex text-amber-400" title={`Difficulty ${opponent.tier}/7`}>
              {Array.from({ length: Math.min(opponent.tier, 7) }, (_, i) => (
                <Icon key={i} name="star" />
              ))}
            </span>
            {!locked && (
              <span className="flex gap-0.5">
                {opponent.elements.length === 4 ? <Icon name="sparkle" /> : opponent.elements.map((e) => <ElementIcon key={e} element={e} titled />)}
              </span>
            )}
            {opponent.boss && !locked && <span className="ec-tag !border-rose-600 !text-rose-200">Boss</span>}
          </div>
        )}
      </div>
    </>
  );

  const classes = `flex h-full w-full items-center gap-3 rounded-lg border p-2.5 transition-all sm:p-3 ${
    selected
      ? "border-amber-400/80 bg-gradient-to-r from-amber-500/15 to-transparent shadow-[0_0_20px_-6px_rgba(212,171,74,.7)]"
      : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
  } ${locked ? "cursor-not-allowed opacity-60" : "hover:-translate-y-0.5 active:scale-[0.98]"}`;

  if (!onClick) return <div className={classes}>{content}</div>;
  return (
    <button type="button" className={classes} onClick={onClick} disabled={locked} aria-pressed={selected}>
      {content}
    </button>
  );
}
