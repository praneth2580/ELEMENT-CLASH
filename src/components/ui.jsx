import React, { useEffect, useId } from "react";
import { Link } from "react-router-dom";
import { FEATURES, levelProgress } from "../scripts/journey";
import { useProfile } from "../state/ProfileContext";

const VARIANTS = {
  primary: "bg-amber-500 text-slate-950 hover:bg-amber-400",
  secondary: "bg-slate-700 text-slate-100 hover:bg-slate-600",
  danger: "bg-rose-600 text-white hover:bg-rose-500",
  ghost: "bg-transparent text-slate-300 hover:bg-slate-800",
};

const SIZES = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2",
  lg: "px-6 py-3 text-lg",
};

function buttonClass(variant = "secondary", size = "md", className = "") {
  return `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

export function Button({ variant, size, className, type = "button", ...props }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

function HeaderLevel() {
  const { level } = useProfile();
  return (
    <Link to="/journey" className="hidden sm:inline-flex" title="Your level — open the Journey">
      <LevelBadge level={level} />
    </Link>
  );
}

export function ShardBadge({ amount, className = "" }) {
  const { profile } = useProfile();
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-slate-800 px-3 py-1 text-sm font-semibold text-cyan-200 ${className}`}
      title="Shards: earned from matches, spent on packs and crafting"
    >
      💎 {amount ?? profile.shards}
    </span>
  );
}

/** Level number in a little shield. */
export function LevelBadge({ level, className = "" }) {
  return (
    <span
      className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg bg-gradient-to-b from-amber-300 to-amber-600 px-1.5 text-sm font-black text-slate-950 shadow ${className}`}
      title={`Level ${level}`}
    >
      {level}
    </span>
  );
}

/** XP progress bar for the current level. */
export function XpBar({ xp, className = "", showText = true }) {
  const p = levelProgress(xp);
  return (
    <div className={className}>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-800 ring-1 ring-slate-700">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-700"
          style={{ width: `${Math.round(p.progress * 100)}%` }}
        />
      </div>
      {showText && (
        <div className="mt-1 text-xs text-slate-400">
          {p.maxed ? "Max level" : `${p.xpIntoLevel} / ${p.xpForNext} XP to level ${p.level + 1}`}
        </div>
      )}
    </div>
  );
}

/** Shown in place of a feature the player hasn't unlocked yet. */
export function LockedNotice({ feature }) {
  const f = FEATURES[feature];
  return (
    <div className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-700 bg-slate-900/70 p-8 text-center">
      <div className="text-5xl">🔒</div>
      <h2 className="mt-3 text-xl font-bold">
        {f.icon} {f.name} unlocks at level {f.level}
      </h2>
      <p className="mt-2 text-slate-400">{f.description} Win duels to earn XP and level up.</p>
      <div className="mt-5 flex justify-center gap-2">
        <ButtonLink to="/play" variant="primary">
          ⚔️ Find a duel
        </ButtonLink>
        <ButtonLink to="/journey">🗺️ Journey</ButtonLink>
      </div>
    </div>
  );
}

/** Page frame used by every menu screen. */
export function Screen({ title, back = "/", backLabel = "Menu", actions, children, wide = false }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div
          className={`mx-auto flex items-center justify-between gap-3 px-4 py-3 ${
            wide ? "max-w-7xl" : "max-w-5xl"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            {back && (
              <Link to={back} className="shrink-0 rounded-lg px-2 py-1 text-slate-300 hover:bg-slate-800">
                ← {backLabel}
              </Link>
            )}
            <h1 className="truncate text-xl font-bold">{title}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <HeaderLevel />
            <ShardBadge />
          </div>
        </div>
      </header>
      <main className={`mx-auto px-4 py-6 ${wide ? "max-w-7xl" : "max-w-5xl"}`}>{children}</main>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false }) {
  const titleId = useId();

  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl ${
          wide ? "max-w-3xl" : "max-w-md"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id={titleId} className="mb-4 text-center text-2xl font-bold">
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}

/** Toggle-style chip used for filters. */
export function Chip({ active, onClick, children, title }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3 py-1 text-sm transition-colors ${
        active
          ? "border-amber-400 bg-amber-400/15 text-amber-200"
          : "border-slate-700 text-slate-300 hover:border-slate-500"
      }`}
    >
      {children}
    </button>
  );
}

export function StatTile({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
      <div className="text-sm text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
