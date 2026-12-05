import React from "react";
import { getCosmetic } from "./cosmetics";

// The art for card backs and deck covers, drawn from a design's palette,
// pattern and emblem (cosmetics.js) in the game's chunky style: a heavy navy
// outline, a glossy medallion with a lip, bright trim.
//
// SVG ids (patterns, clips) are per design, not per instance: every copy of a
// design defines the same pattern, so a page full of backs stays correct.

const O = "#0b1b45"; // the game's outline navy
const EL = { Fire: "#ff6a1a", Water: "#1e88ff", Earth: "#53ce17", Air: "#3dd8f5" };

/** A stroke drawn twice: a fat outline, then the colour on top. */
function Inked({ d, color, width = 3.4, outline = 3.2 }) {
  return (
    <>
      <path d={d} fill="none" stroke={O} strokeWidth={width + outline} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** The emblem on a design's medallion, centred on 0,0 and about 38 units across. */
export function Emblem({ id }) {
  const ink = { stroke: O, strokeWidth: 2.2, strokeLinejoin: "round" };
  switch (id) {
    case "flame":
      return (
        <g {...ink}>
          <path d="M0,-19 C6,-11 14,-6 13,5 C12,13 6,18 0,18 C-6,18 -12,13 -13,5 C-14,-3 -8,-7 -7,-13 C-4,-8 -2,-6 -1,-5 C1,-10 1,-15 0,-19 Z" fill="#ff6a1a" />
          <path d="M0,-4 C4,0 7,4 6,9 C5,13 3,15 0,15 C-3,15 -6,13 -6,9 C-6,5 -3,3 -2,0 C-1,2 0,2 0,2 C1,0 1,-2 0,-4 Z" fill="#fac602" strokeWidth="1.6" />
          <ellipse cx="-6.5" cy="2" rx="1.6" ry="3.2" fill="#fff" fillOpacity="0.55" stroke="none" />
        </g>
      );
    case "wave":
      return (
        <g {...ink}>
          <path d="M-18,13 C-18,1 -10,-13 4,-13 C13,-13 18,-6 17,0 C16,6 9,7 7,2 C5,-2 9,-5 12,-4 C9,-9 1,-9 -3,-3 C-7,3 -6,9 -2,13 Z" fill="#1e88ff" />
          <path d="M-14,10 C-13,1 -8,-7 1,-9" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M-19,13 Q-14,9.5 -9.5,13 T0,13 T9.5,13 T19,13 V18 H-19 Z" fill="#7fe3ff" />
        </g>
      );
    case "mountain":
      return (
        <g {...ink}>
          <path d="M-19,15 L-6,-12 L1,-1 L7,-9 L19,15 Z" fill="#53ce17" />
          <path d="M7,-9 L19,15 H8 Z" fill="#2f9a06" stroke="none" />
          <path d="M-19,15 L-6,-12 L1,-1 L7,-9 L19,15 Z" fill="none" />
          <path d="M-6,-12 L-9.9,-3.9 L-7.6,-5.6 L-6,-3.8 L-4.4,-6 L-2.9,-7 Z" fill="#fff" strokeWidth="1.4" />
          <path d="M7,-9 L4.6,-5.8 L6,-5 L7.5,-6 L8.8,-4.2 L10,-3 Z" fill="#fff" strokeWidth="1.4" />
        </g>
      );
    case "wind":
      return (
        <g>
          <Inked d="M-17,-7 H5 A5,5 0 1 0 0,-12" color="#fff" />
          <Inked d="M-17,1 H11 A5,5 0 1 1 6,6" color="#fff" />
          <Inked d="M-13,9 H2" color="#fff" />
        </g>
      );
    case "scales":
      return (
        <g>
          <Inked d="M0,-12 V13 M-7,14 H7 M-15,-8 H15" color="#e2c46c" width={3} />
          <path d="M-15,-8 L-19,3 M-15,-8 L-11,3 M15,-8 L11,3 M15,-8 L19,3" fill="none" stroke={O} strokeWidth="1.4" />
          <path d="M-20,3 H-10 A5,4 0 0 1 -20,3 Z M10,3 H20 A5,4 0 0 1 10,3 Z" fill="#e2c46c" stroke={O} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="0" cy="-14" r="2.8" fill="#fde68a" stroke={O} strokeWidth="2" />
        </g>
      );
    case "rift":
      return (
        <g {...ink}>
          <polygon points="0,-21 5,-9 2,-8 7,3 3,4 4,20 -3,6 0,5 -5,-5 -1,-6" fill="#5ef2ff" />
          <polygon points="0,-13 2.5,-6 0.5,-5.5 3,2 0.8,2.6 1.6,11 -1.6,4 0,3.4 -2.4,-3.5 -0.4,-4" fill="#fff" stroke="none" />
        </g>
      );
    case "bolt":
      return (
        <g {...ink}>
          <polygon points="5,-20 -10,3 -1,3 -5,20 11,-4 2,-4 7,-20" fill="#fff" />
          <polygon points="5,-17 -6,1 -1,1" fill="#fac602" stroke="none" />
        </g>
      );
    case "gem":
      return (
        <g {...ink}>
          <path d="M-15,-6 L-8,-14 H8 L15,-6 L0,16 Z" fill="#7fe3ff" />
          <path d="M-8,-14 H8 L15,-6 H-15 Z" fill="#d4f6ff" />
          <path d="M-15,-6 H15 M-4,-6 L0,16 L4,-6 M-8,-14 L-4,-6 L0,-14 L4,-6 L8,-14" fill="none" strokeWidth="1.2" />
        </g>
      );
    case "star":
      return (
        <g {...ink}>
          <polygon points="0,-17 4.11,-5.66 16.17,-5.25 6.66,2.16 9.99,13.75 0,7 -9.99,13.75 -6.66,2.16 -16.17,-5.25 -4.11,-5.66" fill="#fff7cc" />
          <polygon points="0,-11 2.4,-4 0,-1.5 -2.4,-4" fill="#fff" stroke="none" />
        </g>
      );
    case "eye":
      return (
        <g {...ink}>
          <path d="M-19,0 Q0,-17 19,0 Q0,17 -19,0 Z" fill="#f3e8ff" />
          <circle r="7.5" fill="#7c3aed" strokeWidth="1.8" />
          <ellipse rx="1.9" ry="5.6" fill="#0b0716" stroke="none" />
          <circle cx="2.8" cy="-2.8" r="1.5" fill="#fff" stroke="none" />
        </g>
      );
    case "crown":
      return (
        <g {...ink}>
          <path d="M-17,8 L-19,-10 L-9,-1 L0,-15 L9,-1 L19,-10 L17,8 Z" fill="#fde68a" />
          <path d="M-17,8 H17 V14 H-17 Z" fill="#e2c46c" />
          {[EL.Fire, EL.Water, EL.Earth, EL.Air].map((c, i) => (
            <circle key={c} cx={-10.5 + i * 7} cy="11" r="2" fill={c} strokeWidth="1.2" />
          ))}
          {[[-19, -10], [0, -15], [19, -10]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.4" fill="#fff" strokeWidth="1.6" />
          ))}
        </g>
      );
    case "pinwheel":
    default:
      return (
        <g transform="translate(0 -1.5) scale(0.068) translate(-256 -256)" stroke={O} strokeWidth="26" strokeLinejoin="round">
          <path d="M250 70 L250 250 A180 180 0 0 1 70 70 Z" fill={EL.Fire} />
          <path d="M442 250 L262 250 A180 180 0 0 1 442 70 Z" fill={EL.Air} />
          <path d="M262 442 L262 262 A180 180 0 0 1 442 442 Z" fill="#fac602" />
          <path d="M70 262 L250 262 A180 180 0 0 1 70 442 Z" fill={EL.Earth} />
        </g>
      );
  }
}

/** The repeating texture behind a design. */
function PatternDef({ design }) {
  const id = `ecb-${design.id}`;
  const [a, b] = design.palette.lattice;
  const pip = design.palette.pip;
  switch (design.pattern) {
    case "scales":
      return (
        <pattern id={id} width="12" height="10" patternUnits="userSpaceOnUse">
          <rect width="12" height="10" fill={a} />
          <path d="M0,10 A6,6 0 0 1 12,10 M-6,5 A6,6 0 0 1 6,5 M6,5 A6,6 0 0 1 18,5" fill="none" stroke={b} strokeWidth="2" />
        </pattern>
      );
    case "hex":
      return (
        <pattern id={id} width="14" height="12" patternUnits="userSpaceOnUse">
          <rect width="14" height="12" fill={a} />
          <polygon points="3,6 5,2.5 9,2.5 11,6 9,9.5 5,9.5" fill={b} />
        </pattern>
      );
    case "chevron":
      return (
        <pattern id={id} width="12" height="8" patternUnits="userSpaceOnUse">
          <rect width="12" height="8" fill={a} />
          <path d="M0,6.5 L6,1.5 L12,6.5" fill="none" stroke={b} strokeWidth="2.4" />
        </pattern>
      );
    case "rivets":
      return (
        <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill={a} />
          <path d="M0,0.5 H14 M0.5,0 V14" stroke={b} strokeWidth="1" />
          <circle cx="3.5" cy="3.5" r="1.3" fill={b} />
          <circle cx="10.5" cy="10.5" r="1.3" fill={b} />
        </pattern>
      );
    case "cracks":
      return (
        <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="20" fill={a} />
          <path d="M2,0 L6,6 L4,10 L9,15 L8,20 M14,0 L12,5 L16,9 L15,13" fill="none" stroke={b} strokeWidth="1.6" />
          <path d="M6,6 L4,10 L9,15" fill="none" stroke={pip} strokeOpacity="0.3" strokeWidth="0.7" />
        </pattern>
      );
    case "stars":
      return (
        <pattern id={id} width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill={a} />
          <circle cx="4" cy="5" r="0.7" fill="#fff" fillOpacity="0.7" />
          <circle cx="15" cy="3" r="0.5" fill="#fff" fillOpacity="0.5" />
          <circle cx="19" cy="14" r="0.9" fill={pip} fillOpacity="0.8" />
          <circle cx="8" cy="18" r="0.5" fill="#fff" fillOpacity="0.6" />
          <circle cx="12" cy="11" r="0.4" fill="#fff" fillOpacity="0.4" />
          <circle cx="22" cy="22" r="0.5" fill={b} />
        </pattern>
      );
    case "filigree":
      return (
        <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill={a} />
          <path d="M8,1 L15,8 L8,15 L1,8 Z" fill={b} stroke={pip} strokeOpacity="0.28" strokeWidth="0.8" />
          <circle cx="8" cy="8" r="1" fill={pip} fillOpacity="0.45" />
        </pattern>
      );
    case "sunburst":
    case "diamond":
    default:
      return (
        <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="12" height="12" fill={a} />
          <rect width="6" height="6" fill={b} />
        </pattern>
      );
  }
}

/** Light rays fanning out from a point, as wedge paths. */
function Rays({ cx, cy, r, count = 16, color, opacity = 0.3 }) {
  const step = (Math.PI * 2) / count;
  const d = Array.from({ length: count }, (_, i) => {
    const a0 = i * step - step / 4;
    const a1 = i * step + step / 4;
    const p = (a) => `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    return `M${cx},${cy} L${p(a0)} L${p(a1)} Z`;
  }).join(" ");
  return <path d={d} fill={color} fillOpacity={opacity} />;
}

/** The hexagonal medallion with a lip and a shine, holding the emblem. */
function Medallion({ design, scale = 1 }) {
  const [deep, face] = design.palette.gem;
  return (
    <g transform={`scale(${scale})`}>
      <polygon points="0,-31 27,-15.5 27,15.5 0,31 -27,15.5 -27,-15.5" fill={O} stroke={O} strokeWidth="6" strokeLinejoin="round" />
      <polygon points="0,-27 23.4,-13.5 23.4,13.5 0,27 -23.4,13.5 -23.4,-13.5" fill={deep} />
      <polygon points="0,-27 23.4,-13.5 23.4,10 0,23.5 -23.4,10 -23.4,-13.5" fill={face} />
      <path d="M-23.4,-13.5 L0,-27 L23.4,-13.5 L19.5,-11.2 L0,-22.5 L-19.5,-11.2 Z" fill="#fff" fillOpacity="0.3" />
      <g transform="scale(0.92)">
        <Emblem id={design.emblem} />
      </g>
    </g>
  );
}

/** A card back (100 × 150): patterned body, framed, the medallion in the middle. */
export function BackArt({ design: designOrId, className = "" }) {
  const design = typeof designOrId === "string" ? getCosmetic(designOrId) : designOrId;
  const { body, frame, pip } = design.palette;
  const legend = design.group === "legend";
  return (
    <svg viewBox="0 0 100 150" className={className} role="img" aria-label={`${design.name} card back`}>
      <defs>
        <PatternDef design={design} />
        {design.pattern === "sunburst" && (
          <clipPath id={`ecb-clip-${design.id}`}>
            <rect x="4" y="4" width="92" height="142" rx="6" />
          </clipPath>
        )}
      </defs>
      <rect x="0" y="0" width="100" height="150" rx="9" fill={body} />
      <rect x="4" y="4" width="92" height="142" rx="6" fill={`url(#ecb-${design.id})`} />
      {design.pattern === "sunburst" && (
        <g clipPath={`url(#ecb-clip-${design.id})`}>
          <Rays cx={50} cy={75} r={110} count={20} color={design.palette.rays} opacity={0.18} />
        </g>
      )}
      <rect x="4" y="4" width="92" height="142" rx="6" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="2" />
      <rect x="9" y="9" width="82" height="132" rx="4" fill="none" stroke={frame} strokeWidth="2.5" />
      <rect x="12.5" y="12.5" width="75" height="125" rx="2.5" fill="none" stroke={pip} strokeOpacity={legend ? 0.6 : 0.3} strokeWidth="0.8" />
      {/* the legends get a ring of light around the medallion */}
      {legend && <circle cx="50" cy="75" r="36" fill="none" stroke={pip} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="2 3" />}
      {design.id !== "classic" && (
        <g fill={pip} stroke={O} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M50,26 L53.5,31 L50,36 L46.5,31 Z" />
          <path d="M50,114 L53.5,119 L50,124 L46.5,119 Z" />
        </g>
      )}
      <g transform="translate(50 75)">
        <Medallion design={design} />
      </g>
      <g fill={pip} stroke={O} strokeWidth="1.6">
        <circle cx="16" cy="16" r="3.2" />
        <circle cx="84" cy="16" r="3.2" />
        <circle cx="16" cy="134" r="3.2" />
        <circle cx="84" cy="134" r="3.2" />
      </g>
    </svg>
  );
}

/** A deck cover (120 × 150): a tuck box with a sunburst, the design's medallion and a banner. */
export function CoverArt({ design: designOrId, className = "" }) {
  const design = typeof designOrId === "string" ? getCosmetic(designOrId) : designOrId;
  const { body, frame, pip, rays, lattice } = design.palette;
  return (
    <svg viewBox="0 0 120 150" className={className} role="img" aria-label={`${design.name} deck cover`}>
      <defs>
        <PatternDef design={design} />
        <clipPath id={`ecc-clip-${design.id}`}>
          <rect x="13" y="19" width="82" height="122" rx="3" />
        </clipPath>
      </defs>
      {/* the box: side, lid, then the front */}
      <path d="M100,14 L112,8 V138 L100,146 Z" fill={frame} stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <path d="M8,14 L20,8 H112 L100,14 Z" fill={lattice[1]} stroke={O} strokeWidth="3" strokeLinejoin="round" />
      <rect x="8" y="14" width="92" height="132" rx="4" fill={body} stroke={O} strokeWidth="3" />
      <rect x="13" y="19" width="82" height="122" rx="3" fill={`url(#ecb-${design.id})`} />
      <g clipPath={`url(#ecc-clip-${design.id})`}>
        <Rays cx={54} cy={66} r={110} count={16} color={rays} opacity={0.28} />
        {/* a sheen across the box */}
        <path d="M13,60 L95,19 V40 L13,81 Z" fill="#fff" fillOpacity="0.07" />
      </g>
      <rect x="13" y="19" width="82" height="122" rx="3" fill="none" stroke={pip} strokeOpacity="0.45" strokeWidth="1" />
      {/* the medallion, big */}
      <g transform="translate(54 66)">
        <Medallion design={design} scale={1.12} />
      </g>
      {/* the banner, with tails */}
      <g stroke={O} strokeWidth="2.2" strokeLinejoin="round">
        <path d="M14,111 H24 V125 H14 L18,118 Z" fill={frame} />
        <path d="M94,111 H84 V125 H94 L90,118 Z" fill={frame} />
        <path d="M20,107 H88 V121 H20 Z" fill={pip} />
      </g>
      <path d="M22,110 H86" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.4" />
      <g fill={O}>
        {[40, 54, 68].map((x) => (
          <path key={x} d={`M${x},111 L${x + 3},114 L${x},117 L${x - 3},114 Z`} />
        ))}
      </g>
      {/* trim along the top of the front */}
      <g fill={pip} stroke={O} strokeWidth="1.2">
        {[24, 54, 84].map((x) => (
          <circle key={x} cx={x} cy="27" r="2.2" />
        ))}
      </g>
    </svg>
  );
}
