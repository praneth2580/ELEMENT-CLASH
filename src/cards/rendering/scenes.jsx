// The five element landscapes, each composed from the scene kit. A scene
// returns what's behind the subject (`back`), what's in front of it
// (`front`: foreground mist, particles) and its lighting (`pal`, `light`,
// `horizon`) so the subject and the final grade can match it.

import React from "react";
import { Clouds, Fog, LightGlow, LightSource, Particles, Ridge, Sky, TexturedBand, TreeLine, Water, mix, pickPalette, ridgePath, ridgePoints } from "./sceneKit";

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const f1 = (n) => n.toFixed(1);

/** The light sits off to one side so it never hides behind the subject. */
function placeLight(r, yMin, yMax) {
  const left = r() < 0.5;
  return { x: left ? 22 + r() * 48 : 130 + r() * 48, y: yMin + r() * (yMax - yMin) };
}

/** A rocky outcrop rising on one side of the foreground. */
function Outcrop({ id, r, pal, side, y = 150, amp = 40 }) {
  const pts = ridgePoints(r, { y, amp, peaks: 1, detail: 6 }).map(([x, py]) => {
    const t = side === "left" ? 1 - x / 110 : (x - 90) / 110;
    const k = Math.max(0, Math.min(1, t)) ** 1.6;
    return [x, y - (y - py) * k];
  });
  const d = ridgePath(pts);
  const color = mix(pal.land, "#000000", 0.25);
  return (
    <g>
      <path d={d} fill={color} />
      <TexturedBand id={`${id}-t`} tex="rock" color={mix(pal.light, color, 0.6)} opacity="0.22" y0={y - amp - 4} y1={152} fade={0.02} size={55} x={r() * 99} sy={0.7} d={d} blend="screen" />
    </g>
  );
}

function fire(r, id) {
  const pal = pickPalette("Fire", r);
  const horizon = 90 + r() * 14;
  const light = placeLight(r, 26, 46);
  const glowX = 40 + r() * 120;
  return {
    pal,
    light,
    horizon,
    back: (
      <>
        <Sky id={`${id}-sky`} pal={pal} light={light} horizon={horizon} />
        <LightSource id={`${id}-sun`} r={r} x={light.x} y={light.y} pal={pal} size={9} />
        <Clouds id={`${id}-smoke`} r={r} pal={{ ...pal, haze: mix(pal.land, pal.sky[1], 0.5) }} y0={0} y1={62} opacity={0.75} lit={0.35} squash={0.5} className="ca-anim ca-drift-slow" />
        <LightGlow id={`${id}-glow`} x={light.x} y={light.y} pal={pal} size={9} />
        <Ridge id={`${id}-far`} r={r} pal={pal} light={light} y={horizon - 4} amp={26} depth={0.85} peaks={2} />
        <Ridge id={`${id}-mid`} r={r} pal={pal} light={light} y={horizon + 10} amp={34} depth={0.5} peaks={1} rough={0.56} />
        {/* lava light pooling at the foot of the slopes */}
        <defs>
          <radialGradient id={`${id}-lava`} cx={glowX} cy={horizon + 22} r="80" gradientTransform={`translate(${glowX} ${horizon + 22}) scale(1.6 0.5) translate(${-glowX} ${-(horizon + 22)})`} gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#ff7a2a" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ff7a2a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="-20" y={horizon - 10} width="240" height="80" fill={`url(#${id}-lava)`} style={{ mixBlendMode: "screen" }} />
        <Ridge id={`${id}-near`} r={r} pal={pal} light={light} y={134} amp={14} depth={0.08} peaks={1} texOpacity={0.55} />
      </>
    ),
    front: (
      <>
        <Fog id={`${id}-fog`} r={r} color={mix(pal.land, pal.haze, 0.25)} y0={112} y1={152} opacity={0.55} />
        <Particles id={`${id}-emb`} r={r} color="#ffb35c" count={20} y0={20} y1={145} size={[0.35, 1.1]} glow />
      </>
    ),
  };
}

