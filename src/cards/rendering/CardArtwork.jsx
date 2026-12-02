import React, { useId } from "react";
import { ELEMENT_THEMES } from "../themes/themes";

// Painterly card illustrations, drawn as layered SVG.
//
// Every illustration is built the same way, back to front:
//   1. sky        — a deep gradient with a light source (sun, moon, window)
//   2. far layers — mountains / sea / clouds / pillars fading into the haze
//   3. light      — god rays and a halo behind the subject
//   4. subject    — backlit: dark body, rim light on its edges, glowing
//                   details (eyes, runes, blades, magic)
//   5. foreground — fog, embers, motes, foreground rocks or flames
//   6. grade      — vignette and a warm/cool colour wash
//
// Details vary per card (seeded from its art seed), so no two cards match.
// Artwork is purely visual: nothing here reads or changes gameplay data.

export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mixes two #rrggbb colours (amount 0 → a, 1 → b). */
function mix(a, b, amount) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * amount).toString(16).padStart(2, "0")).join("")}`;
}

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

// ===================================================================== scenes
// Each scene receives { r (seeded random), c (colours), u (gradient/filter ids) }.

function FireScene({ r, c, u }) {
  const ridge = (y, h, jag, fill, op) => {
    let d = `M0 ${y}`;
    for (let x = 0; x <= 200; x += 12 + r() * 10) d += ` L${x.toFixed(1)} ${(y - r() * h - (r() < jag ? h * 0.6 : 0)).toFixed(1)}`;
    return <path d={`${d} L200 ${y} V150 H0 Z`} fill={fill} opacity={op} />;
  };
  const vx = 130 + r() * 40;
  return (
    <g>
      <circle cx={vx - 70} cy={38} r={30} fill={c.halo} opacity="0.18" />
      {ridge(92, 22, 0.3, mix(c.sky[1], c.sky[2], 0.25), 0.55)}
      {ridge(104, 18, 0.2, mix(c.sky[0], c.sky[1], 0.55), 0.85)}
      {/* volcano with a glowing crater and lava runs */}
      <path d={`M${vx - 46} 112 L${vx - 8} 56 L${vx + 8} 54 L${vx + 48} 112 Z`} fill="#1c0603" />
      <path d={`M${vx - 8} 56 L${vx + 8} 54 L${vx + 4} 60 L${vx - 4} 61 Z`} fill={c.accent} filter={`url(#${u.glow})`} />
      <path d={`M${vx - 2} 60 C${vx - 6} 74 ${vx - 14} 86 ${vx - 22} 108 M${vx + 3} 60 C${vx + 6} 78 ${vx + 2} 92 ${vx + 10} 110`} stroke="#ff8a3a" strokeWidth="1.2" fill="none" filter={`url(#${u.glow})`} opacity="0.9" />
      {/* smoke plume */}
      <g filter={`url(#${u.soft})`} className="ca-anim ca-drift-slow" opacity="0.55">
        {range(5, (i) => (
          <ellipse key={i} cx={vx - 4 - i * 10 + r() * 6} cy={44 - i * 8} rx={8 + i * 5} ry={5 + i * 2.5} fill="#2b1410" />
        ))}
      </g>
      {/* cracked basalt plain */}
      <path d="M0 116 Q50 106 100 114 T200 110 V150 H0 Z" fill="#110402" />
      {range(4, (i) => {
        const x = 10 + r() * 180;
        return <path key={i} d={`M${x} 124 l${4 + r() * 6} ${3 + r() * 4} l${-2 + r() * 8} ${4 + r() * 4} l${6 + r() * 8} ${2 + r() * 3}`} stroke="#ff7a2f" strokeWidth="0.8" fill="none" opacity="0.85" filter={`url(#${u.glow})`} />;
      })}
      {/* foreground flames at the edges */}
      {[8, 190, 20 + r() * 20, 170 - r() * 20].map((x, i) => {
        const h = 26 + r() * 24;
        const w = 14 + r() * 8;
        return (
          <g key={i} className="ca-anim ca-flicker" style={{ animationDelay: `${r() * 1.4}s` }} filter={`url(#${u.glow})`}>
            <path d={`M${x} 152 C${x - w} ${152 - h * 0.45} ${x - w / 3} ${152 - h * 0.75} ${x} ${152 - h} C${x + w / 3} ${152 - h * 0.75} ${x + w} ${152 - h * 0.45} ${x} 152 Z`} fill="#c2410c" opacity="0.8" />
            <path d={`M${x} 152 C${x - w / 2} ${152 - h * 0.35} ${x - w / 6} ${152 - h * 0.5} ${x} ${152 - h * 0.62} C${x + w / 6} ${152 - h * 0.5} ${x + w / 2} ${152 - h * 0.35} ${x} 152 Z`} fill="#ffd08a" opacity="0.9" />
          </g>
        );
      })}
    </g>
  );
}

function WaterScene({ r, c, u }) {
  const mx = 40 + r() * 120;
  const wave = (y, amp, color, op, cls, crest) => {
    const phase = r() * 40;
    const d = `M${-60 + phase} ${y} q12.5 ${-amp} 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0`;
    return (
      <g className={`ca-anim ${cls}`}>
        <path d={`${d} V150 H-60 Z`} fill={color} opacity={op} />
        <path d={d} fill="none" stroke={crest} strokeWidth="0.8" strokeOpacity="0.55" />
      </g>
    );
  };
  return (
    <g>
      {range(14, (i) => (
        <circle key={i} className="ca-anim ca-twinkle" cx={r() * 200} cy={r() * 60} r={0.4 + r() * 0.7} fill="#e6f6ff" style={{ animationDelay: `${r() * 2}s` }} />
      ))}
      {/* moon and halo */}
      <circle cx={mx} cy={30} r={34} fill={c.halo} opacity="0.12" />
      <circle cx={mx} cy={30} r={13} fill="#e9f7ff" />
      <circle cx={mx + 4} cy={27} r={11} fill="#cbe9f7" opacity="0.5" />
      {/* distant sea cliffs */}
      <path d={`M0 96 L10 74 L24 70 L32 82 L40 96 Z`} fill={mix(c.sky[0], c.sky[1], 0.6)} />
      <path d={`M150 98 L160 66 L176 60 L186 72 L200 70 V98 Z`} fill={mix(c.sky[0], c.sky[1], 0.45)} />
      {/* moonlight path on the water */}
      <g opacity="0.75">
        {range(9, (i) => (
          <rect key={i} className="ca-anim ca-shimmer" x={mx - 6 - i * 1.6 + r() * 4} y={98 + i * 5} width={10 + i * 3} height="1.2" rx="0.6" fill="#e9f7ff" style={{ animationDelay: `${r() * 2}s` }} />
        ))}
      </g>
      {wave(98, 4, "#05263a", 0.95, "ca-drift-slow", "#7fdcff")}
      {wave(112, 6, "#063450", 0.95, "ca-drift", "#a8e8ff")}
      {wave(128, 8, "#0a4766", 0.95, "ca-drift-slow", "#c9f1ff")}
      <rect x="0" y="86" width="200" height="22" fill={c.sky[1]} opacity="0.25" filter={`url(#${u.soft})`} />
      {range(6, (i) => (
        <circle key={i} className="ca-anim ca-rise" cx={10 + r() * 180} cy={118 + r() * 28} r={0.8 + r() * 1.6} fill="none" stroke="#c9f1ff" strokeWidth="0.6" style={{ animationDelay: `${r() * 3}s` }} />
      ))}
    </g>
  );
}

