import React from "react";
import Icon from "../../components/Icon";

// Small arcade-style pieces shared by the collection, card details, upgrades,
// deck builder and workshop screens: segmented tab bars, fat glossy progress
// bars and outlined shard-cost pills.

/** The well a segmented tab bar sits in. */
export const segBarClass = (className = "") =>
  `flex gap-1 rounded-[1.1rem] border-[3px] border-outline bg-slate-950 p-1 shadow-[inset_0_3px_0_rgba(0,0,0,.28)] ${className}`;

/** One tab of a segmented bar: bright blue with a lip when active, quiet navy otherwise. */
export const segTabClass = (active, className = "") =>
  `flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[0.8rem] border-[3px] px-3 py-1 font-display text-[0.95rem] leading-none transition-[background-color,color,transform] duration-150 active:translate-y-px sm:min-h-[38px] ${
    active
      ? "border-outline bg-[#1f86ff] text-white shadow-[inset_0_-4px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.35)]"
      : "border-transparent text-slate-300 hover:bg-slate-900 hover:text-white"
  } ${className}`;

/**
 * A fat, glossy progress bar. `fill` is the bar colour; the darker lip is
 * mixed from it. Children (e.g. "5 / 10") are drawn centred on the bar.
 */
export function GlossBar({ value, max, fill = "#fac602", lip, className = "h-4", children, label }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  const shade = lip ?? `color-mix(in srgb, ${fill} 68%, #0b1b45)`;
  return (
    <div
      className={`relative overflow-hidden rounded-full border-[3px] border-outline bg-slate-950 shadow-[inset_0_3px_0_rgba(0,0,0,.3)] ${className}`}
      role={label ? "progressbar" : undefined}
      aria-label={label}
      aria-valuenow={label ? value : undefined}
      aria-valuemax={label ? max : undefined}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{
          width: `${pct}%`,
          minWidth: value > 0 ? "0.75rem" : 0,
          background: fill,
          boxShadow: `inset 0 -3px 0 ${shade}, inset 0 2px 0 rgba(255,255,255,.45)`,
        }}
      />
      {children != null && (
        <span className="tabular absolute inset-0 flex items-center justify-center font-display text-[0.8rem] leading-none text-white">
          {children}
        </span>
      )}
    </div>
  );
}

/** A shard cost inside a button or row: outlined pill with the shard icon. */
export function ShardCost({ amount, prefix = "", className = "" }) {
  return (
    <span
      className={`tabular inline-flex items-center gap-1 rounded-full border-2 border-outline bg-slate-950/55 py-px pl-1.5 pr-2 font-display text-[0.9em] normal-case leading-tight text-white ${className}`}
    >
      <Icon name="shard" className="text-cyan-300" />
      {prefix}
      {amount}
    </span>
  );
}

/** An outlined Lilita count, e.g. "2 / 3". */
export function CountPill({ children, className = "" }) {
  return (
    <span
      className={`tabular inline-flex h-8 items-center rounded-full border-[3px] border-outline bg-slate-950 px-3 font-display text-[0.95rem] leading-none text-white ${className}`}
    >
      {children}
    </span>
  );
}

/** A small bright icon tile (hexagon) with a white, outlined icon. */
export function HexIcon({ name, color = "#1f86ff", lip, className = "h-9 w-10 text-lg" }) {
  const shade = lip ?? `color-mix(in srgb, ${color} 68%, #0b1b45)`;
  return (
    <span className={`ec-hex inline-flex shrink-0 items-stretch bg-outline p-[3px] ${className}`} aria-hidden="true">
      <span
        className="ec-hex flex flex-1 items-center justify-center text-white"
        style={{ background: color, boxShadow: `inset 0 -4px 0 ${shade}, inset 0 3px 0 rgba(255,255,255,.3)` }}
      >
        <Icon name={name} className="drop-shadow-[0_2px_0_#0b1b45]" />
      </span>
    </span>
  );
}
