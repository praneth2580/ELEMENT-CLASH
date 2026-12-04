import React, { useId, useRef, useState } from "react";

// SVG charts in the arcade style, on a navy panel. Conventions: chunky marks
// with the dark game outline (3.5px lines over an outline stroke, bars ≤ 32px
// with a rounded end, outlined), a soft grid, light axis text, one y-axis,
// hover/touch tooltips, a legend for ≥ 2 series plus direct end labels, and
// a table view for every chart.
//
// Colours are the game's bright element colours:
// - versus:   you (air cyan) vs foe (fire orange)
// - elements: Fire, Water, Earth, Air, Neutral (always shown with the element icon too)
// - types:    Attack, Defend, Heal (fixed order)
export const CHART_COLORS = {
  you: "#3dd8f5",
  foe: "#ff6a1a",
  single: "#fac602",
  elements: { Fire: "#ff6a1a", Water: "#1f86ff", Earth: "#53ce17", Air: "#3dd8f5", Neutral: "#c3b8a5" },
  types: { Attack: "#ef3b4a", Defend: "#1f86ff", Heal: "#53ce17" },
};

const OUTLINE = "#0b1b45";
const GRID = "rgba(174,200,245,0.12)";
const BASELINE = OUTLINE;
const AXIS_TEXT = "#aec8f5";
const LABEL_TEXT = "#ffffff";
const TOOLTIP =
  "pointer-events-none absolute z-10 -translate-x-1/2 rounded-[0.8rem] border-[3px] border-outline bg-slate-800 px-2.5 py-1.5 text-xs font-extrabold shadow-[0_3px_0_#0b1b45]";

/** Frame with a title, an optional subtitle, and a Chart/Table toggle. */
export function ChartFrame({ title, subtitle, table, children, className = "" }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <figure className={`ec-panel p-3 sm:p-4 ${className}`}>
      <figcaption className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="ec-title text-base sm:text-lg">{title}</div>
          {subtitle && <div className="text-xs font-extrabold text-slate-300">{subtitle}</div>}
        </div>
        {table && (
          <button
            type="button"
            onClick={() => setShowTable((t) => !t)}
            className={`min-h-[36px] shrink-0 rounded-full border-[3px] border-outline px-3 py-1 font-display text-xs uppercase tracking-wide text-white transition-transform active:translate-y-px ${
              showTable ? "bg-[#1f86ff] shadow-[inset_0_-3px_0_#0b58c2]" : "bg-muted-500 shadow-[inset_0_-3px_0_#2a2c4d]"
            }`}
            aria-pressed={showTable}
          >
            {showTable ? "Chart" : "Table"}
          </button>
        )}
      </figcaption>
      {showTable ? <DataTable {...table} /> : children}
    </figure>
  );
}