function EarthScene({ r, c, u }) {
  const layer = (base, h, fill) => {
    let d = `M0 ${base}`;
    for (let x = 0; x <= 210; x += 22 + r() * 18) d += ` L${x.toFixed(1)} ${(base - h * (0.4 + r() * 0.6)).toFixed(1)}`;
    return <path d={`${d} L210 ${base} V150 H0 Z`} fill={fill} />;
  };
  const pines = (y, n, fill) =>
    range(n, (i) => {
      const x = (i / n) * 200 + r() * 12;
      const h = 10 + r() * 12;
      return <path key={i} d={`M${x} ${y - h} L${x + h * 0.32} ${y} L${x - h * 0.32} ${y} Z M${x} ${y - h * 1.25} L${x + h * 0.22} ${y - h * 0.5} L${x - h * 0.22} ${y - h * 0.5} Z`} fill={fill} />;
    });
  return (
    <g>
      {/* low sun and god rays */}
      <circle cx="150" cy="40" r="16" fill="#fff0c4" opacity="0.85" />
      <circle cx="150" cy="40" r="40" fill={c.halo} opacity="0.18" />
      <g opacity="0.16">
        {range(5, (i) => (
          <path key={i} d={`M150 40 L${-20 + i * 38} 150 L${-6 + i * 38} 150 Z`} fill="#fff6d6" />
        ))}
      </g>
      {layer(86, 34, mix(c.sky[1], c.sky[2], 0.55))}
      {layer(100, 30, mix(c.sky[0], c.sky[1], 0.75))}
      {pines(104, 16, mix(c.sky[0], "#000000", 0.2))}
      {layer(118, 18, "#0c1307")}
      <rect x="0" y="94" width="200" height="18" fill={c.sky[2]} opacity="0.18" filter={`url(#${u.soft})`} />
      {/* glowing crystal clusters */}
      {[18 + r() * 20, 170 - r() * 20].map((x, k) => (
        <g key={k} className="ca-anim ca-shimmer" style={{ animationDelay: `${k * 0.8}s` }}>
          {[-7, 0, 6].map((dx, i) => {
            const h = 12 + r() * 16;
            const lean = (dx / 7) * 4;
            return (
              <g key={i}>
                <path d={`M${x + dx - 3} 140 L${x + dx + lean} ${140 - h} L${x + dx + 3} 140 Z`} fill={c.accent} opacity="0.9" />
                <path d={`M${x + dx + lean} ${140 - h} L${x + dx + 3} 140 L${x + dx} 140 Z`} fill="#ffffff" opacity="0.35" />
              </g>
            );
          })}
          <ellipse cx={x} cy={140} rx={14} ry={4} fill={c.accent} opacity="0.35" filter={`url(#${u.soft})`} />
        </g>
      ))}
      <path d="M0 136 Q60 128 120 134 T200 132 V150 H0 Z" fill="#070b04" />
      {range(8, (i) => (
        <circle key={i} className="ca-anim ca-rise" cx={10 + r() * 180} cy={80 + r() * 60} r={0.6 + r() * 0.9} fill="#f6ffd6" opacity="0.8" style={{ animationDelay: `${r() * 3}s` }} />
      ))}
    </g>
  );
}

function AirScene({ r, c, u }) {
  const cloudBank = (y, s, top, bottom, op, cls) => (
    <g className={`ca-anim ${cls}`} opacity={op}>
      {range(9, (i) => {
        const x = -20 + i * 28 + r() * 10;
        const rr = (10 + r() * 10) * s;
        return <circle key={i} cx={x} cy={y - r() * 6} r={rr} fill={`url(#${u.cloud})`} />;
      })}
      <rect x="-30" y={y} width="260" height="60" fill={bottom} />
      <rect x="-30" y={y - 2} width="260" height="4" fill={top} opacity="0.4" />
    </g>
  );
  const rock = (x, y, s) => (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-14 0 L14 0 L8 8 L3 18 L-2 12 L-6 16 L-10 6 Z" fill={mix(c.sky[0], "#000000", 0.3)} />
      <path d="M-15 0 Q0 -4 15 0 L14 2 L-14 2 Z" fill="#5f8f6a" />
    </g>
  );
  return (
    <g>
      <circle cx="160" cy="26" r="40" fill="#ffffff" opacity="0.18" />
      <circle cx="160" cy="26" r="12" fill="#ffffff" opacity="0.9" />
      {rock(36 + r() * 20, 50 + r() * 10, 0.8)}
      {rock(150 + r() * 20, 64 + r() * 8, 0.55)}
      {range(3, (i) => {
        const x = 30 + r() * 140;
        const y = 22 + r() * 30;
        return <path key={i} d={`M${x} ${y} q3 -2.5 6 0 q3 -2.5 6 0`} fill="none" stroke="#1d2836" strokeWidth="0.9" opacity="0.7" />;
      })}
      {cloudBank(102, 1, "#ffffff", mix(c.sky[2], "#ffffff", 0.3), 0.55, "ca-drift-slow")}
      {range(4, (i) => (
        <path
          key={i}
          className="ca-anim ca-swirl"
          d={`M${-10 + r() * 20} ${62 + i * 14} C 50 ${44 + i * 14}, 90 ${94 + i * 10}, 140 ${66 + i * 12} S 200 ${54 + i * 14}, 215 ${70 + i * 10}`}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.5 - i * 0.09}
          strokeWidth={1.6 - i * 0.3}
          strokeLinecap="round"
          strokeDasharray="34 22"
          style={{ animationDelay: `${i * 0.4}s` }}
        />
      ))}
      {cloudBank(126, 1.3, "#ffffff", mix(c.sky[1], "#ffffff", 0.15), 0.9, "ca-drift")}
    </g>
  );
}

function NeutralScene({ r, c, u }) {
  return (
    <g>
      {/* arched window pouring light into the hall */}
      <path d="M86 98 V44 Q100 22 114 44 V98 Z" fill={c.halo} opacity="0.35" />
      <path d="M90 98 V46 Q100 30 110 46 V98 Z" fill="#fff6dc" opacity="0.35" />
      <path d="M100 30 V98 M90 64 H110" stroke="#0b0c10" strokeWidth="1.5" />
      <g opacity="0.12">
        <path d="M88 52 L40 150 L160 150 L112 52 Z" fill="#fff6dc" />
      </g>
      {/* receding pillars */}
      {[-1, 1].map((side) =>
        range(3, (i) => {
          const x = 100 + side * (24 + i * 26);
          const w = 8 + i * 6;
          return (
            <g key={`${side}${i}`}>
              <rect x={x - w / 2} y={20 - i * 12} width={w} height={130} fill={mix("#15171c", "#000000", i * 0.15)} />
              <rect x={side < 0 ? x + w / 2 - 1.5 : x - w / 2} y={20 - i * 12} width="1.5" height={130} fill={c.accent} opacity={0.25 - i * 0.05} />
            </g>
          );
        })
      )}
      {/* floor and rune circle */}
      <path d="M0 112 L200 112 V150 H0 Z" fill="#0c0d10" />
      {range(6, (i) => (
        <line key={i} x1={100} y1={112} x2={-60 + i * 64} y2={150} stroke="#ffffff" strokeOpacity="0.05" />
      ))}
      <g filter={`url(#${u.glow})`}>
        <ellipse cx="100" cy="130" rx="62" ry="12" fill="none" stroke={c.accent} strokeWidth="1.2" opacity="0.7" />
        <ellipse cx="100" cy="130" rx="50" ry="9" fill="none" stroke={c.accent} strokeWidth="0.7" strokeDasharray="3 4" opacity="0.6" className="ca-anim ca-swirl" />
      </g>
      {range(10, (i) => (
        <circle key={i} className="ca-anim ca-twinkle" cx={70 + r() * 60} cy={40 + r() * 80} r={0.6 + r() * 0.6} fill="#fff6dc" style={{ animationDelay: `${r() * 2}s` }} />
      ))}
    </g>
  );
}

const SCENES = { Fire: FireScene, Water: WaterScene, Earth: EarthScene, Air: AirScene, Neutral: NeutralScene };

// =================================================================== subjects
// Drawn around (0,0). `p` = { u: ids, c: colours, element }.

/** A backlit shape: dark body plus a glowing rim along its edge. */
const Lit = ({ d, u, fill, rim = 1, op = 0.85 }) => (
  <g>
    <path d={d} fill={fill ?? `url(#${u.body})`} />
    <path d={d} fill="none" stroke={`url(#${u.rim})`} strokeWidth={rim} strokeOpacity={op} strokeLinejoin="round" />
  </g>
);

const Glint = ({ x, y, s = 1 }) => (
  <path className="ca-anim ca-twinkle" d={`M${x} ${y - 4 * s} L${x + 0.8 * s} ${y - 0.8 * s} L${x + 4 * s} ${y} L${x + 0.8 * s} ${y + 0.8 * s} L${x} ${y + 4 * s} L${x - 0.8 * s} ${y + 0.8 * s} L${x - 4 * s} ${y} L${x - 0.8 * s} ${y - 0.8 * s} Z`} fill="#ffffff" />
);

function ElementGlyph({ element, color, s = 1 }) {
  const d = {
    Fire: "M0 -12c2 6 7 8 7 15a7 7 0 0 1-14 0c0-4 2-6 4-8 0 3 1 4 3 5-1-4 0-8 0-12Z",
    Water: "M0 -12c5 6 8 10 8 14a8 8 0 0 1-16 0c0-4 3-8 8-14Z",
    Earth: "M-11 9 -3 -8 2 1 5 -3 11 9Z",
    Air: "M-10 -4h12a4 4 0 1 0-4-4 M-10 2h16a4 4 0 1 1-4 4 M-10 8h8",
    Neutral: "M0 -11 10 0 0 11-10 0Z",
  }[element];
  const stroke = element === "Air";
  return <path d={d} transform={`scale(${s})`} fill={stroke ? "none" : color} stroke={stroke ? color : "none"} strokeWidth={stroke ? 2.4 : 0} strokeLinecap="round" />;
}

