// Scene kit: the reusable pieces card illustrations are assembled from.
//
// A handful of generic texture assets (textures/*.png, made by
// tools/generate-art-textures.mjs) are tinted and combined with procedural
// shapes — fractal ridgelines, soft light sources, textured cloud and fog
// banks, water with reflections, tree lines — and finished with a grain and
// canvas grade. Every element's scene is composed from these parts, and each
// card's seed varies the time of day, horizon, light position and layers.
//
// Coordinates: the 200 × 150 viewBox used by CardArtwork.

import React from "react";
import canvasUrl from "./textures/canvas.png";
import cloudsUrl from "./textures/clouds.png";
import fogUrl from "./textures/fog.png";
import foliageUrl from "./textures/foliage.png";
import grainUrl from "./textures/grain.png";
import ripplesUrl from "./textures/ripples.png";
import rockUrl from "./textures/rock.png";

export const TEXTURES = { canvas: canvasUrl, clouds: cloudsUrl, fog: fogUrl, foliage: foliageUrl, grain: grainUrl, ripples: ripplesUrl, rock: rockUrl };

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const f1 = (n) => n.toFixed(1);

/** Mixes two #rrggbb colours (amount 0 → a, 1 → b). */
export function mix(a, b, amount) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * amount).toString(16).padStart(2, "0")).join("")}`;
}

// ---------------------------------------------------------------- palettes
// Two or three lighting moods per element; the card's seed picks one.
// sky: zenith → mid → horizon. light: the sun/moon. haze: air near the
// horizon. land: the darkest foreground colour.

export const PALETTES = {
  Fire: [
    { sky: ["#170504", "#5e1a0c", "#d9622a"], light: "#ffd59a", haze: "#c2541f", land: "#100403", lightKind: "sun" },
    { sky: ["#0c0406", "#3a0e12", "#a33a1c"], light: "#ffab5c", haze: "#7e2814", land: "#090304", lightKind: "sun" },
    { sky: ["#1b0a08", "#6d2c12", "#f2a14a"], light: "#fff0c2", haze: "#d9853d", land: "#140705", lightKind: "sun" },
  ],
  Water: [
    { sky: ["#020913", "#0b2740", "#3d7898"], light: "#eef8ff", haze: "#4d86a3", land: "#02101b", sea: ["#0b3a55", "#020d17"], lightKind: "moon" },
    { sky: ["#0a1530", "#2d4b74", "#e2a27a"], light: "#ffe4bd", haze: "#c08a78", land: "#06101d", sea: ["#2a4b68", "#06182a"], lightKind: "sun" },
    { sky: ["#05101c", "#1b4560", "#8fc3d2"], light: "#ffffff", haze: "#7fb3c4", land: "#04121c", sea: ["#155066", "#03141f"], lightKind: "sun" },
  ],
  Earth: [
    { sky: ["#1a2513", "#66803f", "#e3d79c"], light: "#fff4cc", haze: "#b9c48a", land: "#0e1608", lightKind: "sun" },
    { sky: ["#0d1711", "#38553a", "#c7b27a"], light: "#ffe7a8", haze: "#93905f", land: "#0a1108", lightKind: "sun" },
    { sky: ["#1c1a10", "#6b5a2c", "#e8b866"], light: "#fff0c8", haze: "#c49a56", land: "#120f07", lightKind: "sun" },
  ],
  Air: [
    { sky: ["#244469", "#89b2d3", "#eef4f8"], light: "#ffffff", haze: "#dce9f3", land: "#5f7890", lightKind: "sun" },
    { sky: ["#1c2850", "#7783b6", "#f4c9ad"], light: "#fff0da", haze: "#e6c7bf", land: "#4a5277", lightKind: "sun" },
    { sky: ["#0e1830", "#3a5684", "#a9c4dc"], light: "#f2f7ff", haze: "#9db6cf", land: "#2b3b58", lightKind: "moon" },
  ],
  Neutral: [
    { sky: ["#0f1013", "#393b42", "#9b978d"], light: "#f6eedb", haze: "#8b877e", land: "#0a0a0c", lightKind: "sun" },
    { sky: ["#110f17", "#463e50", "#b5a38c"], light: "#ffeccc", haze: "#9b8a7c", land: "#0c0a0f", lightKind: "sun" },
  ],
};

export function pickPalette(element, r) {
  const list = PALETTES[element] ?? PALETTES.Neutral;
  return list[Math.floor(r() * list.length)];
}

// ---------------------------------------------------------------- primitives

/**
 * A texture as an SVG pattern. `size` is the tile size in viewBox units;
 * sx/sy stretch it (clouds squashed flat, ripples stretched wide).
 */
export function TexturePattern({ id, tex, size = 120, x = 0, y = 0, sx = 1, sy = 1 }) {
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width={size} height={size} patternTransform={`translate(${f1(x)} ${f1(y)}) scale(${sx} ${sy})`}>
      <image href={TEXTURES[tex]} width={size} height={size} preserveAspectRatio="none" />
    </pattern>
  );
}

/**
 * Paints `color` through a texture mask, limited to a vertical band that
 * fades in and out (y0 → y1), optionally clipped to a shape `d`.
 */
export function TexturedBand({ id, tex, color, opacity = 1, y0 = 0, y1 = 150, fade = 0.3, size = 120, x = 0, y = 0, sx = 1, sy = 1, d, blend, className }) {
  const h = y1 - y0;
  return (
    <g className={className} opacity={opacity} style={blend ? { mixBlendMode: blend } : undefined}>
      <defs>
        <TexturePattern id={`${id}-p`} tex={tex} size={size} x={x} y={y} sx={sx} sy={sy} />
        <linearGradient id={`${id}-g`} x1="0" y1={y0} x2="0" y2={y1} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000" />
          <stop offset={fade} stopColor="#fff" />
          <stop offset={1 - fade} stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        {/* Two masks: the texture's shape, and the band's fade in and out. */}
        <mask id={`${id}-m`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="190">
          <rect x="-20" y={y0} width="240" height={h} fill={`url(#${id}-p)`} />
        </mask>
        <mask id={`${id}-f`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="240" height="190">
          <rect x="-20" y={y0} width="240" height={h} fill={`url(#${id}-g)`} />
        </mask>
        {d && (
          <clipPath id={`${id}-c`}>
            <path d={d} />
          </clipPath>
        )}
      </defs>
      <g mask={`url(#${id}-f)`} clipPath={d ? `url(#${id}-c)` : undefined}>
        <rect x="-20" y={y0} width="240" height={h} fill={color} mask={`url(#${id}-m)`} />
      </g>
    </g>
  );
}