export function DataTable({ columns, rows }) {
  return (
    <div className="max-h-72 overflow-auto rounded-[0.9rem] border-[3px] border-outline bg-slate-950">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-slate-800 text-amber-400">
          <tr>
            {columns.map((c, i) => (
              <th key={i} className="px-2 py-1.5 font-black uppercase tracking-wide">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t-2 border-slate-900 font-bold text-slate-200 odd:bg-slate-900/50">
              {r.map((v, j) => (
                <td key={j} className="px-2 py-1 tabular-nums">
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Legend({ items }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-extrabold text-slate-100">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 rounded-full border-2 border-outline" style={{ background: it.color }} />
          {it.icon}
          {it.label}
        </li>
      ))}
    </ul>
  );
}

const niceMax = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= v);
};

/** Bar path with a rounded data end and a square baseline. */
function barPath(x, y, w, h, r = 7) {
  if (h <= 0) return "";
  const rr = Math.min(r, w / 2, h);
  return `M${x} ${y + h} V${y + rr} Q${x} ${y} ${x + rr} ${y} H${x + w - rr} Q${x + w} ${y} ${x + w} ${y + rr} V${y + h} Z`;
}

/**
 * Multi-series line chart over a shared x index.
 * series: [{ id, label, color, values: number[] }]; xLabel(i) → tooltip heading.
 */
export function LineChart({ series, xLabel = (i) => `#${i + 1}`, xTicks = [], yMax, height = 200, format = (v) => v }) {
  const W = 600;
  const H = height;
  const pad = { l: 34, r: 78, t: 10, b: 22 };
  const n = Math.max(...series.map((s) => s.values.length), 1);
  const max = yMax ?? niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const x = (i) => pad.l + (n <= 1 ? 0 : (i / (n - 1)) * (W - pad.l - pad.r));
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const [hover, setHover] = useState(null);
  const ref = useRef(null);
  const clip = useId().replace(/:/g, "");

  const pick = (e) => {
    const r = ref.current.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <div className="relative">
      {series.length > 1 && <Legend items={series} />}
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full touch-none"
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={series.map((s) => s.label).join(" and ")}
      >
        <defs>
          <clipPath id={clip}>
            <rect x={pad.l} y={0} width={W - pad.l - pad.r + 2} height={H} />
          </clipPath>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} stroke={GRID} />
            <text x={pad.l - 6} y={y(max * f) + 3} textAnchor="end" fontSize="10" fill={AXIS_TEXT}>
              {format(Math.round(max * f))}
            </text>
          </g>
        ))}
        {xTicks.map(({ index, label }) => (
          <text key={index} x={x(index)} y={H - 6} textAnchor="middle" fontSize="10" fill={AXIS_TEXT}>
            {label}
          </text>
        ))}
        <g clipPath={`url(#${clip})`}>
          {series.map((s) => {
            const points = s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
            return (
              <g key={s.id}>
                <polyline points={points} fill="none" stroke={OUTLINE} strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
                <polyline points={points} fill="none" stroke={s.color} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
              </g>
            );
          })}
        </g>
        {/* direct end labels */}
        {series.map((s) => {
          const last = s.values.length - 1;
          if (last < 0) return null;
          return (
            <g key={s.id}>
              <circle cx={x(last)} cy={y(s.values[last])} r="6" fill={s.color} stroke={OUTLINE} strokeWidth="3" />
              <text
                x={x(last) + 11}
                y={y(s.values[last]) + 4}
                fontSize="12"
                fontWeight="900"
                fill={LABEL_TEXT}
                stroke={OUTLINE}
                strokeWidth="3"
                paintOrder="stroke"
                strokeLinejoin="round"
              >
                {s.label}
              </text>
            </g>
          );
        })}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="4 4" />
            {series.map((s) =>
              s.values[hover] === undefined ? null : (
                <circle key={s.id} cx={x(hover)} cy={y(s.values[hover])} r="6.5" fill={s.color} stroke={OUTLINE} strokeWidth="3" />
              )
            )}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div
          className={`${TOOLTIP} top-6 min-w-[8rem]`}
          style={{ left: `${Math.min(85, Math.max(15, (x(hover) / W) * 100))}%` }}
        >
          <div className="mb-1 font-black text-amber-400">{xLabel(hover)}</div>
          {series.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full border-2 border-outline" style={{ background: s.color }} />
                {s.label}
              </span>
              <b className="tabular-nums font-black text-white">{format(s.values[hover])}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Vertical bar chart. data: [{ label, value, color?, hint? }].
 * A single series is one colour; categories that are entities (elements,
 * types) pass their own colour.
 */
export function BarChart({ data, height = 180, format = (v) => v, color = CHART_COLORS.single, valueLabels = false }) {
  const W = 600;
  const H = height;
  const pad = { l: 34, r: 8, t: 16, b: 24 };
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)));
  const band = (W - pad.l - pad.r) / Math.max(1, data.length);
  const bw = Math.min(32, band * 0.62);
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const [hover, setHover] = useState(null);

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Bar chart">
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} stroke={GRID} />
            <text x={pad.l - 6} y={y(max * f) + 3} textAnchor="end" fontSize="10" fill={AXIS_TEXT}>
              {format(max * f)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.l + band * i + band / 2;
          const top = y(d.value);
          return (
            <g key={d.label} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              {/* hit target larger than the mark */}
              <rect x={cx - band / 2} y={pad.t} width={band} height={H - pad.t - pad.b} fill="transparent" />
              <path
                d={barPath(cx - bw / 2, top, bw, H - pad.b - top)}
                fill={d.color ?? color}
                stroke={OUTLINE}
                strokeWidth="3"
                strokeLinejoin="round"
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
              {/* gloss along the bar's top */}
              {H - pad.b - top > 10 && <rect x={cx - bw / 2 + 4} y={top + 4} width={Math.max(0, bw / 2 - 6)} height="3" rx="1.5" fill="#fff" opacity="0.45" />}
              {valueLabels && d.value > 0 && (
                <text x={cx} y={top - 6} textAnchor="middle" fontSize="11" fontWeight="900" fill={LABEL_TEXT} stroke={OUTLINE} strokeWidth="3" paintOrder="stroke">
                  {format(d.value)}
                </text>
              )}
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="10" fill={AXIS_TEXT}>
                {d.label}
              </text>
            </g>
          );
        })}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke={BASELINE} strokeWidth="3" strokeLinecap="round" />
      </svg>
      {hover !== null && (
        <div
          className={`${TOOLTIP} top-0`}
          style={{ left: `${((pad.l + band * hover + band / 2) / W) * 100}%` }}
        >
          <span className="text-slate-300">{data[hover].hint ?? data[hover].label}: </span>
          <b className="tabular-nums font-black text-white">{format(data[hover].value)}</b>
        </div>
      )}
    </div>
  );
}

/**
 * Horizontal "share" bars: one fat glossy bar per category with its value and share,
 * labelled directly. data: [{ label, value, color, icon? }].
 */
export function ShareBars({ data, format = (v) => v }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-2 text-xs" title={`${d.label}: ${format(d.value)} (${Math.round((d.value / total) * 100)}%)`}>
          <span className="flex items-center gap-1.5 truncate font-extrabold text-slate-100">
            {d.icon}
            {d.label}
          </span>
          <span className="h-4 overflow-hidden rounded-full border-[3px] border-outline bg-slate-950">
            <span
              className="block h-full rounded-full"
              style={{ width: `${(d.value / max) * 100}%`, background: d.color, boxShadow: "inset 0 -3px 0 rgba(0,0,0,.25), inset 0 2px 0 rgba(255,255,255,.45)" }}
            />
          </span>
          <span className="text-right font-black tabular-nums text-white">
            {format(d.value)} <span className="font-extrabold text-slate-400">{Math.round((d.value / total) * 100)}%</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
