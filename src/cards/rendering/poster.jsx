import React from "react";
import { ELEMENT_THEMES } from "../themes/themes";

// The flat "poster" kit behind every card illustration and story backdrop.
// Each element is a field of its own colour with one or two bold geometric
// motifs in its shadow and light tones — no gradients, textures or blurs —
// varied per card by a seeded random. Drawn in a 200×150 viewBox.

export const GRAPHITE = "#0b1b45";
export const PAPER = "#ffffff";

export function mix(a, b, amount) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * amount).toString(16).padStart(2, "0")).join("")}`;
}

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const f1 = (v) => Math.round(v * 10) / 10;

/** The element's tones: base field, shadow shapes, light shapes, deepest shade. */
export function posterTones(element) {
  const t = ELEMENT_THEMES[element] ?? ELEMENT_THEMES.Neutral;
  return { base: t.accent, deep: t.deep, light: t.light, shade: mix(t.deep, GRAPHITE, 0.45), ink: t.ink };
}

/** A sine-edged band from y to the bottom. */
function wavePath(y, amp, waves, phase) {
  const pts = range(41, (i) => {
    const x = -5 + i * 5.25;
    return `${f1(x)} ${f1(y + Math.sin((i / 40) * Math.PI * 2 * waves + phase) * amp)}`;
  });
  return `M${pts.join(" L")} L210 160 L-10 160 Z`;
}

/** A range of peaks from y down to the bottom. */
function peaksPath(r, y, amp, count) {
  const pts = [[-10, y + amp * 0.4]];
  for (let i = 0; i <= count; i++) {
    const x = (i / count) * 220 - 10;
    pts.push([x + (r() - 0.5) * 20, y - amp * (0.3 + r() * 0.7)]);
    if (i < count) pts.push([x + 110 / count, y + amp * 0.2 * r()]);
  }
  pts.push([210, y]);
  return `M${pts.map(([x, py]) => `${f1(x)} ${f1(py)}`).join(" L")} L210 160 L-10 160 Z`;
}

const MOTIFS = {
  Fire: ({ r, c }) => (
    <g>
      {range(3, (i) => {
        const x = 20 + i * 80 + (r() - 0.5) * 40;
        const w = 50 + r() * 40;
        const top = 64 + r() * 40;
        return <path key={i} d={`M${f1(x - w / 2)} 152 L${f1(x)} ${f1(top)} L${f1(x + w / 2)} 152 Z`} fill={i === 1 ? c.shade : c.deep} />;
      })}
    </g>
  ),
  Water: ({ r, c }) => {
    const phase = r() * 6;
    return (
      <g>
        <path d={wavePath(96 + r() * 8, 4, 2 + r(), phase)} fill={c.deep} />
        <path d={wavePath(118 + r() * 6, 3.5, 2.5 + r(), phase + 1.6)} fill={c.shade} />
      </g>
    );
  },
  Earth: ({ r, c }) => (
    <g>
      <path d={peaksPath(r, 104, 34, 3)} fill={c.deep} />
      <path d={peaksPath(r, 126, 20, 4)} fill={c.shade} />
    </g>
  ),
  Air: ({ r, c }) => (
    <g fill="none" stroke={c.light} strokeLinecap="round">
      {range(5, (i) => {
        const y = 22 + i * 26 + (r() - 0.5) * 8;
        const x = r() * 120 - 10;
        return <path key={i} d={`M${f1(x)} ${f1(y)} H${f1(x + 40 + r() * 70)}`} strokeWidth="3.2" opacity={i % 2 ? 0.55 : 0.9} />;
      })}
      <circle cx={f1(160 + r() * 30)} cy={f1(120 + r() * 20)} r="46" stroke={c.deep} strokeWidth="9" />
    </g>
  ),
  Neutral: ({ r, c }) => (
    <g fill={c.deep}>
      {range(8, (x) => range(6, (y) => <circle key={`${x}-${y}`} cx={8 + x * 26} cy={12 + y * 26} r={(x + y) % 3 ? 1.6 : 2.6} />))}
      <rect x="-10" y={f1(118 + r() * 8)} width="220" height="40" fill={c.shade} />
    </g>
  ),
};

/**
 * The element's field: its colour, its motif and — unless a subject is drawn
 * in front of it — a disc of light. Returns SVG children.
 */
export function PosterField({ element = "Neutral", r, disc = true }) {
  const c = posterTones(element);
  const Motif = MOTIFS[element] ?? MOTIFS.Neutral;
  const sun = { x: 40 + r() * 120, y: 34 + r() * 28, r: 22 + r() * 16 };
  return (
    <g>
      <rect x="-10" y="-10" width="220" height="170" fill={c.base} />
      {disc && <circle cx={f1(sun.x)} cy={f1(sun.y)} r={f1(sun.r)} fill={c.light} />}
      <Motif r={r} c={c} />
    </g>
  );
}

/** A four-pointed star (rarity marks). */
export const Star = ({ x, y, s = 1, fill = PAPER }) => (
  <path
    d={`M${f1(x)} ${f1(y - 5 * s)} L${f1(x + 1.1 * s)} ${f1(y - 1.1 * s)} L${f1(x + 5 * s)} ${f1(y)} L${f1(x + 1.1 * s)} ${f1(y + 1.1 * s)} L${f1(x)} ${f1(y + 5 * s)} L${f1(x - 1.1 * s)} ${f1(y + 1.1 * s)} L${f1(x - 5 * s)} ${f1(y)} L${f1(x - 1.1 * s)} ${f1(y - 1.1 * s)} Z`}
    fill={fill}
  />
);