/** Fractal ridgeline (midpoint displacement) as points, from x = −10 to 210. */
export function ridgePoints(r, { y, amp, rough = 0.52, peaks = 2, detail = 7 }) {
  let pts = [[-10, y - r() * amp * 0.4]];
  const peakXs = range(peaks, () => 10 + r() * 180).sort((a, b) => a - b);
  for (const px of peakXs) pts.push([px, y - amp * (0.55 + r() * 0.45)]);
  pts.push([210, y - r() * amp * 0.4]);
  let disp = amp * 0.55;
  for (let level = 0; level < detail; level++) {
    const next = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      next.push(pts[i], [(x1 + x2) / 2 + (r() - 0.5) * (x2 - x1) * 0.2, (y1 + y2) / 2 + (r() - 0.5) * disp]);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
    disp *= rough;
  }
  return pts;
}

export const ridgePath = (pts, bottom = 152) => `M${pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join(" L")} L210 ${bottom} L-10 ${bottom} Z`;

/** Height of a ridgeline at x (for placing things on it). */
export function ridgeY(pts, x) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    if (x >= x1 && x <= x2) return y1 + ((y2 - y1) * (x - x1)) / (x2 - x1 || 1);
  }
  return pts[pts.length - 1][1];
}

/**
 * A mountain / hill layer: fractal silhouette, lit from the light source's
 * side, rock texture, and haze at its foot (atmospheric perspective: `depth`
 * 0 = foreground, 1 = far away and pale).
 */