/** Rotating magic circle with rune ticks — sits behind spell sigils. */
const MagicCircle = ({ c, u, rr = 44, tilt = 1 }) => (
  <g transform={`scale(1 ${tilt})`} filter={`url(#${u.glow})`}>
    <circle r={rr} fill="none" stroke={c.accent} strokeWidth="1.2" opacity="0.8" />
    <circle r={rr - 6} fill="none" stroke={c.accent} strokeWidth="0.6" opacity="0.6" strokeDasharray="2 3" className="ca-anim ca-swirl" />
    {range(12, (i) => {
      const a = (i / 12) * Math.PI * 2;
      return <path key={i} d={`M${Math.cos(a) * (rr - 3)} ${Math.sin(a) * (rr - 3)} l${Math.cos(a + 1.2) * 3} ${Math.sin(a + 1.2) * 3}`} stroke={c.accent} strokeWidth="1" opacity="0.8" />;
    })}
    <path d={`M0 ${-rr + 8} L${(rr - 8) * 0.87} ${(rr - 8) * 0.5} L${-(rr - 8) * 0.87} ${(rr - 8) * 0.5} Z`} fill="none" stroke={c.accent} strokeWidth="0.6" opacity="0.45" />
  </g>
);

const SUBJECTS = {
  // ------------------------------------------------------------- characters
  warrior: ({ u, c, element }) => (
    <g>
      {/* cape */}
      <Lit u={u} d="M-48 76 C-56 40 -44 6 -24 -2 L24 -2 C44 6 56 40 48 76 Z" fill={`url(#${u.cloth})`} />
      {/* raised sword */}
      <g transform="translate(22 18) rotate(-28)">
        <path d="M-3.2 0 L-3.2 -78 L0 -86 L3.2 -78 L3.2 0 Z" fill={`url(#${u.steel})`} />
        <path d="M0 -84 V-2" stroke={c.accent} strokeWidth="1.1" filter={`url(#${u.glow})`} />
        <path d="M-12 0 H12 L10 4 H-10 Z" fill={`url(#${u.gold})`} />
        <rect x="-2" y="4" width="4" height="12" fill="#2a1a10" />
        <circle cy="18" r="3" fill={`url(#${u.gold})`} />
      </g>
      {/* torso armour */}
      <Lit u={u} d="M-34 76 C-36 44 -30 18 -18 10 L-10 4 L10 4 L18 10 C30 18 36 44 34 76 Z" fill={`url(#${u.armour})`} />
      <path d="M0 8 V76 M-22 30 Q0 40 22 30 M-26 50 Q0 60 26 50" stroke="#000" strokeOpacity="0.5" fill="none" />
      <path d="M-20 28 Q0 38 20 28" stroke="#ffffff" strokeOpacity="0.18" fill="none" />
      {/* pauldrons */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <Lit u={u} d={`M${s * 8} 6 C${s * 18} -2 ${s * 38} 2 ${s * 40} 18 C${s * 30} 22 ${s * 18} 20 ${s * 10} 16 Z`} fill={`url(#${u.armour})`} />
          <path d={`M${s * 14} 6 C${s * 24} 2 ${s * 34} 6 ${s * 38} 14`} stroke="#ffffff" strokeOpacity="0.35" fill="none" />
          <path d={`M${s * 12} 12 C${s * 22} 9 ${s * 32} 12 ${s * 37} 18`} stroke="#000" strokeOpacity="0.5" fill="none" />
        </g>
      ))}
      {/* helm with plume */}
      <path d="M0 -38 C10 -56 30 -58 42 -46 C30 -48 18 -42 8 -32" fill={`url(#${u.cloth})`} />
      <path d="M2 -40 C12 -52 26 -54 36 -48" stroke={c.accent} strokeOpacity="0.5" fill="none" />
      {/* great helm: dome, brow ridge, cheek guards, breathing holes */}
      <Lit u={u} d="M-15 -6 C-18 -24 -12 -38 0 -40 C12 -38 18 -24 15 -6 L11 4 L-11 4 Z" fill={`url(#${u.armour})`} />
      <path d="M-14 -20 C-8 -24 8 -24 14 -20 L14 -16 C8 -19 -8 -19 -14 -16 Z" fill="#0a0b0e" />
      <path d="M-11 -17.5 H11" stroke={c.accent} strokeWidth="1.8" strokeLinecap="round" filter={`url(#${u.glow})`} />
      <path d="M0 -40 V-21 M0 -15 V3" stroke="#000" strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M-15 -12 L-8 -10 L-9 2 M15 -12 L8 -10 L9 2" stroke="#000" strokeOpacity="0.5" fill="none" />
      {[-5, -3, 3, 5].map((x) => (
        <circle key={x} cx={x} cy={-6} r="0.7" fill="#000" />
      ))}
      <path d="M-11 -32 C-8 -37 -4 -39 0 -39.5" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      {/* kite shield on the left arm */}
      <g transform="translate(-30 40) rotate(-8)">
        <Lit u={u} d="M0 -22 L18 -16 C18 6 10 18 0 26 C-10 18 -18 6 -18 -16 Z" fill={`url(#${u.metal})`} rim={1.2} />
        <path d="M0 -16 L12 -12 C12 4 6 13 0 19 C-6 13 -12 4 -12 -12 Z" fill="#0b0c10" />
        <g transform="translate(0 2) scale(0.8)">
          <ElementGlyph element={element} color={c.accent} />
        </g>
      </g>
    </g>
  ),
  mage: ({ u, c }) => (
    <g>
      {/* staff with a casting crystal */}
      <path d="M36 80 L30 -42" stroke="#3a2614" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M36 80 L30 -42" stroke={c.accent} strokeWidth="0.6" strokeOpacity="0.5" />
      <g transform="translate(30 -50)">
        <circle r="18" fill={c.halo} opacity="0.25" className="ca-anim ca-pulse" />
        <g filter={`url(#${u.glow})`}>
          <path d="M0 -10 L5 0 L0 10 L-5 0 Z" fill={c.accent} />
          <ellipse rx="15" ry="5" fill="none" stroke={c.accent} strokeWidth="0.8" transform="rotate(-20)" className="ca-anim ca-swirl" strokeDasharray="6 4" />
          <ellipse rx="12" ry="4" fill="none" stroke="#ffffff" strokeWidth="0.5" opacity="0.6" transform="rotate(35)" />
        </g>
      </g>
      {/* robe and hood */}
      <Lit u={u} d="M-42 80 C-36 46 -28 18 -18 4 C-22 -16 -13 -36 0 -40 C13 -36 22 -16 18 4 C28 18 36 46 42 80 Z" fill={`url(#${u.cloth})`} />
      <path d="M0 0 V80 M-30 74 Q0 66 30 74" stroke={`url(#${u.gold})`} strokeWidth="1.4" fill="none" opacity="0.8" />
      <ellipse cx="0" cy="-14" rx="9" ry="11" fill="#030305" />
      <g filter={`url(#${u.glow})`}>
        <circle cx="-3.5" cy="-15" r="1.4" fill={c.accent} />
        <circle cx="3.5" cy="-15" r="1.4" fill={c.accent} />
      </g>
      {/* casting hand */}
      <g transform="translate(-30 14)">
        <circle r="9" fill={c.halo} opacity="0.35" className="ca-anim ca-pulse" />
        <circle r="3.5" fill="#ffffff" filter={`url(#${u.glow})`} />
        {range(5, (i) => (
          <path key={i} d={`M0 0 L${Math.cos(i * 1.25) * 12} ${Math.sin(i * 1.25) * 12}`} stroke={c.accent} strokeWidth="0.6" opacity="0.7" />
        ))}
      </g>
    </g>
  ),
  assassin: ({ u, c }) => (
    <g>
      {/* trailing scarf */}
      <path className="ca-anim ca-drift-slow" d="M10 -2 C30 -8 52 2 76 -10 C58 6 36 10 14 8 Z" fill={`url(#${u.cloth})`} />
      <Lit u={u} d="M-46 80 C-42 48 -32 26 -18 16 C-24 2 -20 -22 0 -32 C20 -22 24 2 18 16 C32 26 42 48 46 80 Z" />
      <path d="M-14 -4 C-6 -9 6 -9 14 -4 L12 4 C4 0 -4 0 -12 4 Z" fill="#14161c" />
      <g filter={`url(#${u.glow})`}>
        <path d="M-6 -11 l4 1.2 M6 -11 l-4 1.2" stroke={c.accent} strokeWidth="1.6" strokeLinecap="round" />
      </g>
      {/* crossed daggers */}
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${s * 10} 34) rotate(${s * 40})`}>
          <path d="M-2 0 L0 -40 L2 0 Z" fill={`url(#${u.steel})`} />
          <path d="M0 -38 V-2" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="0.5" />
          <rect x="-6" y="0" width="12" height="2.4" fill={`url(#${u.gold})`} />
          <rect x="-1.5" y="2.4" width="3" height="9" fill="#2a1a10" />
        </g>
      ))}
      <Glint x={-22} y={4} s={0.9} />
      <Glint x={24} y={2} s={0.7} />
      {/* smoke around the feet */}
      <g filter={`url(#${u.soft})`} opacity="0.6">
        {range(5, (i) => (
          <ellipse key={i} cx={-40 + i * 20} cy={76} rx={16} ry={6} fill="#1a1d24" />
        ))}
      </g>
    </g>
  ),
  guardian: ({ u, c, element }) => (
    <g>
      {/* spear behind */}
      <path d="M30 80 L36 -60" stroke="#3a2614" strokeWidth="3" />
      <path d="M36 -60 L32 -76 L40 -62 Z" fill={`url(#${u.steel})`} />
      {/* horned helm */}
      <path d="M-14 -30 C-26 -36 -32 -50 -28 -60 C-22 -48 -16 -42 -8 -38 Z M14 -30 C26 -36 32 -50 28 -60 C22 -48 16 -42 8 -38 Z" fill="#d8ccb0" />
      <Lit u={u} d="M-16 -14 C-18 -34 -10 -44 0 -46 C10 -44 18 -34 16 -14 Z" fill={`url(#${u.armour})`} />
      <path d="M-10 -26 H10" stroke={c.accent} strokeWidth="1.6" filter={`url(#${u.glow})`} />
      {/* tower shield */}
      <Lit u={u} d="M-40 -14 H40 V36 C40 58 0 80 0 80 C0 80 -40 58 -40 36 Z" fill={`url(#${u.metal})`} rim={1.4} />
      <path d="M-32 -6 H32 V34 C32 52 0 70 0 70 C0 70 -32 52 -32 34 Z" fill="#0b0c10" />
      <path d="M-32 -6 H32 V34 C32 52 0 70 0 70 C0 70 -32 52 -32 34 Z" fill="none" stroke={`url(#${u.gold})`} strokeWidth="1.4" />
      {range(6, (i) => (
        <circle key={i} cx={-36 + (i % 3) * 36} cy={i < 3 ? -10 : 40} r="1.6" fill={`url(#${u.gold})`} />
      ))}
      <g transform="translate(0 26) scale(2)" filter={`url(#${u.glow})`}>
        <ElementGlyph element={element} color={c.accent} />
      </g>
    </g>
  ),
  healer: ({ u, c }) => (
    <g>
      <path d="M0 -70 L-26 40 L26 40 Z" fill="#fff6d6" opacity="0.08" />
      <ellipse cx="0" cy="-46" rx="17" ry="4.5" fill="none" stroke="#fff6d6" strokeWidth="2.2" filter={`url(#${u.glow})`} className="ca-anim ca-shimmer" />
      {/* draped sleeves, hands lifted to either side */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <Lit u={u} fill={`url(#${u.cloth})`} d={`M${sd * 8} 6 C${sd * 22} 6 ${sd * 34} 0 ${sd * 42} -12 C${sd * 46} -4 ${sd * 44} 10 ${sd * 36} 22 C${sd * 30} 30 ${sd * 20} 30 ${sd * 12} 26 Z`} />
          <g transform={`translate(${sd * 44} -16)`}>
            <circle r="12" fill="#fff6d6" opacity="0.28" className="ca-anim ca-pulse" />
            <circle r="3.2" fill="#ffffff" filter={`url(#${u.glow})`} />
            {range(3, (i) => (
              <circle key={i} className="ca-anim ca-rise" cx={-4 + i * 4} cy={-6} r="0.9" fill="#fff6d6" style={{ animationDelay: `${i * 0.6}s` }} />
            ))}
          </g>
        </g>
      ))}
      <Lit u={u} fill={`url(#${u.cloth})`} d="M-36 80 C-30 44 -20 20 -12 10 C-18 -4 -14 -28 0 -32 C14 -28 18 -4 12 10 C20 20 30 44 36 80 Z" />
      <path d="M0 6 V80 M-26 70 Q0 62 26 70" stroke={`url(#${u.gold})`} strokeWidth="1.3" fill="none" opacity="0.85" />
      {/* hood opening: shadowed face lit softly from below */}
      <ellipse cx="0" cy="-12" rx="7.5" ry="9.5" fill="#060507" />
      <ellipse cx="0" cy="-7" rx="4.5" ry="3.5" fill="#fff6d6" opacity="0.14" />
      <path d="M-11 -24 C-6 -30 6 -30 11 -24" stroke={`url(#${u.rim})`} fill="none" />
    </g>
  ),
  beast: ({ u, c }) => (
    <g>
      {/* mane spikes */}
      <path d="M8 -26 L18 -50 L22 -24 L34 -44 L34 -16 L48 -30 L44 0 L60 -8 L52 20 Z" fill="#0b0c10" stroke={`url(#${u.rim})`} strokeWidth="1" />
      {/* head and neck, roaring to the left */}
      <Lit u={u} d="M60 80 C56 44 50 20 36 6 L40 -20 L26 -6 C18 -10 6 -10 -4 -6 L-18 -24 L-14 2 C-28 4 -42 10 -52 18 L-40 22 C-46 28 -46 34 -42 40 L-30 34 C-26 44 -20 50 -14 52 C-4 60 2 70 2 80 Z" />
      {/* jaw and fangs */}
      <path d="M-50 20 L-40 22 L-42 36 L-46 30 Z" fill="#4a0e0e" />
      <path d="M-46 20 l2 6 l2 -6 M-40 22 l1.6 5 l1.6 -5 M-42 36 l1.4 -5 l1.4 5" fill="#f2ece0" />
      <g filter={`url(#${u.glow})`}>
        <path d="M-16 0 l8 2" stroke={c.accent} strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {/* fur strokes */}
      {range(7, (i) => (
        <path key={i} d={`M${0 + i * 7} ${10 + i * 6} q6 4 12 2`} stroke={c.accent} strokeOpacity="0.35" fill="none" strokeWidth="0.7" />
      ))}
    </g>
  ),
  dragon: ({ u, c }) => {
    const wing = (s) => (
      <g transform={`scale(${s} 1)`}>
        <path d="M6 4 C-20 -34 -60 -54 -96 -46 C-80 -38 -72 -28 -70 -18 C-82 -20 -94 -12 -98 0 C-84 -4 -70 0 -62 6 C-74 8 -82 16 -84 26 C-58 12 -30 14 -6 26 Z" fill={`url(#${u.wing})`} />
        <path d="M6 4 C-20 -34 -60 -54 -96 -46 M6 6 C-30 -10 -60 -18 -98 0 M6 10 C-26 6 -56 10 -84 26" stroke={`url(#${u.rim})`} strokeWidth="1.1" fill="none" />
      </g>
    );
    return (
      <g>
        {wing(1)}
        {wing(-1)}
        {/* neck and body */}
        <Lit u={u} d="M-20 82 C-22 50 -14 30 -8 14 C-12 0 -14 -16 -8 -28 L-18 -48 L-4 -36 L0 -40 L4 -36 L18 -48 L8 -28 C14 -16 12 0 8 14 C14 30 22 50 20 82 Z" />
        {/* belly plates */}
        {range(6, (i) => (
          <path key={i} d={`M${-8 + i * 0.4} ${20 + i * 10} Q0 ${24 + i * 10} ${8 - i * 0.4} ${20 + i * 10}`} stroke={c.accent} strokeOpacity="0.4" fill="none" />
        ))}
        {/* horns and eyes */}
        <path d="M-8 -36 C-18 -48 -22 -60 -16 -70 C-14 -58 -8 -50 -2 -42 Z M8 -36 C18 -48 22 -60 16 -70 C14 -58 8 -50 2 -42 Z" fill="#d8ccb0" />
        <g filter={`url(#${u.glow})`}>
          <path d="M-6 -26 l4 2 M6 -26 l-4 2" stroke={c.accent} strokeWidth="2" strokeLinecap="round" />
        </g>
        {/* breath glow in the throat */}
        <circle cx="0" cy="-12" r="10" fill={c.halo} opacity="0.45" className="ca-anim ca-pulse" />
      </g>
    );
  },

  // -------------------------------------------------------------- equipment
  blade: ({ u, c }) => (
    <g transform="rotate(-24)">
      <path d="M-5 26 L-6 -54 L0 -70 L6 -54 L5 26 Z" fill={`url(#${u.steel})`} />
      <path d="M0 -66 V22" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="1" />
      <path d="M-5 -40 L5 -30 M-5 -20 L5 -10 M-5 0 L5 10" stroke={c.accent} strokeWidth="0.8" opacity="0.8" filter={`url(#${u.glow})`} />
      <path d="M-26 26 C-14 20 14 20 26 26 L22 34 C10 30 -10 30 -22 34 Z" fill={`url(#${u.gold})`} />
      <circle cx="0" cy="29" r="4" fill={c.accent} filter={`url(#${u.glow})`} />
      <rect x="-4" y="34" width="8" height="22" rx="1" fill="#2a1a10" />
      <path d="M-4 38 L4 42 M-4 44 L4 48 M-4 50 L4 54" stroke="#000" strokeOpacity="0.6" />
      <path d="M0 56 l8 8 -8 9 -8 -9 Z" fill={`url(#${u.gold})`} />
      <Glint x={2} y={-50} />
    </g>
  ),
  armour: ({ u, c }) => (
    <g>
      <path d="M-44 -30 L-18 -40 C-10 -32 10 -32 18 -40 L44 -30 L36 0 L28 -4 L26 44 C10 54 -10 54 -26 44 L-28 -4 L-36 0 Z" fill={`url(#${u.steel})`} />
      <path d="M-44 -30 L-18 -40 C-10 -32 10 -32 18 -40 L44 -30 L36 0 L28 -4 L26 44 C10 54 -10 54 -26 44 L-28 -4 L-36 0 Z" fill={`url(#${u.metal})`} opacity="0.55" />
      <path d="M0 -32 V50 M-24 6 C-8 14 8 14 24 6 M-24 26 C-8 34 8 34 24 26" stroke="#000" strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
      <path d="M-22 4 C-8 11 8 11 22 4" stroke="#ffffff" strokeOpacity="0.3" fill="none" />
      <path d="M-44 -30 L-18 -40 C-10 -32 10 -32 18 -40 L44 -30" stroke={`url(#${u.gold})`} strokeWidth="2" fill="none" />
      <circle cy="-14" r="6" fill={c.accent} filter={`url(#${u.glow})`} />
      {range(8, (i) => (
        <circle key={i} cx={i < 4 ? -30 + i * 3 : 21 + (i - 4) * 3} cy={-26 + (i % 4) * 7} r="1.1" fill={`url(#${u.gold})`} />
      ))}
      <Glint x={-14} y={-20} />
    </g>
  ),
  helmet: ({ u, c }) => (
    <g>
      {/* wings */}
      {[-1, 1].map((s) => (
        <path key={s} d={`M${s * 26} -10 C${s * 46} -30 ${s * 56} -44 ${s * 54} -58 C${s * 48} -46 ${s * 42} -42 ${s * 36} -40 C${s * 44} -34 ${s * 44} -24 ${s * 30} -14 Z`} fill={`url(#${u.gold})`} stroke="#000" strokeOpacity="0.4" />
      ))}
      <path d="M-30 34 C-34 -8 -22 -40 0 -42 C22 -40 34 -8 30 34 L18 42 V10 H-18 V42 Z" fill={`url(#${u.steel})`} />
      <path d="M-30 34 C-34 -8 -22 -40 0 -42 C22 -40 34 -8 30 34 L18 42 V10 H-18 V42 Z" fill={`url(#${u.metal})`} opacity="0.45" />
      <path d="M0 -42 V8" stroke={`url(#${u.gold})`} strokeWidth="3" />
      <path d="M-18 10 H18 M-5 10 V36 M5 10 V36" stroke="#000" strokeWidth="2.4" />
      <path d="M-15 14 H15" stroke={c.accent} strokeWidth="1.2" filter={`url(#${u.glow})`} />
      <path d="M-22 -14 C-14 -28 -6 -34 0 -36" stroke="#ffffff" strokeOpacity="0.4" fill="none" />
    </g>
  ),
  ring: ({ u, c }) => (
    <g>
      <ellipse cy="12" rx="36" ry="28" fill="none" stroke={`url(#${u.gold})`} strokeWidth="9" />
      <ellipse cy="12" rx="36" ry="28" fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="1" />
      <ellipse cy="10" rx="34" ry="26" fill="none" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="20 60" />
      <path d="M-16 -16 L-8 -26 L8 -26 L16 -16 L0 -2 Z" fill={`url(#${u.gold})`} />
      <g filter={`url(#${u.glow})`}>
        <path d="M-10 -18 L-5 -26 L5 -26 L10 -18 L0 -6 Z" fill={c.accent} />
      </g>
      <path d="M-5 -26 L0 -18 L5 -26 M-10 -18 H10 M0 -18 V-6" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="0.7" fill="none" />
      <Glint x={-4} y={-22} />
    </g>
  ),
  orb: ({ u, c }) => (
    <g>
      <circle cy="-10" r="34" fill={c.halo} opacity="0.25" className="ca-anim ca-pulse" />
      <circle cy="-10" r="24" fill={`url(#${u.orb})`} />
      <circle cy="-10" r="24" fill="none" stroke="#ffffff" strokeOpacity="0.35" />
      <ellipse cx="-8" cy="-20" rx="8" ry="5" fill="#ffffff" opacity="0.45" />
      <ellipse cy="-10" rx="30" ry="8" fill="none" stroke={c.accent} strokeWidth="0.8" strokeDasharray="5 4" className="ca-anim ca-swirl" filter={`url(#${u.glow})`} />
      <path d="M-26 12 C-24 34 -10 40 0 44 C10 40 24 34 26 12 L18 16 L10 30 L0 18 L-10 30 L-18 16 Z" fill={`url(#${u.gold})`} />
      <path d="M-14 46 H14 L18 54 H-18 Z" fill={`url(#${u.steel})`} />
    </g>
  ),

  // ------------------------------------------------------------------ relic
  crystal: ({ u, c }) => (
    <g>
      <g transform="scale(1 0.32) translate(0 120)">
        <circle r="46" fill="none" stroke={c.accent} strokeWidth="2.2" filter={`url(#${u.glow})`} />
        <circle r="38" fill="none" stroke={c.accent} strokeWidth="1.2" strokeDasharray="3 5" className="ca-anim ca-swirl" />
      </g>
      <path d="M0 40 V80" stroke={c.halo} strokeWidth="14" opacity="0.18" />
      <g className="ca-anim ca-shimmer">
        <path d="M0 -44 L20 -14 L12 30 L-12 30 L-20 -14 Z" fill={c.accent} />
        <path d="M0 -44 L20 -14 L0 -6 Z" fill="#ffffff" opacity="0.55" />
        <path d="M-20 -14 L0 -6 L-12 30 Z" fill="#000000" opacity="0.25" />
        <path d="M0 -6 L12 30 L20 -14 Z" fill="#ffffff" opacity="0.15" />
        <path d="M0 -44 L-20 -14 L0 -6" fill="none" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.7" />
      </g>
      <circle r="28" fill={c.halo} opacity="0.2" className="ca-anim ca-pulse" />
      <Glint x={6} y={-30} s={1.1} />
    </g>
  ),

  // ------------------------------------------------------------------ spells
  sword: ({ u, c }) => (
    <g>
      <MagicCircle c={c} u={u} rr={46} tilt={0.9} />
      {/* slash arcs */}
      <g filter={`url(#${u.glow})`}>
        <path d="M-50 30 C-20 -10 20 -30 56 -40" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.85" />
        <path d="M-46 40 C-14 4 22 -14 54 -24" stroke={c.accent} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </g>
      <g transform="rotate(38)">
        <path d="M-4.5 22 L-5 -50 L0 -62 L5 -50 L4.5 22 Z" fill={`url(#${u.steel})`} />
        <path d="M0 -58 V18" stroke={c.accent} strokeWidth="1" filter={`url(#${u.glow})`} />
        <path d="M-20 22 H20 L16 29 H-16 Z" fill={`url(#${u.gold})`} />
        <rect x="-3.5" y="29" width="7" height="16" fill="#2a1a10" />
        <circle cy="48" r="5" fill={`url(#${u.gold})`} />
      </g>
      <Glint x={22} y={-34} />
    </g>
  ),
  chalice: ({ u, c }) => (
    <g>
      <MagicCircle c={c} u={u} rr={44} tilt={0.35} />
      <path d="M0 -60 L0 -32" stroke="#fff6d6" strokeWidth="10" opacity="0.18" filter={`url(#${u.soft})`} />
      <path d="M-26 -30 H26 C26 -4 14 10 0 12 C-14 10 -26 -4 -26 -30 Z" fill={`url(#${u.gold})`} />
      <path d="M-20 -26 C-18 -8 -10 4 0 6" stroke="#ffffff" strokeOpacity="0.35" fill="none" />
      <path d="M-4 12 H4 V30 H-4 Z M-18 30 H18 L22 38 H-22 Z" fill={`url(#${u.gold})`} />
      <ellipse cy="-30" rx="26" ry="5" fill={c.halo} filter={`url(#${u.glow})`} />
      {/* overflowing light */}
      <g filter={`url(#${u.glow})`} opacity="0.9">
        <path d="M22 -30 C28 -20 26 -6 30 6" stroke={c.halo} strokeWidth="2.4" fill="none" />
        {range(4, (i) => (
          <circle key={i} className="ca-anim ca-rise" cx={-14 + i * 9} cy={-34} r="1.6" fill="#ffffff" style={{ animationDelay: `${i * 0.5}s` }} />
        ))}
      </g>
    </g>
  ),
  shield: ({ u, c, element }) => (
    <g>
      <path d="M-50 40 C-50 -30 50 -30 50 40" fill={c.halo} opacity="0.12" stroke={c.accent} strokeWidth="1" strokeOpacity="0.6" filter={`url(#${u.glow})`} />
      <path d="M0 -44 L36 -32 C36 4 24 28 0 44 C-24 28 -36 4 -36 -32 Z" fill={`url(#${u.metal})`} />
      <path d="M0 -44 L36 -32 C36 4 24 28 0 44 C-24 28 -36 4 -36 -32 Z" fill="none" stroke={`url(#${u.gold})`} strokeWidth="2" />
      <path d="M0 -35 L28 -26 C28 1 19 20 0 33 C-19 20 -28 1 -28 -26 Z" fill="#0b0c10" />
      <g transform="translate(0 -2) scale(1.5)" filter={`url(#${u.glow})`}>
        <ElementGlyph element={element} color={c.accent} />
      </g>
      <path d="M-30 -28 L0 -38" stroke="#ffffff" strokeOpacity="0.4" />
      <Glint x={-22} y={-30} />
    </g>
  ),
  rally: ({ u, c, element }) => (
    <g>
      <MagicCircle c={c} u={u} rr={44} tilt={0.35} />
      <path d="M-24 60 L-24 -52" stroke="#3a2614" strokeWidth="3" />
      <circle cx="-24" cy="-54" r="3" fill={`url(#${u.gold})`} />
      <path className="ca-anim ca-drift-slow" d="M-22 -48 C0 -54 20 -40 40 -46 L36 -22 L42 0 C20 6 2 -8 -22 -2 Z" fill={`url(#${u.cloth})`} />
      <path d="M-22 -48 C0 -54 20 -40 40 -46 L36 -22 L42 0 C20 6 2 -8 -22 -2 Z" fill="none" stroke={`url(#${u.gold})`} strokeWidth="1" />
      <g transform="translate(8 -24) scale(1.1)" filter={`url(#${u.glow})`}>
        <ElementGlyph element={element} color={c.accent} />
      </g>
      {[0, 12, 24].map((y, i) => (
        <path key={i} d={`M4 ${40 - y} L16 ${30 - y} L28 ${40 - y}`} stroke={c.accent} strokeWidth="3" fill="none" strokeLinecap="round" opacity={1 - i * 0.25} filter={`url(#${u.glow})`} />
      ))}
    </g>
  ),
  hex: ({ u, c }) => (
    <g>
      <g filter={`url(#${u.glow})`}>
        <circle r="40" fill="none" stroke="#c2405a" strokeWidth="1.4" />
        <path d="M0 -36 L31 18 H-31 Z M0 36 L-31 -18 H31 Z" fill="none" stroke="#c2405a" strokeWidth="0.8" opacity="0.7" />
      </g>
      <g filter={`url(#${u.soft})`} opacity="0.7">
        <ellipse cy="30" rx="34" ry="10" fill="#2a0a18" />
      </g>
      {/* horned skull */}
      <path d="M-14 -16 C-24 -24 -30 -36 -26 -44 C-22 -34 -16 -28 -8 -24 Z M14 -16 C24 -24 30 -36 26 -44 C22 -34 16 -28 8 -24 Z" fill="#cfc4ae" />
      <path d="M-18 -4 C-18 -22 -8 -28 0 -28 C8 -28 18 -22 18 -4 C18 6 12 10 10 16 H-10 C-12 10 -18 6 -18 -4 Z" fill="#e8dfca" />
      <path d="M-10 16 V22 H10 V16 M-4 16 V22 M4 16 V22" stroke="#2a2420" fill="none" />
      <g filter={`url(#${u.glow})`}>
        <ellipse cx="-7" cy="-6" rx="4.5" ry="5" fill="#2a0612" />
        <ellipse cx="7" cy="-6" rx="4.5" ry="5" fill="#2a0612" />
        <circle cx="-7" cy="-6" r="1.6" fill={c.accent} />
        <circle cx="7" cy="-6" r="1.6" fill={c.accent} />
      </g>
      <path d="M0 2 L-2 8 H2 Z" fill="#2a2420" />
    </g>
  ),
  chains: ({ u, c }) => (
    <g>
      <circle r="32" fill={c.halo} opacity="0.22" className="ca-anim ca-pulse" />
      <circle r="21" fill={`url(#${u.orb})`} />
      <path d="M-10 -14 A16 16 0 0 1 8 -17" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.4" fill="none" />
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`rotate(${sd * 34})`}>
          {range(11, (i) => {
            const x = -60 + i * 11;
            return i % 2 ? (
              <rect key={i} x={x - 6.5} y={-1.6} width="13" height="3.2" rx="1.6" fill={`url(#${u.steel})`} stroke="#1b1f26" strokeWidth="0.6" />
            ) : (
              <ellipse key={i} cx={x} cy={0} rx="7" ry="4.4" fill="none" stroke={`url(#${u.steel})`} strokeWidth="2.4" />
            );
          })}
        </g>
      ))}
      <g filter={`url(#${u.glow})`}>
        {range(6, (i) => {
          const a = (i / 6) * Math.PI * 2 + 0.5;
          return <path key={i} d={`M${Math.cos(a) * 24} ${Math.sin(a) * 24} l${Math.cos(a) * 9} ${Math.sin(a) * 9} M${Math.cos(a) * 29 - Math.sin(a) * 3} ${Math.sin(a) * 29 + Math.cos(a) * 3} l${Math.sin(a) * 6} ${-Math.cos(a) * 6}`} stroke="#e6f6ff" strokeWidth="1.2" />;
        })}
      </g>
    </g>
  ),
  portal: ({ u, c }) => (
    <g>
      <ellipse rx="48" ry="16" cy="40" fill={c.halo} opacity="0.3" filter={`url(#${u.soft})`} />
      <circle r="42" fill={`url(#${u.vortex})`} />
      <g filter={`url(#${u.glow})`} className="ca-anim ca-swirl">
        {range(4, (i) => (
          <path key={i} d={`M0 0 C${10 + i * 4} -${16 + i * 6} ${30 + i * 2} -${4 + i * 3} ${34 - i * 2} ${14 + i * 4}`} stroke={c.accent} strokeWidth={1.4 - i * 0.2} fill="none" transform={`rotate(${i * 90})`} />
        ))}
      </g>
      <circle r="42" fill="none" stroke={`url(#${u.gold})`} strokeWidth="3" />
      {/* eyes in the dark */}
      <g filter={`url(#${u.glow})`}>
        <path d="M-10 -2 l5 1.4 M10 -2 l-5 1.4" stroke={c.accent} strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  ),
  mirror: ({ u, c }) => (
    <g>
      <ellipse rx="32" ry="44" fill={`url(#${u.gold})`} />
      <ellipse rx="26" ry="38" fill={`url(#${u.glass})`} />
      <path d="M-12 -24 L10 -32 M-18 -8 L14 -20 M-16 10 L8 0" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
      <ellipse rx="10" ry="14" cy="4" fill={c.halo} opacity="0.3" filter={`url(#${u.soft})`} />
      {range(8, (i) => {
        const a = (i / 8) * Math.PI * 2;
        return <circle key={i} cx={Math.cos(a) * 32} cy={Math.sin(a) * 44} r="2.2" fill={c.accent} />;
      })}
      <path d="M0 -44 L-6 -54 H6 Z" fill={`url(#${u.gold})`} />
    </g>
  ),

  // ------------------------------------------------------------------- traps
  spikes: ({ u, c }) => (
    <g>
      <ellipse cy="38" rx="62" ry="16" fill="#000" opacity="0.8" />
      <ellipse cy="38" rx="62" ry="16" fill="none" stroke="#3a2614" strokeWidth="3" />
      {range(9, (i) => {
        const x = -48 + i * 12;
        const h = 30 + ((i * 37) % 22);
        return (
          <g key={i}>
            <path d={`M${x - 4} 42 L${x + (i % 2 ? 2 : -2)} ${42 - h} L${x + 4} 42 Z`} fill={`url(#${u.steel})`} />
            <path d={`M${x + (i % 2 ? 2 : -2)} ${42 - h} l-1 8 h2 Z`} fill={c.accent} opacity="0.8" />
          </g>
        );
      })}
      <Glint x={-12} y={8} s={0.8} />
    </g>
  ),
  runeCircle: ({ u, c }) => (
    <g>
      <path d="M-30 30 L-14 -70 L14 -70 L30 30 Z" fill={c.halo} opacity="0.12" />
      <g transform="translate(0 30) scale(1 0.35)" filter={`url(#${u.glow})`}>
        <circle r="54" fill="none" stroke={c.accent} strokeWidth="2.4" />
        <circle r="44" fill="none" stroke={c.accent} strokeWidth="1.2" strokeDasharray="4 5" className="ca-anim ca-swirl" />
        {range(8, (i) => {
          const a = (i / 8) * Math.PI * 2;
          return <path key={i} d={`M${Math.cos(a) * 30} ${Math.sin(a) * 30} L${Math.cos(a) * 44} ${Math.sin(a) * 44}`} stroke={c.accent} strokeWidth="2" />;
        })}
      </g>
      <g filter={`url(#${u.glow})`}>
        <path d="M0 -30 V18 M-12 -12 L0 -30 L12 -12 M-10 6 H10" stroke="#ffffff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      </g>
    </g>
  ),
  roots: ({ u, c }) => {
    // A vine as a tapered filled shape: thick at the ground, curling at the tip.
    const vine = (sx, dir, h, k) => {
      const t = dir;
      return `M${sx - 7} 64 C${sx - 6 + t * 4} ${64 - h * 0.4} ${sx - t * 10} ${64 - h * 0.7} ${sx + t * 6} ${64 - h} C${sx + t * 14} ${62 - h} ${sx + t * 12} ${70 - h} ${sx + t * 6} ${68 - h + k} C${sx + t * 8} ${70 - h} ${sx - t * 4} ${66 - h * 0.7} ${sx + t * 2} ${64 - h * 0.4} C${sx + 4} ${64 - h * 0.25} ${sx + 6} 60 ${sx + 7} 64 Z`;
    };
    const vines = [
      [-36, 1, 92, 6],
      [36, -1, 96, 6],
      [-12, -1, 70, 5],
      [14, 1, 74, 5],
    ];
    return (
      <g>
        <ellipse cy="64" rx="60" ry="10" fill="#000" opacity="0.6" />
        {vines.map(([x, d, h, k], i) => (
          <g key={i}>
            <path d={vine(x, d, h, k)} fill={`url(#${u.bark})`} />
            <path d={vine(x, d, h, k)} fill="none" stroke={`url(#${u.rim})`} strokeWidth="0.8" />
            {range(4, (j) => {
              const y = 54 - j * (h / 5);
              const xx = x + (j % 2 ? 6 : -6) + d * j * 1.2;
              return <path key={j} d={`M${xx} ${y} l${j % 2 ? 5 : -5} -3 l${j % 2 ? -4 : 4} 3 Z`} fill="#d8ccb0" />;
            })}
            <path d={`M${x + d * 4} ${40 - h * 0.3} q${d * 10} -8 ${d * 16} -2 q${d * -8} 6 ${d * -16} 2 Z`} fill={mix(c.accent, "#1c3a12", 0.6)} />
          </g>
        ))}
        <circle cy="-22" r="10" fill={c.halo} opacity="0.3" className="ca-anim ca-pulse" />
        <circle cy="-22" r="4" fill={c.accent} filter={`url(#${u.glow})`} />
      </g>
    );
  },
  dome: ({ u, c }) => (
    <g>
      <path d="M-52 34 C-52 -36 52 -36 52 34 Z" fill={`url(#${u.glass})`} opacity="0.55" />
      <g filter={`url(#${u.glow})`}>
        <path d="M-52 34 C-52 -36 52 -36 52 34" fill="none" stroke={c.accent} strokeWidth="1.8" />
      </g>
      {/* hex lattice */}
      <g stroke={c.accent} strokeOpacity="0.4" fill="none" strokeWidth="0.7">
        {range(4, (row) =>
          range(6 - row, (i) => {
            const x = -30 + i * 12 + row * 6;
            const y = 24 - row * 12;
            return <path key={`${row}-${i}`} d={`M${x} ${y - 6} l5 3 v6 l-5 3 l-5 -3 v-6 Z`} />;
          })
        )}
      </g>
      <path d="M-40 -6 C-30 -24 -14 -32 0 -34" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2" fill="none" />
      <ellipse cy="36" rx="54" ry="6" fill={`url(#${u.metal})`} />
    </g>
  ),
};

