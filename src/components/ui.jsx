import React, { useEffect, useId } from "react";
import { Link } from "react-router-dom";
import { FEATURES, levelProgress } from "../scripts/journey";
import { useProfile } from "../state/ProfileContext";
import Icon from "./Icon";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { sfx } from "../audio/sfx";

// Shared UI kit: chunky 3D buttons (see .ec-btn in index.css), outlined
// navy panels, bottom-sheet modals. Mobile first: every control is at least a
// 40–44px touch target on phones.
//   primary = yellow (the main action) · secondary = blue · success = green
//   danger = red · neutral = slate-purple · ghost = quiet navy

const VARIANTS = {
  primary: "ec-btn-yellow",
  secondary: "ec-btn-blue",
  success: "ec-btn-green",
  danger: "ec-btn-red",
  neutral: "ec-btn-slate",
  violet: "ec-btn-violet",
  ghost: "ec-btn-ghost",
};

const SIZES = {
  sm: "min-h-[40px] px-3 py-1.5 text-[0.85rem] sm:min-h-[36px]",
  md: "min-h-[46px] px-4 py-2 text-[0.95rem]",
  lg: "min-h-[56px] px-6 py-2.5 text-lg",
};

/** The button look, for links and other elements that act as buttons. */
export function buttonClass(variant = "secondary", size = "md", className = "") {
  return `ec-btn ${VARIANTS[variant] ?? VARIANTS.secondary} ${SIZES[size]} ${className}`;
}

export function Button({ variant, size, className, type = "button", ...props }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/** An outlined navy panel. `gold` brightens it with a light rim (selected, featured). */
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
      <h2 className="ec-title flex items-center gap-2 text-base sm:text-lg">
        {icon && <Icon name={icon} className="text-amber-400 drop-shadow-[0_2px_0_#0b1b45]" />}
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
      className={`tabular relative ml-3 inline-flex h-8 items-center rounded-full border-[3px] border-outline bg-slate-950 pl-6 pr-3 font-display text-[0.95rem] text-white ${className}`}
      title="Shards: earned from matches, spent on packs, crafting and upgrades"
    >
      <span className="absolute -left-3.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-[1.7rem] text-cyan-300 drop-shadow-[0_2px_0_#0b1b45]">
        <Icon name="shard" strokeWidth={2.4} />
      </span>
      {amount ?? profile.shards}
    </span>
  );
}

/** Level number on a blue hexagon with a dark rim. */
export function LevelBadge({ level, className = "" }) {
  return (
    <span className={`ec-hex inline-flex h-9 min-w-[2.4rem] items-stretch bg-outline p-[3px] ${className}`} title={`Level ${level}`}>
      <span className="ec-hex tabular flex flex-1 items-center justify-center bg-[#1f86ff] px-1.5 font-display text-[0.95rem] text-white shadow-[inset_0_-4px_0_#0b58c2,inset_0_3px_0_rgba(255,255,255,.35)]">
        {level}
      </span>
    </span>
  );
}

/** XP progress bar for the current level. */
export function XpBar({ xp, className = "", showText = true }) {
  const p = levelProgress(xp);
  return (
    <div className={className}>
      <div className="h-4 overflow-hidden rounded-full border-[3px] border-outline bg-slate-950">
        <div
          className="h-full rounded-full bg-amber-400 shadow-[inset_0_-3px_0_#d48a00,inset_0_2px_0_rgba(255,255,255,.45)] transition-all duration-700"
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
      <div className="ec-hex mx-auto flex h-16 w-[4.5rem] items-center justify-center bg-slate-950 text-3xl text-amber-400">
        <Icon name="lock" />
      </div>
      <h2 className="ec-title mt-4 text-xl">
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
      <header className="sticky top-0 z-10 border-b-[3px] border-outline bg-slate-900/95 pt-safe-t shadow-[inset_0_-4px_0_rgba(0,0,0,.18)] backdrop-blur-md">
        <div
          className={`mx-auto flex h-14 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4 ${
            wide ? "max-w-7xl" : "max-w-5xl"
          }`}
        >
          <div className="flex min-w-0 items-center gap-1 sm:gap-3">
            {back && (
              <Link
                to={back}
                className={buttonClass("neutral", "sm", "!min-h-[40px] !px-2.5")}
                aria-label={`← ${backLabel}`}
              >
                <Icon name="back" size="1.15rem" strokeWidth={3} />
                <span className="hidden sm:inline">{backLabel}</span>
              </Link>
            )}
            <h1 className="ec-title truncate py-1 text-lg phone:text-xl sm:text-2xl">{title}</h1>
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

  // A soft swoosh as the sheet comes in and goes out.
  useEffect(() => {
    if (!open) return undefined;
    sfx("modalOpen");
    return () => sfx("modalClose");
  }, [open]);

  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="modal-backdrop fixed inset-0 z-30 flex items-end justify-center bg-[#071233]/80 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`modal-sheet ec-panel max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-b-none px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 text-slate-100 sm:max-h-[90vh] sm:rounded-[1.4rem] sm:p-6 ${
          xwide ? "sm:max-w-5xl" : wide ? "sm:max-w-3xl" : "sm:max-w-md"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-950 sm:hidden" aria-hidden="true" />
        <h2 id={titleId} className="ec-title mb-5 text-center text-2xl sm:text-3xl">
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
      className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-[3px] border-outline px-3 py-0.5 text-[0.85rem] font-extrabold transition-[background-color,transform] active:translate-y-px sm:min-h-[34px] ${
        active
          ? "bg-[#1f86ff] text-white shadow-[inset_0_-3px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.3)]"
          : "bg-slate-950 text-slate-300 hover:text-white"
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
        {icon && <Icon name={icon} className="text-amber-400" />}
        {label}
      </div>
      <div className="tabular mt-1.5 font-display text-2xl text-white sm:text-3xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </Panel>
  );
}

/** Element icon in its element colour. */
const ELEMENT_COLOR = { Fire: "text-fire-400", Water: "text-water-300", Earth: "text-earth-400", Air: "text-air-300", Neutral: "text-slate-200" };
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