function water(r, id) {
  const pal = pickPalette("Water", r);
  const horizon = 82 + r() * 16;
  const light = placeLight(r, 22, 42);
  const side = light.x < 100 ? "right" : "left";
  return {
    pal,
    light,
    horizon,
    back: (
      <>
        <Sky id={`${id}-sky`} pal={pal} light={light} horizon={horizon} />
        {pal.lightKind === "moon" && (
          <Particles id={`${id}-stars`} r={r} color="#eaf6ff" count={22} y0={2} y1={horizon - 20} size={[0.2, 0.55]} className="ca-anim ca-twinkle" />
        )}
        <LightSource id={`${id}-moon`} r={r} x={light.x} y={light.y} pal={pal} size={pal.lightKind === "moon" ? 9 : 10} />
        <Clouds id={`${id}-cl`} r={r} pal={pal} y0={6} y1={horizon - 14} opacity={0.5} squash={0.32} lit={0.55} className="ca-anim ca-drift-slow" />
        <LightGlow id={`${id}-glow`} x={light.x} y={light.y} pal={pal} size={10} />
        <Ridge id={`${id}-coast`} r={r} pal={pal} light={light} y={horizon + 0.5} amp={13} depth={0.82} peaks={2} texOpacity={0.25} />
        <Water id={`${id}-sea`} r={r} pal={pal} horizon={horizon} light={light} />
        <Outcrop id={`${id}-rock`} r={r} pal={pal} side={side} amp={34 + r() * 18} />
      </>
    ),
    front: (
      <>
        <Fog id={`${id}-mist`} r={r} color={mix(pal.haze, "#ffffff", 0.2)} y0={horizon - 6} y1={horizon + 26} opacity={0.35} />
        <Particles id={`${id}-spray`} r={r} color="#e6f6ff" count={8} y0={horizon} y1={148} size={[0.3, 0.8]} />
      </>
    ),
  };
}

function earth(r, id) {
  const pal = pickPalette("Earth", r);
  const horizon = 86 + r() * 14;
  const light = placeLight(r, 20, 40);
  return {
    pal,
    light,
    horizon,
    back: (
      <>
        <Sky id={`${id}-sky`} pal={pal} light={light} horizon={horizon} />
        <LightSource id={`${id}-sun`} r={r} x={light.x} y={light.y} pal={pal} size={10} />
        <Clouds id={`${id}-cl`} r={r} pal={pal} y0={4} y1={56} opacity={0.6} squash={0.4} lit={0.75} className="ca-anim ca-drift-slow" />
        <LightGlow id={`${id}-glow`} x={light.x} y={light.y} pal={pal} size={10} />
        <Ridge id={`${id}-far`} r={r} pal={pal} light={light} y={horizon - 6} amp={30} depth={0.88} peaks={3} rough={0.58} />
        <Ridge id={`${id}-hills`} r={r} pal={pal} light={light} y={horizon + 8} amp={16} depth={0.6} peaks={2} rough={0.45} tex="foliage" texOpacity={0.35} />
        <TreeLine id={`${id}-trees`} r={r} pal={pal} y={horizon + 16} height={8} depth={0.45} />
        <Ridge id={`${id}-meadow`} r={r} pal={pal} light={light} y={138} amp={9} depth={0.12} peaks={1} rough={0.4} tex="foliage" texOpacity={0.55} />
        <TreeLine id={`${id}-near`} r={r} pal={pal} y={150} height={16} depth={0.04} density={0.6} />
      </>
    ),
    front: (
      <>
        <Fog id={`${id}-haze`} r={r} color={pal.haze} y0={horizon - 2} y1={horizon + 30} opacity={0.3} />
        <Particles id={`${id}-pollen`} r={r} color={mix(pal.light, "#ffe58a", 0.5)} count={14} y0={30} y1={140} size={[0.3, 0.8]} glow />
      </>
    ),
  };
}

function air(r, id) {
  const pal = pickPalette("Air", r);
  const horizon = 96 + r() * 12;
  const light = placeLight(r, 18, 38);
  return {
    pal,
    light,
    horizon,
    back: (
      <>
        <Sky id={`${id}-sky`} pal={pal} light={light} horizon={horizon} />
        {pal.lightKind === "moon" && <Particles id={`${id}-stars`} r={r} color="#f4f8ff" count={18} y0={2} y1={60} size={[0.2, 0.5]} className="ca-anim ca-twinkle" />}
        <LightSource id={`${id}-sun`} r={r} x={light.x} y={light.y} pal={pal} size={10} />
        {/* high, thin cirrus */}
        <Clouds id={`${id}-cirrus`} r={r} pal={pal} y0={4} y1={46} opacity={0.45} squash={0.22} size={190} lit={0.85} className="ca-anim ca-drift" />
        <LightGlow id={`${id}-glow`} x={light.x} y={light.y} pal={pal} size={10} />
        <Ridge id={`${id}-peaks`} r={r} pal={pal} light={light} y={horizon + 2} amp={44} depth={0.68} peaks={3} rough={0.6} texOpacity={0.35} />
        {/* the sea of clouds the peaks rise out of */}
        <rect x="-20" y={horizon + 6} width="240" height="70" fill={mix(pal.haze, pal.sky[1], 0.25)} />
        <Clouds id={`${id}-sea`} r={r} pal={pal} y0={horizon - 12} y1={152} opacity={1} squash={0.5} size={130} lit={0.8} className="ca-anim ca-drift-slow" />
        <Clouds id={`${id}-sea2`} r={r} pal={pal} y0={horizon + 14} y1={152} opacity={0.9} squash={0.6} size={110} lit={0.9} />
      </>
    ),
    front: (
      <>
        {/* wind streaks and distant birds */}
        <g opacity="0.35" className="ca-anim ca-drift">
          {range(4, (i) => {
            const y = 20 + r() * 70;
            const x = r() * 140;
            return <path key={i} d={`M${f1(x)} ${f1(y)} q30 ${f1(-2 - r() * 3)} ${f1(60 + r() * 30)} 0`} fill="none" stroke="#ffffff" strokeWidth="0.35" strokeLinecap="round" />;
          })}
        </g>
        <g fill="none" stroke={mix(pal.land, "#000000", 0.4)} strokeWidth="0.55" strokeLinecap="round" opacity="0.7">
          {range(3 + Math.floor(r() * 3), (i) => {
            const x = 20 + r() * 160;
            const y = 18 + r() * 40;
            const s = 1.4 + r() * 1.6;
            return <path key={i} d={`M${f1(x - s)} ${f1(y - s * 0.4)} q${f1(s * 0.5)} ${f1(s * 0.1)} ${f1(s)} ${f1(s * 0.4)} q${f1(s * 0.5)} ${f1(-s * 0.3)} ${f1(s)} ${f1(-s * 0.4)}`} />;
          })}
        </g>
      </>
    ),
  };
}

