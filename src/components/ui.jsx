import React, { useEffect, useId } from "react";
import { Link } from "react-router-dom";
import { FEATURES, levelProgress } from "../scripts/journey";
import { useProfile } from "../state/ProfileContext";
import Icon from "./Icon";
import useDocumentTitle from "../hooks/useDocumentTitle";

// Shared UI kit: flat buttons, hairline panels, bottom-sheet modals.
// Mobile first: every control is at least a 40–44px touch target on phones.
// One primary action per screen, in paper; everything else recedes.

const VARIANTS = {
  primary: "bg-slate-100 text-slate-950 hover:bg-white",
  secondary: "bg-slate-800 text-slate-100 ring-1 ring-inset ring-white/[.06] hover:bg-slate-700",
  danger: "bg-rose-500 text-white hover:bg-rose-400",
  ghost: "bg-transparent text-slate-300 hover:bg-slate-800 hover:text-slate-100",
};

const SIZES = {
  sm: "min-h-[40px] px-3 py-2 text-[0.8rem] sm:min-h-0 sm:py-1.5",
  md: "min-h-[44px] px-4 py-2.5 text-sm sm:min-h-0 sm:py-2",
  lg: "min-h-[52px] px-6 py-3 text-base",
};

/** The button look, for links and other elements that act as buttons. */
export function buttonClass(variant = "secondary", size = "md", className = "") {
  return `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[0.7rem] font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

export function Button({ variant, size, className, type = "button", ...props }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/** A flat panel. `gold` raises it a step (selected, featured). */
export function Panel({ as: Tag = "section", gold = false, className = "", children, ...props }) {
  return (
    <Tag className={`ec-panel ${gold ? "ec-panel-gold" : ""} ${className}`} {...props}>
      {children}
    </Tag>
  );
}

/** Section heading with an optional icon and right-hand slot. */
export function SectionTitle({ icon, children, right, className = "" }) {
  return (
    <div className={`mb-3 flex items-center justify-between gap-3 ${className}`}>
      <h2 className="ec-title flex items-center gap-2 text-sm text-slate-100 sm:text-base">
        {icon && <Icon name={icon} className="text-slate-400" />}
        {children}
      </h2>
      {right}
    </div>
  );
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
      className={`tabular inline-flex h-8 items-center gap-1.5 rounded-full bg-slate-800 px-3 font-display text-[0.8rem] font-semibold text-slate-100 ${className}`}
      title="Shards: earned from matches, spent on packs, crafting and upgrades"
    >
      <Icon name="shard" className="text-cyan-400" /> {amount ?? profile.shards}
    </span>
  );
}

/** Level number in a brass disc. */
export function LevelBadge({ level, className = "" }) {
  return (
    <span
      className={`tabular inline-flex h-8 min-w-[2rem] items-center justify-center rounded-full bg-amber-400 px-1.5 font-display text-[0.8rem] font-bold text-slate-950 ${className}`}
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
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-amber-400 transition-all duration-700"
          style={{ width: `${Math.round(p.progress * 100)}%` }}
        />
      </div>
      {showText && (
        <div className="tabular mt-1 text-xs text-slate-400">
          {p.maxed ? "Max level" : `${p.xpIntoLevel} / ${p.xpForNext} XP to level ${p.level + 1}`}
        </div>
      )}
    </div>
  );
}

const FEATURE_ICON = { deckBuilder: "deck", packs: "pack", crafting: "anvil" };

/** Shown in place of a feature the player hasn't unlocked yet. */
export function LockedNotice({ feature }) {
  const f = FEATURES[feature];
  return (
    <Panel gold className="mx-auto mt-6 max-w-md p-6 text-center sm:mt-10 sm:p-8">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-2xl text-slate-300">
        <Icon name="lock" />
      </div>
      <h2 className="ec-title mt-4 text-lg text-slate-100">
        <Icon name={FEATURE_ICON[feature] ?? "lock"} /> {f.name} unlocks at level {f.level}
      </h2>
      <p className="mt-2 text-slate-400">{f.description} Win duels to earn XP and level up.</p>
      <div className="mt-5 grid gap-2 sm:flex sm:justify-center">
        <ButtonLink to="/play" variant="primary">
          <Icon name="swords" /> Find a duel
        </ButtonLink>
        <ButtonLink to="/journey">
          <Icon name="map" /> Journey
        </ButtonLink>
      </div>
    </Panel>
  );
}

/** Page frame used by every menu screen: a header with a back link, then the content. */
export function Screen({ title, back = "/", backLabel = "Menu", actions, children, wide = false }) {
  useDocumentTitle(typeof title === "string" ? title : null);
  return (
    <div className="min-h-[100dvh] text-slate-100">
      <header className="sticky top-0 z-10 border-b border-white/[.06] bg-slate-950/85 pt-safe-t backdrop-blur-md">
        <div
          className={`mx-auto flex h-14 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4 ${
            wide ? "max-w-7xl" : "max-w-5xl"
          }`}
        >
          <div className="flex min-w-0 items-center gap-1 sm:gap-3">
            {back && (
              <Link
                to={back}
                className="flex h-10 shrink-0 items-center gap-1 rounded-[0.7rem] px-2 text-slate-400 hover:bg-slate-800 hover:text-slate-100 active:bg-slate-800"
                aria-label={`← ${backLabel}`}
              >
                <Icon name="back" size="1.2rem" />
                <span className="hidden text-sm font-medium sm:inline">{backLabel}</span>
              </Link>
            )}
            <h1 className="ec-title truncate text-[0.95rem] text-slate-100 phone:text-base sm:text-lg">{title}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <HeaderLevel />
            <ShardBadge />
          </div>
        </div>
      </header>
      <main
        className={`mx-auto px-3 py-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:px-4 sm:py-6 ${wide ? "max-w-7xl" : "max-w-5xl"}`}
      >
        {children}
      </main>
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide = false, xwide = false }) {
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
      className="modal-backdrop fixed inset-0 z-30 flex items-end justify-center bg-black/70 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`modal-sheet ec-panel max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-b-none px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 text-slate-100 sm:max-h-[90vh] sm:rounded-2xl sm:p-6 ${
          xwide ? "sm:max-w-5xl" : wide ? "sm:max-w-3xl" : "sm:max-w-md"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-700 sm:hidden" aria-hidden="true" />
        <h2 id={titleId} className="ec-title mb-5 text-center text-lg text-slate-100 sm:text-xl">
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
      className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[0.8rem] font-medium transition-colors sm:min-h-[32px] ${
        active ? "bg-slate-100 text-slate-950" : "bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-slate-100"
      }`}
    >
      {children}
    </button>
  );
}

export function StatTile({ label, value, hint, icon }) {
  return (
    <Panel className="p-3 sm:p-4">
      <div className="ec-label flex items-center gap-1.5">
        {icon && <Icon name={icon} className="text-slate-500" />}
        {label}
      </div>
      <div className="tabular mt-1.5 font-display text-xl font-semibold text-slate-100 sm:text-2xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </Panel>
  );
}

/** Element icon in its element colour. */
const ELEMENT_COLOR = { Fire: "text-fire-500", Water: "text-water-400", Earth: "text-earth-500", Air: "text-air-400", Neutral: "text-slate-300" };
/** Decorative by default; pass `titled` when the icon stands alone without its name next to it. */
export function ElementIcon({ element, className = "", titled = false }) {
  return (
    <Icon
      name={element ? element.toLowerCase() : "neutral"}
      className={`${ELEMENT_COLOR[element] ?? ""} ${className}`}
      title={titled ? element : undefined}
    />
  );
}
