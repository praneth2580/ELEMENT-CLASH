import React, { useId, useRef, useState } from "react";

// Minimal SVG charts in the game's dark theme. Conventions: thin marks (2px
// lines, bars ≤ 24px with a 4px rounded end and square baseline), recessive
// grid, one y-axis, hover/touch tooltips, a legend for ≥ 2 series plus direct
// end labels, and a table view for every chart.
//
// Colours are validated for the dark surface (OKLCH L 0.48–0.70, CVD-safe):
// - versus:   you (blue) vs foe (orange)
// - elements: Fire, Water, Earth, Air (always shown with the element icon too)
// - types:    Attack, Defend, Heal (fixed order)
export const CHART_COLORS = {
  you: "#338ced",
  foe: "#e76624",
  single: "#d28e05",
  elements: { Fire: "#e76624", Water: "#338ced", Earth: "#0aac23", Air: "#9887ef", Neutral: "#d28e05" },
  types: { Attack: "#338ced", Defend: "#e76624", Heal: "#00a888" },
};

const SURFACE = "#0e1117";
const GRID = "rgba(255,255,255,0.07)";
const AXIS_TEXT = "#9ba2af";

/** Frame with a title, an optional subtitle, and a Chart/Table toggle. */
export function ChartFrame({ title, subtitle, table, children, className = "" }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <figure className={`ec-panel p-3 sm:p-4 ${className}`}>
      <figcaption className="mb-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="ec-title text-xs text-amber-200 sm:text-sm">{title}</div>
          {subtitle && <div className="text-xs text-slate-500">{subtitle}</div>}
        </div>
        {table && (
          <button
            type="button"
            onClick={() => setShowTable((t) => !t)}
            className="shrink-0 rounded border border-slate-700 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200"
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
    <div className="max-h-72 overflow-auto rounded border border-slate-800">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-slate-950 text-slate-500">
          <tr>
            {columns.map((c, i) => (
              <th key={i} className="px-2 py-1.5 font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-slate-800 text-slate-300">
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
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: it.color }} />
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

/** Bar path with a 4px rounded data end and a square baseline. */
function barPath(x, y, w, h, r = 4) {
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
          {series.map((s) => (
            <polyline
              key={s.id}
              points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
              fill="none"
              stroke={s.color}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        </g>
        {/* direct end labels */}
        {series.map((s) => {
          const last = s.values.length - 1;
          if (last < 0) return null;
          return (
            <g key={s.id}>
              <circle cx={x(last)} cy={y(s.values[last])} r="4" fill={s.color} stroke={SURFACE} strokeWidth="2" />
              <text x={x(last) + 8} y={y(s.values[last]) + 3.5} fontSize="11" fill="#dde1e8">
                {s.label}
              </text>
            </g>
          );
        })}
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 3" />
            {series.map((s) =>
              s.values[hover] === undefined ? null : (
                <circle key={s.id} cx={x(hover)} cy={y(s.values[hover])} r="4.5" fill={s.color} stroke={SURFACE} strokeWidth="2" />
              )
            )}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-6 z-10 min-w-[8rem] -translate-x-1/2 rounded-md border border-slate-700 bg-slate-950/95 px-2.5 py-1.5 text-xs shadow-xl"
          style={{ left: `${Math.min(85, Math.max(15, (x(hover) / W) * 100))}%` }}
        >
          <div className="mb-1 font-semibold text-slate-200">{xLabel(hover)}</div>
          {series.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-sm" style={{ background: s.color }} />
                {s.label}
              </span>
              <b className="tabular-nums text-slate-100">{format(s.values[hover])}</b>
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
  const bw = Math.min(24, band * 0.6);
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
              <path d={barPath(cx - bw / 2, top, bw, H - pad.b - top)} fill={d.color ?? color} opacity={hover === null || hover === i ? 1 : 0.55} />
              {valueLabels && d.value > 0 && (
                <text x={cx} y={top - 4} textAnchor="middle" fontSize="10" fill="#dde1e8">
                  {format(d.value)}
                </text>
              )}
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="10" fill={AXIS_TEXT}>
                {d.label}
              </text>
            </g>
          );
        })}
        <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke="rgba(255,255,255,0.18)" />
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-md border border-slate-700 bg-slate-950/95 px-2.5 py-1 text-xs shadow-xl"
          style={{ left: `${((pad.l + band * hover + band / 2) / W) * 100}%` }}
        >
          <span className="text-slate-400">{data[hover].hint ?? data[hover].label}: </span>
          <b className="tabular-nums text-slate-100">{format(data[hover].value)}</b>
        </div>
      )}
    </div>
  );
}

/**
 * Horizontal "share" bars: one thin bar per category with its value and share,
 * labelled directly. data: [{ label, value, color, icon? }].
 */
export function ShareBars({ data, format = (v) => v }) {
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-2 text-xs" title={`${d.label}: ${format(d.value)} (${Math.round((d.value / total) * 100)}%)`}>
          <span className="flex items-center gap-1.5 truncate text-slate-300">
            {d.icon}
            {d.label}
          </span>
          <span className="h-2 overflow-hidden rounded-full bg-slate-800">
            <span className="block h-full rounded-full" style={{ width: `${(d.value / max) * 100}%`, background: d.color }} />
          </span>
          <span className="text-right tabular-nums text-slate-200">
            {format(d.value)} <span className="text-slate-500">{Math.round((d.value / total) * 100)}%</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