/** Broken columns standing in the mid-ground of the ruins. */
function Ruins({ id, r, pal, light, horizon }) {
  const xs = [12 + r() * 28, 40 + r() * 16, 146 + r() * 16, 168 + r() * 24];
  return (
    <g>
      {xs.map((x, i) => {
        const w = 6 + r() * 4;
        const base = horizon + 22 + r() * 6;
        const h = 26 + r() * 38;
        const top = base - h;
        let crown = "";
        for (let k = 0; k <= 4; k++) crown += ` L${f1(x + w - (k * w) / 4)} ${f1(top + (r() - 0.5) * 6 + (k === 2 ? r() * 6 : 0))}`;
        const d = `M${f1(x)} ${f1(base)} L${f1(x + w)} ${f1(base)}${crown} Z`;
        const color = mix(pal.land, pal.haze, 0.38 - i * 0.02);
        const litLeft = light.x < x;
        return (
          <g key={i}>
            <path d={d} fill={color} />
            <rect x={litLeft ? x : x + w * 0.62} y={top + 2} width={w * 0.38} height={h - 2} fill={pal.light} opacity="0.12" />
            <TexturedBand id={`${id}-c${i}`} tex="rock" color="#000000" opacity="0.35" y0={top - 4} y1={base + 1} fade={0.02} size={30} x={r() * 50} d={d} blend="multiply" />
            <rect x={x - 1} y={base - 1.6} width={w + 2} height="1.6" fill={mix(color, "#000000", 0.3)} />
          </g>
        );
      })}
    </g>
  );
}

function neutral(r, id) {
  const pal = pickPalette("Neutral", r);
  const horizon = 92 + r() * 10;
  const light = placeLight(r, 22, 40);
  return {
    pal,
    light,
    horizon,
    back: (
      <>
        <Sky id={`${id}-sky`} pal={pal} light={light} horizon={horizon} />
        <LightSource id={`${id}-sun`} r={r} x={light.x} y={light.y} pal={pal} size={8} />
        <Clouds id={`${id}-overcast`} r={r} pal={pal} y0={0} y1={70} opacity={0.75} squash={0.45} lit={0.45} className="ca-anim ca-drift-slow" />
        <LightGlow id={`${id}-glow`} x={light.x} y={light.y} pal={pal} size={8} />
        <Ridge id={`${id}-far`} r={r} pal={pal} light={light} y={horizon - 2} amp={20} depth={0.85} peaks={2} />
        <Ruins id={`${id}-ruins`} r={r} pal={pal} light={light} horizon={horizon} />
        <Ridge id={`${id}-ground`} r={r} pal={pal} light={light} y={140} amp={10} depth={0.12} peaks={1} rough={0.45} texOpacity={0.5} />
      </>
    ),
    front: (
      <>
        <Fog id={`${id}-fog`} r={r} color={mix(pal.haze, "#ffffff", 0.1)} y0={horizon} y1={150} opacity={0.5} />
        <Particles id={`${id}-dust`} r={r} color={mix(pal.light, "#ffffff", 0.4)} count={12} y0={20} y1={140} size={[0.25, 0.7]} />
      </>
    ),
  };
}

export const SCENES = { Fire: fire, Water: water, Earth: earth, Air: air, Neutral: neutral };

/** Builds the scene for an element (falls back to Neutral). */
export function buildScene(element, r, id) {
  return (SCENES[element] ?? neutral)(r, id);
}