export function Ridge({ id, r, pal, light, y, amp, depth = 0.5, rough, peaks, tex = "rock", texOpacity = 0.4, color }) {
  const pts = ridgePoints(r, { y, amp, rough, peaks });
  const d = ridgePath(pts);
  const base = color ?? mix(pal.land, pal.haze, depth * 0.85);
  const lit = mix(base, pal.light, 0.18 + depth * 0.1);
  const top = Math.min(...pts.map((p) => p[1]));
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-l`} cx={light.x} cy={light.y} r="190" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={lit} />
          <stop offset="0.6" stopColor={base} />
          <stop offset="1" stopColor={mix(base, "#000000", 0.35)} />
        </radialGradient>
        <linearGradient id={`${id}-h`} x1="0" y1={top} x2="0" y2={y + 18} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal.haze} stopOpacity="0" />
          <stop offset="1" stopColor={pal.haze} stopOpacity={0.25 + depth * 0.45} />
        </linearGradient>
      </defs>
      <path d={d} fill={`url(#${id}-l)`} />
      {texOpacity > 0 && (
        <TexturedBand id={`${id}-t`} tex={tex} color={mix(base, "#000000", 0.6)} opacity={texOpacity * (1 - depth * 0.6)} y0={top - 2} y1={152} fade={0.02} size={70 + depth * 60} x={r() * 200} y={r() * 200} sy={0.6} d={d} blend="multiply" />
      )}
      {/* a thin lit edge along the crest */}
      <path d={`M${pts.map(([x, py]) => `${f1(x)} ${f1(py)}`).join(" L")}`} fill="none" stroke={mix(pal.light, base, 0.45)} strokeWidth={0.5 + (1 - depth) * 0.4} strokeOpacity={0.25 + (1 - depth) * 0.2} />
      <path d={d} fill={`url(#${id}-h)`} />
    </g>
  );
}

/** Forest edge: dense, jagged conifer tops along a ridgeline, with foliage texture. */
export function TreeLine({ id, r, pal, y, height = 9, depth = 0.4, density = 1 }) {
  const base = ridgePoints(r, { y, amp: height * 0.8, peaks: 1, detail: 5 });
  let d = "M-10 152";
  for (let x = -10; x <= 210; x += (1.4 + r() * 1.6) / density) {
    const gy = ridgeY(base, x);
    const h = height * (0.45 + r() * 0.75);
    d += ` L${f1(x)} ${f1(gy)} L${f1(x + 0.9)} ${f1(gy - h)} L${f1(x + 1.8)} ${f1(gy)}`;
  }
  d += " L210 152 Z";
  const color = mix(pal.land, pal.haze, depth * 0.7);
  return (
    <g>
      <path d={d} fill={color} />
      <TexturedBand id={`${id}-f`} tex="foliage" color={mix(color, pal.light, 0.35)} opacity={0.45 - depth * 0.25} y0={y - height * 2} y1={152} fade={0.02} size={40} x={r() * 100} d={d} blend="screen" />
    </g>
  );
}

/**
 * The light source: a soft disc with bloom (no hard outline), optional
 * crepuscular rays, and a moon's faint surface detail.
 */
export function LightSource({ id, x, y, pal, size = 11, rays = true, r }) {
  const isMoon = pal.lightKind === "moon";
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-bloom`} cx={x} cy={y} r={size * 7} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal.light} stopOpacity="0.55" />
          <stop offset="0.25" stopColor={pal.light} stopOpacity="0.18" />
          <stop offset="1" stopColor={pal.light} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-disc`} cx={x} cy={y} r={size} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.75" stopColor={mix(pal.light, "#ffffff", 0.4)} />
          <stop offset="0.92" stopColor={pal.light} stopOpacity="0.85" />
          <stop offset="1" stopColor={pal.light} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-ray`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={pal.light} stopOpacity="0.35" />
          <stop offset="1" stopColor={pal.light} stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="-20" y="-20" width="240" height="190" fill={`url(#${id}-bloom)`} style={{ mixBlendMode: "screen" }} />
      {rays &&
        !isMoon &&
        range(5, (i) => {
          const a = 20 + i * 32 + r() * 18;
          const len = 120 + r() * 80;
          const w = 3 + r() * 6;
          return (
            <path
              key={i}
              d={`M${x} ${y} L${f1(x + Math.cos((a * Math.PI) / 180) * len - w)} ${f1(y + Math.sin((a * Math.PI) / 180) * len)} L${f1(x + Math.cos((a * Math.PI) / 180) * len + w)} ${f1(y + Math.sin((a * Math.PI) / 180) * len)} Z`}
              fill={pal.light}
              opacity={0.035 + r() * 0.04}
              style={{ mixBlendMode: "screen" }}
            />
          );
        })}
      <circle cx={x} cy={y} r={size} fill={`url(#${id}-disc)`} />
      {isMoon && (
        <g opacity="0.09" fill={mix(pal.sky[1], "#000000", 0.2)}>
          <circle cx={x - size * 0.3} cy={y - size * 0.2} r={size * 0.28} />
          <circle cx={x + size * 0.35} cy={y + size * 0.25} r={size * 0.2} />
          <circle cx={x + size * 0.1} cy={y - size * 0.45} r={size * 0.12} />
        </g>
      )}
    </g>
  );
}