// Field subtypes add a landscape feature instead of a central subject.
const FIELD_FEATURES = {
  Weather: ({ c, u }) => (
    <g>
      <circle cx="100" cy="42" r="46" fill={c.halo} opacity="0.2" filter={`url(#${u.soft})`} />
      <circle cx="100" cy="42" r="22" fill="#fff6dc" filter={`url(#${u.glow})`} />
      {range(16, (i) => {
        const a = (i / 16) * Math.PI * 2;
        return <path key={i} d={`M${100 + Math.cos(a) * 28} ${42 + Math.sin(a) * 28} L${100 + Math.cos(a) * 70} ${42 + Math.sin(a) * 70}`} stroke="#fff6dc" strokeOpacity="0.16" strokeWidth={i % 2 ? 1 : 2.4} />;
      })}
      <ellipse cx="100" cy="92" rx="130" ry="14" fill="#fff6dc" opacity="0.12" filter={`url(#${u.soft})`} className="ca-anim ca-shimmer" />
    </g>
  ),
  Terrain: ({ c }) => (
    <g>
      {[
        [34, 46, 14],
        [150, 62, 12],
        [92, 84, 9],
      ].map(([x, top, w], i) => (
        <g key={i}>
          <path d={`M${x - w / 2} 132 V${top} l${w * 0.3} -4 l${w * 0.4} 6 l${w * 0.3} -3 V132 Z`} fill="#0e0f13" />
          <path d={`M${x - w / 2 - 3} ${top + 4} H${x + w / 2 + 3}`} stroke="#0e0f13" strokeWidth="3" />
          <path d={`M${x + w / 2 - 1} ${top + 2} V132`} stroke={c.accent} strokeOpacity="0.35" />
        </g>
      ))}
      <path d="M20 132 l14 -6 l12 4 l10 -3 l14 5 Z" fill="#0e0f13" />
    </g>
  ),
  "Elemental Zone": ({ c, u }) => (
    <g>
      <path d="M92 130 L96 20 L104 20 L108 130 Z" fill={c.halo} opacity="0.25" filter={`url(#${u.soft})`} />
      <path d="M99 130 V18" stroke="#ffffff" strokeWidth="1.6" opacity="0.8" filter={`url(#${u.glow})`} className="ca-anim ca-shimmer" />
      <g transform="translate(100 128) scale(1 0.28)" filter={`url(#${u.glow})`}>
        <circle r="80" fill="none" stroke={c.accent} strokeWidth="3" />
        <circle r="64" fill="none" stroke={c.accent} strokeWidth="1.6" strokeDasharray="6 7" className="ca-anim ca-swirl" />
      </g>
      {range(6, (i) => (
        <circle key={i} className="ca-anim ca-rise" cx={90 + i * 4} cy={110} r="1.4" fill={c.accent} style={{ animationDelay: `${i * 0.5}s` }} />
      ))}
    </g>
  ),
  Hazard: ({ r, c, u }) => (
    <g>
      {range(6, (i) => {
        const x = 20 + r() * 170;
        const y = 12 + r() * 60;
        return (
          <g key={i} className="ca-anim ca-shimmer" style={{ animationDelay: `${r() * 3}s` }} filter={`url(#${u.glow})`}>
            <line x1={x} y1={y} x2={x - 18} y2={y - 26} stroke={c.halo} strokeWidth="2" opacity="0.5" />
            <circle cx={x} cy={y} r="3.2" fill={c.accent} />
          </g>
        );
      })}
      <g filter={`url(#${u.soft})`} opacity="0.5">
        <rect x="0" y="110" width="200" height="30" fill="#3a3530" />
      </g>
    </g>
  ),
};

