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
          <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-outline bg-emerald-500 text-xs text-white shadow-[inset_0_-2px_0_#2f9a06] [&_svg]:drop-shadow-[0_1.5px_0_#0b1b45]" title="Defeated">
            <Icon name="check" />
          </span>
        )}
        {locked && (
          <span className="absolute inset-0 flex items-center justify-center text-2xl text-white drop-shadow-[0_2px_0_#0b1b45]">
            <Icon name="lock" />
          </span>
        )}
      </div>
      <div className="min-w-0 text-left">
        <div className={`ec-title truncate text-base ${locked ? "text-slate-400" : "text-white"}`}>{locked ? "???" : opponent.name}</div>
        <div className={`truncate text-xs font-extrabold ${selected ? "text-white/85" : "text-slate-400"}`}>{locked ? `Unlocks at level ${opponent.unlockLevel}` : opponent.title}</div>
        {!locked && opponent.generated && (
          <div className={`truncate text-[11px] font-extrabold ${selected ? "text-white/75" : "text-slate-400"}`}>
            Lv {opponent.unlockLevel} · {opponent.regionName.replace(/^The /, "")}
          </div>
        )}
        {!compact && (
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="flex text-amber-400 drop-shadow-[0_1.5px_0_#0b1b45]" title={`Difficulty ${opponent.tier}/7`}>
              {Array.from({ length: Math.min(opponent.tier, 7) }, (_, i) => (
                <Icon key={i} name="star" />
              ))}
            </span>
            {!locked && (
              <span className="flex gap-0.5">
                {opponent.elements.length === 4 ? <Icon name="sparkle" /> : opponent.elements.map((e) => <ElementIcon key={e} element={e} titled />)}
              </span>
            )}
            {opponent.boss && !locked && <span className="ec-tag !bg-rose-500 !text-white">Boss</span>}
          </div>
        )}
      </div>
    </>
  );

  const classes = `flex h-full w-full items-center gap-3 rounded-[1.25rem] border-[3px] border-outline p-2.5 transition-[transform,background-color] sm:p-3 ${
    selected
      ? "bg-[#1f86ff] shadow-[inset_0_-5px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.3),0_4px_0_#0b1b45]"
      : "bg-slate-900 shadow-[inset_0_3px_0_rgba(255,255,255,.09),inset_0_-4px_0_rgba(0,0,0,.18),0_4px_0_rgba(11,27,69,.55)] hover:bg-slate-800"
  } ${locked ? "cursor-not-allowed opacity-60" : "active:translate-y-[3px]"}`;

  if (!onClick) return <div className={classes}>{content}</div>;
  return (
    <button type="button" className={classes} onClick={onClick} disabled={locked} aria-pressed={selected}>
      {content}
    </button>
  );
}