/** The light shining through whatever clouds were drawn over it. */
export function LightGlow({ id, x, y, pal, size = 11 }) {
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <defs>
        <radialGradient id={`${id}-g`} cx={x} cy={y} r={size * 3.2} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal.light} stopOpacity="0.95" />
          <stop offset="0.3" stopColor={pal.light} stopOpacity="0.55" />
          <stop offset="1" stopColor={pal.light} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={size * 3.2} fill={`url(#${id}-g)`} />
    </g>
  );
}

/**
 * A filter that makes a flat vector subject look painted: canvas texture
 * laid over its surface, and edges nudged by the same texture so they're
 * not perfectly sharp. Coordinates are the subject's own (around 0,0).
 */
export function PaintFilter({ id, strength = 0.45, wobble = 1.4 }) {
  return (
    <filter id={id} filterUnits="userSpaceOnUse" x="-130" y="-130" width="260" height="260" colorInterpolationFilters="sRGB">
      <feImage href={TEXTURES.canvas} x="-130" y="-130" width="48" height="48" preserveAspectRatio="none" result="tile" />
      <feTile in="tile" result="tex" />
      <feImage href={TEXTURES.rock} x="-130" y="-130" width="70" height="70" preserveAspectRatio="none" result="tile2" />
      <feTile in="tile2" result="tex2" />
      <feDisplacementMap in="SourceGraphic" in2="tex" scale={wobble} xChannelSelector="R" yChannelSelector="G" result="wobbly" />
      <feBlend in="tex" in2="tex2" mode="multiply" result="mixed" />
      <feComposite in="mixed" in2="wobbly" operator="in" result="painted" />
      <feComponentTransfer in="painted" result="soft">
        <feFuncA type="linear" slope={strength} />
      </feComponentTransfer>
      <feBlend in="soft" in2="wobbly" mode="overlay" />
    </filter>
  );
}

/** Sky gradient with a warm/cool glow on the horizon below the light. */
export function Sky({ id, pal, light, horizon }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2={horizon + 10} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={pal.sky[0]} />
          <stop offset="0.55" stopColor={pal.sky[1]} />
          <stop offset="1" stopColor={pal.sky[2]} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx={light.x} cy={horizon} r="120" gradientTransform={`translate(${light.x} ${horizon}) scale(1.4 0.55) translate(${-light.x} ${-horizon})`} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={mix(pal.sky[2], pal.light, 0.5)} stopOpacity="0.65" />
          <stop offset="1" stopColor={pal.sky[2]} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="-20" y="-20" width="240" height="190" fill={`url(#${id}-sky)`} />
      <rect x="-20" y="-20" width="240" height="190" fill={`url(#${id}-glow)`} />
    </g>
  );
}

/**
 * Cloud bank from the cloud texture: a shadowed underside and a lit top
 * (the same mask, offset), squashed into flat strata.
 */
export function Clouds({ id, r, pal, y0, y1, opacity = 0.8, squash = 0.42, size = 150, lit = 0.65, className }) {
  const x = r() * 300;
  const y = r() * 300;
  const shade = mix(pal.sky[1], pal.land, 0.35);
  const top = mix(pal.haze, pal.light, lit);
  return (
    <g className={className}>
      <TexturedBand id={`${id}-s`} tex="clouds" color={shade} opacity={opacity * 0.85} y0={y0} y1={y1} fade={0.28} size={size} x={x} y={y + 2.2} sy={squash} />
      <TexturedBand id={`${id}-l`} tex="clouds" color={top} opacity={opacity} y0={y0} y1={y1} fade={0.28} size={size} x={x} y={y} sy={squash} />
    </g>
  );
}

/** Low drifting fog / smoke. */
export const Fog = ({ id, r, color, y0, y1, opacity = 0.5, size = 160, className }) => (
  <TexturedBand id={id} tex="fog" color={color} opacity={opacity} y0={y0} y1={y1} fade={0.35} size={size} x={r() * 300} y={r() * 300} sy={0.5} className={className} />
);