/** Subject ids available in the workshop, and the automatic choice per family/subtype. */
export const EMBLEM_IDS = Object.keys(SUBJECTS);

const AUTO_EMBLEM = {
  Spell: { Attack: "sword", Healing: "chalice", Utility: "shield", Buff: "rally", Debuff: "hex", Control: "chains", Summoning: "portal", Counter: "mirror" },
  Character: { Warrior: "warrior", Mage: "mage", Assassin: "assassin", Guardian: "guardian", Healer: "healer", Beast: "beast", Dragon: "dragon" },
  Equipment: { Weapon: "blade", Armour: "armour", Helmet: "helmet", Accessory: "ring", Artifact: "orb" },
  Trap: { Damage: "spikes", Counter: "runeCircle", Immobilize: "roots", Debuff: "hex", Defensive: "dome" },
};

export function autoEmblem(card) {
  if (card.family === "Field") return null;
  if (card.family === "Relic") return "crystal";
  return AUTO_EMBLEM[card.family]?.[card.subtype] ?? "crystal";
}

// Where the subject sits per family (y offset, scale). Characters are framed
// as busts that run off the bottom edge; objects float in the middle.
const PLACEMENT = {
  Character: { y: 86, s: 1.02 },
  Spell: { y: 74, s: 0.92 },
  Equipment: { y: 74, s: 0.9 },
  Relic: { y: 72, s: 0.95 },
  Trap: { y: 80, s: 0.92 },
};

