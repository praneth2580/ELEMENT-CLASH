import React from "react";
import Icon from "../../components/Icon";
import { enumLabel } from "../../cards/attributes/registry";

// Small form controls for the workshop, styled to match the game.

/** A labelled group. (Not a <label>: clicking the text must not press a stepper button inside.) */
export function Field({ label, hint, children, className = "" }) {
  return (
    <div role="group" aria-label={label} className={`block ${className}`}>
      <span className="ec-label">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </div>
  );
}

export function Select({ value, onChange, options, labels, ...props }) {
  return (
    <select className="ec-input" value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...props}>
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
        <button type="button" className="w-10 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-500/60" onClick={() => set((value ?? min) - step)} aria-label={`Decrease ${ariaLabel}`}>
          <Icon name="minus" />
        </button>
        <div className="relative flex-1">
          <input
            type="number"
            className="ec-input text-center font-semibold"
            value={value ?? ""}
            min={min}
            max={max}
            step={step}
            aria-label={ariaLabel}
            onChange={(e) => e.target.value !== "" && set(Number(e.target.value))}
          />
          {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">{suffix}</span>}
        </div>
        <button type="button" className="w-10 rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-500/60" onClick={() => set((value ?? min) + step)} aria-label={`Increase ${ariaLabel}`}>
          <Icon name="plus" />
        </button>
      </div>
      <input type="range" className="w-full accent-amber-400" min={min} max={max} step={step} value={value ?? min} onChange={(e) => set(Number(e.target.value))} aria-label={`${ariaLabel} slider`} />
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
      className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-semibold ${value ? "border-amber-400/70 bg-amber-400/15 text-amber-100" : "border-slate-700 bg-slate-950 text-slate-400"}`}
    >
      <span className={`h-4 w-7 rounded-full p-0.5 transition ${value ? "bg-amber-400" : "bg-slate-700"}`}>
        <span className={`block h-3 w-3 rounded-full bg-slate-950 transition ${value ? "translate-x-3" : ""}`} />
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
          className={`rounded border px-2.5 py-1 text-xs font-semibold ${value.includes(o) ? "border-amber-400/80 bg-amber-400/15 text-amber-100" : "border-slate-700 text-slate-400"}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
