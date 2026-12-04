import React from "react";
import Icon from "../../components/Icon";
import { enumLabel } from "../../cards/attributes/registry";

// Small form controls for the workshop, styled to match the game.

/** The chunky chip look (outlined pill, bright blue when active) for option buttons that aren't a plain <Chip>. */
export const chipClass = (active = false, className = "") =>
  `inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-[3px] border-outline px-3 py-0.5 text-[0.85rem] font-extrabold transition-[background-color,color,transform] active:translate-y-px sm:min-h-[34px] ${
    active
      ? "bg-[#1f86ff] text-white shadow-[inset_0_-3px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.3)]"
      : "bg-slate-950 text-slate-300 hover:text-white"
  } ${className}`;

// − / + steppers: small slate 3D buttons.
const stepper = "ec-btn ec-btn-slate w-10 shrink-0 !rounded-[0.8rem] !px-0 text-base";

/** A labelled group. (Not a <label>: clicking the text must not press a stepper button inside.) */
export function Field({ label, hint, children, className = "" }) {
  return (
    <div role="group" aria-label={label} className={`block ${className}`}>
      <span className="ec-label">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs font-bold text-slate-400">{hint}</span>}
    </div>
  );
}

export function Select({ value, onChange, options, labels, ...props }) {
  return (
    <select className="ec-input text-sm" value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props}>
      {options.map((o) => (
        <option key={o} value={o}>
          {labels?.[o] ?? enumLabel(o)}
        </option>
      ))}
    </select>
  );
}

/** Number input with − / + steppers and a range slider. */
export function NumberField({ value, onChange, min, max, step = 1, suffix, ariaLabel }) {
  const clamp = (v) => Math.min(max, Math.max(min, v));
  const set = (v) => onChange(clamp(step < 1 ? Math.round(v * 10) / 10 : Math.round(v)));
  return (
    <div className="space-y-1.5">
      <div className="flex items-stretch gap-1">
        <button type="button" className={stepper} onClick={() => set((value ?? min) - step)} aria-label={`Decrease ${ariaLabel}`}>
          <Icon name="minus" strokeWidth={3} />
        </button>
        <div className="min-w-0 flex-1">
          <input
            type="number"
            className="ec-input tabular px-1.5 text-center font-display text-base"
            value={value ?? ""}
            min={min}
            max={max}
            step={step}
            aria-label={ariaLabel}
            onChange={(e) => e.target.value !== "" && set(Number(e.target.value))}
          />
        </div>
        <button type="button" className={stepper} onClick={() => set((value ?? min) + step)} aria-label={`Increase ${ariaLabel}`}>
          <Icon name="plus" strokeWidth={3} />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <input type="range" className="min-w-0 flex-1 accent-amber-400" min={min} max={max} step={step} value={value ?? min} onChange={(e) => set(Number(e.target.value))} aria-label={`${ariaLabel} slider`} />
        {suffix && <span className="shrink-0 text-xs font-extrabold text-slate-300">{suffix}</span>}
      </div>
    </div>
  );
}

export function Toggle({ value, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(value)}
      onClick={() => onChange(!value)}
      className={`inline-flex min-h-[40px] items-center gap-2 rounded-full pr-2 text-sm font-extrabold transition-colors ${value ? "text-white" : "text-slate-300"}`}
    >
      <span
        className={`flex h-8 w-14 items-center rounded-full border-[3px] border-outline p-0.5 transition-colors ${
          value ? "bg-emerald-500 shadow-[inset_0_-3px_0_#2f9a06]" : "bg-slate-950 shadow-[inset_0_3px_0_rgba(0,0,0,.3)]"
        }`}
      >
        <span
          className={`block h-5 w-5 rounded-full border-2 border-outline bg-white shadow-[inset_0_-2px_0_#aec8f5] transition-transform duration-200 [transition-timing-function:var(--ec-pop)] ${
            value ? "translate-x-6" : ""
          }`}
        />
      </span>
      {label ?? (value ? "On" : "Off")}
    </button>
  );
}

export function MultiChips({ value = [], options, onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((v) => v !== o) : [...value, o]);
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          aria-pressed={value.includes(o)}
          onClick={() => toggle(o)}
          className={chipClass(value.includes(o))}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
