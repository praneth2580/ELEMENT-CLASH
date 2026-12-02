import React, { useEffect, useId } from "react";
import { Link, NavLink } from "react-router-dom";
import { FEATURES, levelProgress } from "../scripts/journey";
import { useProfile } from "../state/ProfileContext";
import Icon from "./Icon";

// Shared UI kit: metal-plate buttons, engraved panels, bottom-sheet modals.
// Mobile first: every control is at least a 40–44px touch target on phones.

const VARIANTS = {
  primary:
    "border border-amber-200/70 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-slate-950 shadow-[inset_0_1px_0_rgba(255,255,255,.55),0_2px_0_#33270d,0_6px_16px_-6px_rgba(212,171,74,.6)] hover:from-amber-200 hover:to-amber-500",
  secondary:
    "border border-slate-600 bg-gradient-to-b from-slate-700 to-slate-800 text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,.08),0_2px_0_#000] hover:border-amber-500/60 hover:from-slate-600",
  danger:
    "border border-rose-400/50 bg-gradient-to-b from-rose-600 to-rose-800 text-rose-50 shadow-[inset_0_1px_0_rgba(255,255,255,.2),0_2px_0_#000] hover:from-rose-500",
  ghost: "border border-transparent bg-transparent text-slate-300 hover:border-slate-700 hover:bg-slate-800/60",
};

const SIZES = {
  sm: "min-h-[40px] px-2.5 py-2 text-[0.74rem] tracking-[0.04em] sm:min-h-0 sm:px-3 sm:py-1.5 sm:tracking-[0.08em]",
  md: "min-h-[44px] px-4 py-2.5 text-sm tracking-[0.08em] sm:min-h-0 sm:py-2",
  lg: "min-h-[52px] px-6 py-3 text-base tracking-[0.1em]",
};

