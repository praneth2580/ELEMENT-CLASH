import React from "react";
import Icon from "../../components/Icon";
import { enumLabel } from "../../cards/attributes/registry";

// Small form controls for the workshop, styled to match the game.

/** The chip look (rounded-full, paper when active) for option buttons that aren't a plain <Chip>. */
export const chipClass = (active = false, className = "") =>
  `inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[0.8rem] font-medium transition-colors sm:min-h-[32px] ${
    active ? "bg-slate-100 text-slate-950" : "bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-slate-100"
  } ${className}`;

const stepper =
  "flex w-10 shrink-0 items-center justify-center rounded-[0.625rem] bg-slate-800 text-slate-300 ring-1 ring-inset ring-white/[.06] transition-colors hover:bg-slate-700 hover:text-slate-100";

/** A labelled group. (Not a <label>: clicking the text must not press a stepper button inside.) */
export function Field({ label, hint, children, className = "" }) {
  return (
    <div role="group" aria-label={label} className={`block ${className}`}>
      <span className="ec-label">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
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
          <Icon name="minus" />
        </button>
        <div className="min-w-0 flex-1">
          <input
            type="number"
            className="ec-input tabular px-1.5 text-center text-sm font-semibold"
            value={value ?? ""}
            min={min}
            max={max}
            step={step}
            aria-label={ariaLabel}
            onChange={(e) => e.target.value !== "" && set(Number(e.target.value))}
          />
        </div>
        <button type="button" className={stepper} onClick={() => set((value ?? min) + step)} aria-label={`Increase ${ariaLabel}`}>
          <Icon name="plus" />
        </button>
      </div>
      <div className="flex items-center gap-2">
        <input type="range" className="min-w-0 flex-1 accent-slate-100" min={min} max={max} step={step} value={value ?? min} onChange={(e) => set(Number(e.target.value))} aria-label={`${ariaLabel} slider`} />
        {suffix && <span className="shrink-0 text-xs text-slate-500">{suffix}</span>}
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
      className={`inline-flex h-9 items-center gap-2 rounded-full bg-slate-800/70 pl-1.5 pr-3 text-sm font-medium transition-colors hover:bg-slate-800 ${value ? "text-slate-100" : "text-slate-400"}`}
    >
      <span className={`h-5 w-9 rounded-full p-0.5 transition-colors ${value ? "bg-slate-100" : "bg-slate-700"}`}>
        <span className={`block h-4 w-4 rounded-full transition-transform duration-200 ${value ? "translate-x-4 bg-slate-950" : "bg-slate-400"}`} />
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