/**
 * <CardArtwork card={def} />
 * Reads card.element / family / subtype / id / rarity and card.visual
 * (art.scene, art.emblem, art.seed, artPosition).
 */
export default function CardArtwork({ card, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const visual = card.visual ?? {};
  const sceneId = visual.art?.scene ?? card.element ?? "Neutral";
  const theme = ELEMENT_THEMES[card.element] ?? ELEMENT_THEMES.Neutral;
  const sceneTheme = ELEMENT_THEMES[sceneId] ?? theme;
  const r = seededRandom(hashString(String(visual.art?.seed ?? card.id ?? card.name ?? "card")));

  // Colours: the scene's sky, the card element's light.
  const c = { sky: sceneTheme.art.sky, halo: theme.art.halo, accent: theme.accent, glow: theme.glow };
  const sc = { sky: sceneTheme.art.sky, halo: sceneTheme.art.halo, accent: sceneTheme.accent };
  const [m0, m1, m2, m3] = theme.metal;
  const u = Object.fromEntries(
    ["sky", "halo", "glow", "soft", "body", "cloth", "armour", "rim", "metal", "steel", "gold", "wing", "orb", "vortex", "glass", "cloud", "bark", "vig", "grade"].map((k) => [k, `${uid}-${k}`])
  );

  const Scene = SCENES[sceneId] ?? NeutralScene;
  const emblemId = visual.art?.emblem && visual.art.emblem !== "auto" ? visual.art.emblem : autoEmblem(card);
  const Subject = emblemId ? SUBJECTS[emblemId] : null;
  const Feature = card.family === "Field" ? FIELD_FEATURES[card.subtype] : null;
  const place = PLACEMENT[card.family] ?? PLACEMENT.Spell;
  const pos = visual.artPosition ?? { x: 0, y: 0, scale: 1 };
  const sparkles = ["Epic", "Legendary", "Mythic"].includes(card.rarity);

  return (
    <svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" className={`card-art-svg ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={u.sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sc.sky[0]} />
          <stop offset="0.55" stopColor={sc.sky[1]} />
          <stop offset="1" stopColor={sc.sky[2]} />
        </linearGradient>
        <radialGradient id={u.halo} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c.halo} stopOpacity="0.75" />
          <stop offset="0.45" stopColor={c.halo} stopOpacity="0.25" />
          <stop offset="1" stopColor={c.halo} stopOpacity="0" />
        </radialGradient>
        {/* Fixed user-space regions: a bounding-box region collapses to nothing on
            perfectly straight lines (visor slits, blade edges). */}
        <filter id={u.glow} filterUnits="userSpaceOnUse" x="-250" y="-250" width="700" height="650">
          <feGaussianBlur stdDeviation="1.8" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={u.soft} filterUnits="userSpaceOnUse" x="-250" y="-250" width="700" height="650">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
        {/* backlit body: faint light at the top edge, black below */}
        <linearGradient id={u.body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix("#1d2027", c.accent, 0.18)} />
          <stop offset="0.5" stopColor="#0c0d11" />
          <stop offset="1" stopColor="#040405" />
        </linearGradient>
        <linearGradient id={u.cloth} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(c.accent, "#000000", 0.55)} />
          <stop offset="0.6" stopColor={mix(c.accent, "#000000", 0.82)} />
          <stop offset="1" stopColor="#050405" />
        </linearGradient>
        <linearGradient id={u.armour} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5d6572" />
          <stop offset="0.35" stopColor="#262a32" />
          <stop offset="0.7" stopColor="#111318" />
          <stop offset="1" stopColor={mix("#111318", c.accent, 0.25)} />
        </linearGradient>
        <linearGradient id={u.rim} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(c.accent, "#ffffff", 0.35)} />
          <stop offset="0.6" stopColor={c.accent} />
          <stop offset="1" stopColor={c.accent} stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id={u.metal} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={m2} />
          <stop offset="0.45" stopColor={m1} />
          <stop offset="0.7" stopColor={m3} />
          <stop offset="1" stopColor={m0} />
        </linearGradient>
        <linearGradient id={u.steel} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7d8794" />
          <stop offset="0.45" stopColor="#f4f7fa" />
          <stop offset="0.55" stopColor="#c3cad3" />
          <stop offset="1" stopColor="#4a525e" />
        </linearGradient>
        <linearGradient id={u.gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="0.35" stopColor="#d4ab4a" />
          <stop offset="0.7" stopColor="#7a5a18" />
          <stop offset="1" stopColor="#e2c46c" />
        </linearGradient>
        <linearGradient id={u.wing} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a0a0d" />
          <stop offset="0.7" stopColor={mix(c.accent, "#000000", 0.7)} />
          <stop offset="1" stopColor={mix(c.accent, "#000000", 0.4)} stopOpacity="0.85" />
        </linearGradient>
        <radialGradient id={u.orb} cx="0.38" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.25" stopColor={c.halo} />
          <stop offset="0.75" stopColor={mix(c.accent, "#000000", 0.5)} />
          <stop offset="1" stopColor="#050507" />
        </radialGradient>
        <radialGradient id={u.vortex} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000000" />
          <stop offset="0.55" stopColor={mix(c.accent, "#000000", 0.75)} />
          <stop offset="0.9" stopColor={c.accent} />
          <stop offset="1" stopColor={c.halo} />
        </radialGradient>
        <linearGradient id={u.glass} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={mix(c.halo, "#ffffff", 0.5)} stopOpacity="0.9" />
          <stop offset="0.5" stopColor={mix(c.accent, "#000000", 0.6)} stopOpacity="0.8" />
          <stop offset="1" stopColor="#05070a" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id={u.bark} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1a120a" />
          <stop offset="0.45" stopColor="#4a3420" />
          <stop offset="1" stopColor="#120c06" />
        </linearGradient>
        <radialGradient id={u.cloud} cx="0.5" cy="0.25" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor={mix(sc.sky[2], "#ffffff", 0.55)} />
          <stop offset="1" stopColor={mix(sc.sky[1], "#ffffff", 0.2)} />
        </radialGradient>
        <radialGradient id={u.vig} cx="0.5" cy="0.42" r="0.78">
          <stop offset="0.5" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.8" />
        </radialGradient>
        <linearGradient id={u.grade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.halo} stopOpacity="0.1" />
          <stop offset="0.6" stopColor={c.halo} stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {/* 1–2: sky and scenery */}
      <rect width="200" height="150" fill={`url(#${u.sky})`} />
      <Scene r={r} c={sc} u={u} />
      {Feature && <Feature r={r} c={c} u={u} />}

      {/* 3–4: light behind the subject, then the subject */}
      {Subject && (
        <g transform={`translate(${100 + pos.x} ${place.y + pos.y}) scale(${place.s * pos.scale})`}>
          <circle r="70" fill={`url(#${u.halo})`} />
          <Subject u={u} c={c} element={card.element} />
        </g>
      )}

      {/* 5: rarity sparkles */}
      {sparkles &&
        range(card.rarity === "Epic" ? 3 : 6, (i) => {
          const x = 12 + r() * 176;
          const y = 8 + r() * 70;
          return <Glint key={i} x={x} y={y} s={0.9} />;
        })}

      {/* 6: grade and vignette */}
      <rect width="200" height="150" fill={`url(#${u.grade})`} />
      <rect width="200" height="150" fill={`url(#${u.vig})`} />
    </svg>
  );
}