/**
 * Open water from the horizon down: sky reflection, ripples, and a broken
 * column of reflected light under the light source.
 */
export function Water({ id, r, pal, horizon, light }) {
  const sea = pal.sea ?? [mix(pal.sky[1], "#000000", 0.4), mix(pal.land, "#000000", 0.3)];
  const top = horizon;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-w`} x1="0" y1={top} x2="0" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={mix(pal.sky[2], sea[0], 0.45)} />
          <stop offset="0.35" stopColor={sea[0]} />
          <stop offset="1" stopColor={sea[1]} />
        </linearGradient>
        <linearGradient id={`${id}-col`} x1={light.x - 22} y1="0" x2={light.x + 22} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.5" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`${id}-cm`} maskUnits="userSpaceOnUse" x="-20" y={top} width="240" height={160 - top}>
          <rect x="-20" y={top} width="240" height={160 - top} fill={`url(#${id}-col)`} />
        </mask>
      </defs>
      <rect x="-20" y={top} width="240" height={170 - top} fill={`url(#${id}-w)`} />
      {/* far ripples: fine; near ripples: larger */}
      <TexturedBand id={`${id}-r1`} tex="ripples" color={mix(pal.sky[2], "#ffffff", 0.2)} opacity="0.28" y0={top} y1={top + 18} fade={0.05} size={60} x={r() * 200} sy={0.25} />
      <TexturedBand id={`${id}-r2`} tex="ripples" color={mix(pal.haze, "#ffffff", 0.15)} opacity="0.32" y0={top + 12} y1={150} fade={0.1} size={110} x={r() * 200} sy={0.45} />
      {/* the light's reflection */}
      <g mask={`url(#${id}-cm)`}>
        <TexturedBand id={`${id}-r3`} tex="ripples" color={pal.light} opacity="0.9" y0={top} y1={150} fade={0.02} size={70} x={r() * 200} sy={0.35} blend="screen" />
      </g>
      {/* horizon line glow */}
      <rect x="-20" y={top - 0.6} width="240" height="1.4" fill={mix(pal.sky[2], pal.light, 0.4)} opacity="0.5" />
    </g>
  );
}

/** Floating specks: embers, pollen, snow, dust — soft and slightly blurred. */
export function Particles({ id, r, color, count = 18, y0 = 0, y1 = 150, size = [0.4, 1.3], glow = false, className = "ca-anim ca-rise" }) {
  return (
    <g>
      <defs>
        <filter id={`${id}-b`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={glow ? 0.7 : 0.35} />
        </filter>
      </defs>
      <g filter={`url(#${id}-b)`}>
        {range(count, (i) => (
          <circle
            key={i}
            className={className}
            cx={f1(r() * 200)}
            cy={f1(y0 + r() * (y1 - y0))}
            r={f1(size[0] + r() * (size[1] - size[0]))}
            fill={color}
            opacity={f1(0.35 + r() * 0.6)}
            style={{ animationDelay: `${f1(r() * 4)}s` }}
          />
        ))}
      </g>
    </g>
  );
}

/**
 * The final grade over the whole picture: colour wash, film grain, canvas
 * texture and a vignette — what makes the flat shapes read as a painting.
 */
export function Grade({ id, pal, r }) {
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={`${id}-vig`} cx="100" cy="66" r="125" gradientUnits="userSpaceOnUse">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.75" />
        </radialGradient>
        <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.light} stopOpacity="0.08" />
          <stop offset="0.55" stopColor={pal.haze} stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
        <TexturePattern id={`${id}-grain`} tex="grain" size={42} x={r() * 40} y={r() * 40} />
        <TexturePattern id={`${id}-canvas`} tex="canvas" size={90} x={r() * 90} y={r() * 90} />
      </defs>
      <rect x="-20" y="-20" width="240" height="190" fill={`url(#${id}-wash)`} />
      <rect x="-20" y="-20" width="240" height="190" fill={`url(#${id}-canvas)`} opacity="0.32" style={{ mixBlendMode: "soft-light" }} />
      <rect x="-20" y="-20" width="240" height="190" fill={`url(#${id}-grain)`} opacity="0.16" style={{ mixBlendMode: "overlay" }} />
      <rect x="-20" y="-20" width="240" height="190" fill={`url(#${id}-vig)`} />
    </g>
  );
}