function buttonClass(variant = "secondary", size = "md", className = "") {
  return `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md font-display font-bold uppercase transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-40 disabled:saturate-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

export function Button({ variant, size, className, type = "button", ...props }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/** Engraved panel. `gold` highlights it. */
export function Panel({ as: Tag = "section", gold = false, className = "", children, ...props }) {
  return (
    <Tag className={`ec-panel ${gold ? "ec-panel-gold" : ""} ${className}`} {...props}>
      {children}
    </Tag>
  );
}

/** Small-caps section heading with an optional icon and right-hand slot. */
export function SectionTitle({ icon, children, right, className = "" }) {
  return (
    <div className={`mb-3 flex items-center justify-between gap-3 ${className}`}>
      <h2 className="ec-title flex items-center gap-2 text-sm text-amber-200 sm:text-base">
        {icon && <Icon name={icon} className="text-amber-400" />}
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
      className={`inline-flex items-center gap-1.5 rounded border border-cyan-700/60 bg-slate-950/80 px-2.5 py-1 font-display text-sm font-bold text-cyan-200 ${className}`}
      title="Shards: earned from matches, spent on packs, crafting and upgrades"
    >
      <Icon name="shard" className="text-cyan-300" /> {amount ?? profile.shards}
    </span>
  );
}

/** Level number on an engraved gold shield. */
export function LevelBadge({ level, className = "" }) {
  return (
    <span
      className={`inline-flex h-8 min-w-[2rem] items-center justify-center bg-gradient-to-b from-amber-200 via-amber-400 to-amber-700 px-1.5 font-display text-sm font-black text-slate-950 shadow-[0_0_0_1px_#33270d,0_2px_6px_rgba(0,0,0,.6)] [clip-path:polygon(50%_0,100%_14%,100%_70%,50%_100%,0_70%,0_14%)] ${className}`}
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
      <div className="h-2 overflow-hidden rounded-sm border border-slate-700 bg-slate-950 shadow-[inset_0_1px_2px_rgba(0,0,0,.8)]">
        <div
          className="h-full bg-gradient-to-r from-amber-700 via-amber-400 to-amber-200 shadow-[0_0_8px_rgba(212,171,74,.7)] transition-all duration-700"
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

const FEATURE_ICON = { deckBuilder: "deck", packs: "pack", crafting: "anvil" };

/** Shown in place of a feature the player hasn't unlocked yet. */
export function LockedNotice({ feature }) {
  const f = FEATURES[feature];
  return (
    <Panel gold className="mx-auto mt-6 max-w-md p-6 text-center sm:mt-10 sm:p-8">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-amber-500/50 bg-slate-950 text-3xl text-amber-300">
        <Icon name="lock" />
      </div>
      <h2 className="ec-title mt-4 text-lg text-amber-100">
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

const TABS = [
  { to: "/", icon: "home", label: "Home", end: true },
  { to: "/play", icon: "swords", label: "Duel" },
  { to: "/journey", icon: "map", label: "Journey" },
  { to: "/collection", icon: "collection", label: "Cards" },
  { to: "/decks", icon: "deck", label: "Decks" },
];

/** Bottom tab bar for phones (hidden from md up, where the header back link is enough). */
export function TabBar() {
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-amber-500/25 bg-[linear-gradient(180deg,#12151c,#090b10)] pb-safe-b shadow-[0_-8px_24px_rgba(0,0,0,.6)] md:hidden"
    >
      <ul className="mx-auto flex max-w-lg">
        {TABS.map((tab) => (
          <li key={tab.to} className="flex-1">
            <NavLink
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `relative flex h-16 flex-col items-center justify-center gap-1 font-display text-[10px] font-bold uppercase tracking-[0.12em] transition-colors ${
                  isActive ? "text-amber-300" : "text-slate-500 active:text-slate-200"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-x-5 top-0 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />}
                  <Icon name={tab.icon} size="1.45rem" className={isActive ? "drop-shadow-[0_0_6px_rgba(212,171,74,.8)]" : ""} />
                  {tab.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Bottom padding that keeps content clear of the tab bar on phones. */
export const TAB_BAR_SPACE = "pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-8";

/**
 * Page frame used by every menu screen. Top-level screens (back = "/") get the
 * phone tab bar; nested screens (e.g. the deck editor) just get a back link.
 */
export function Screen({ title, back = "/", backLabel = "Menu", actions, children, wide = false, tabs }) {
  const showTabs = tabs ?? back === "/";
  return (
    <div className="min-h-[100dvh] text-slate-100">
      <header className="sticky top-0 z-10 border-b border-amber-500/20 bg-[linear-gradient(180deg,rgba(18,21,28,.97),rgba(9,11,16,.94))] pt-safe-t shadow-[0_8px_20px_-10px_rgba(0,0,0,.9)] backdrop-blur">
        <div
          className={`mx-auto flex h-14 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4 ${
            wide ? "max-w-7xl" : "max-w-5xl"
          }`}
        >
          <div className="flex min-w-0 items-center gap-1 sm:gap-3">
            {back && (
              <Link
                to={back}
                className="flex h-10 shrink-0 items-center gap-1 rounded-md px-2 text-slate-300 hover:bg-slate-800 hover:text-amber-200 active:bg-slate-800"
                aria-label={`← ${backLabel}`}
              >
                <Icon name="back" size="1.2rem" />
                <span className="hidden font-display text-xs font-bold uppercase tracking-[0.12em] sm:inline">{backLabel}</span>
              </Link>
            )}
            <h1 className="ec-title truncate text-sm text-amber-100 phone:text-base sm:text-lg">{title}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {actions}
            <HeaderLevel />
            <ShardBadge />
          </div>
        </div>
        <div className="h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />
      </header>
      <main
        className={`mx-auto px-3 py-4 sm:px-4 sm:py-6 ${wide ? "max-w-7xl" : "max-w-5xl"} ${
          showTabs ? TAB_BAR_SPACE : "pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
        }`}
      >
        {children}
      </main>
      {showTabs && <TabBar />}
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
      className="modal-backdrop fixed inset-0 z-30 flex items-end justify-center bg-black/75 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`modal-sheet ec-panel ec-panel-gold max-h-[88dvh] w-full overflow-y-auto overscroll-contain rounded-b-none px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 text-slate-100 sm:max-h-[90vh] sm:rounded-lg sm:p-6 ${
          xwide ? "sm:max-w-5xl" : wide ? "sm:max-w-3xl" : "sm:max-w-md"
        }`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-600 sm:hidden" aria-hidden="true" />
        <h2 id={titleId} className="ec-title mb-1 text-center text-lg text-amber-100 sm:text-xl">
          {title}
        </h2>
        <div className="ec-divider mx-auto mb-5 w-2/3" />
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
      className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded border px-3 py-1 text-[0.8rem] font-semibold transition-colors sm:min-h-0 ${
        active
          ? "border-amber-400/80 bg-amber-400/15 text-amber-100 shadow-[inset_0_0_8px_rgba(212,171,74,.25)]"
          : "border-slate-700 bg-slate-950/50 text-slate-300 hover:border-slate-500"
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
      <div className="mt-1 font-display text-xl font-bold text-amber-50 sm:text-2xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </Panel>
  );
}

/** Element icon in its element colour. */
const ELEMENT_COLOR = { Fire: "text-orange-400", Water: "text-sky-300", Earth: "text-lime-400", Air: "text-cyan-200", Neutral: "text-stone-300" };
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
