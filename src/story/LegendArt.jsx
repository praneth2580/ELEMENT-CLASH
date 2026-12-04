import React, { useId } from "react";
import { ICON_PATHS } from "../components/Icon";
import { RARITY_COLORS } from "../scripts/cardPool";

// Small illustrations for story lines that carry a third entry, e.g.
// ["narrator", "…", "winds"]. Drawn in the element colours used on the cards.

const EL = { Fire: "#ff7a2f", Water: "#3fb8e6", Earth: "#9bc24a", Air: "#a8e4f0" };
const GOLD = "#e2c46c";
const RAINBOW = ["#fb7185", "#facc15", "#4ade80", "#60a5fa", "#c084fc"];
const STARS = [
  [22, 18], [64, 40], [98, 14], [140, 22], [205, 12], [246, 34], [292, 20], [30, 120], [300, 110], [270, 158], [48, 160], [118, 150],
];

/** An element glyph centred on (x, y). */
function Glyph({ el, x, y, size = 24, color = EL[el] }) {
  const solid = el === "Fire" || el === "Water";
  return (
    <path
      d={ICON_PATHS[el.toLowerCase()]}
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}
      fill={solid ? color : "none"}
      stroke={color}
      strokeWidth={solid ? 0.6 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** A little duel card: frame, art window in `color`, gold cost orb. */
function MiniCard({ x, y, rot = 0, w = 44, h = 62, color = "#475569", frame = GOLD, glow, children }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {glow && <rect x={-w / 2 - 5} y={-h / 2 - 5} width={w + 10} height={h + 10} rx={8} fill="none" stroke={glow} strokeWidth={4} opacity={0.6} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={4} fill="#17131f" stroke={frame} strokeWidth={1.6} />
      <rect x={-w / 2 + 4} y={-h / 2 + 9} width={w - 8} height={h * 0.45} rx={2} fill={color} opacity={0.85} />
      <rect x={-w / 2 + 6} y={h * 0.12} width={w - 12} height={2} rx={1} fill="#94a3b8" opacity={0.5} />
      <rect x={-w / 2 + 6} y={h * 0.22} width={w - 18} height={2} rx={1} fill="#94a3b8" opacity={0.5} />
      <circle cx={-w / 2 + 2} cy={-h / 2 + 2} r={5.5} fill={GOLD} stroke="#5b4513" strokeWidth={1} />
      {children}
    </g>
  );
}

function Sky({ id, from = "#070912", to = "#1a1530" }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id}-sky)`} />
      {STARS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 ? 0.8 : 1.3} fill="#e2e8f0" opacity={0.5} />
      ))}
    </>
  );
}

const Label = ({ x, y, children, anchor = "middle", color = "#cbd5e1" }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize="10" fontStyle="italic" fill={color} style={{ letterSpacing: "0.04em" }}>
    {children}
  </text>
);

/** The four winds chasing each other around a bare world. */
function Winds({ id }) {
  const R = 60;
  const at = (deg) => [160 + R * Math.cos((deg * Math.PI) / 180), 90 + R * Math.sin((deg * Math.PI) / 180)];
  return (
    <>
      <Sky id={id} />
      <defs>
        <radialGradient id={`${id}-world`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#475569" />
          <stop offset="1" stopColor="#0f172a" />
        </radialGradient>
      </defs>
      <circle cx="160" cy="90" r="26" fill={`url(#${id}-world)`} stroke="#64748b" strokeWidth="1" />
      <path d="M146 80l8 6-4 8 9 5 M168 74l-3 9 8 4 M162 104l6-6" fill="none" stroke="#020617" strokeWidth="1.4" opacity="0.7" />
      <g className="legend-spin" style={{ transformOrigin: "160px 90px" }}>
        {["Fire", "Air", "Earth", "Water"].map((el, i) => {
          const head = i * 90;
          const [x0, y0] = at(head - 75);
          const [x1, y1] = at(head);
          const trail = `M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1}`;
          return (
            <g key={el}>
              <path d={trail} fill="none" stroke={EL[el]} strokeWidth="9" strokeLinecap="round" opacity="0.15" />
              <path d={trail} fill="none" stroke={EL[el]} strokeWidth="3" strokeLinecap="round" opacity="0.85" />
              <circle cx={x1} cy={y1} r="14" fill="#0b0d16" stroke={EL[el]} strokeWidth="1.5" />
              <Glyph el={el} x={x1} y={y1} size={18} />
            </g>
          );
        })}
      </g>
    </>
  );
}

/** Fire → Air → Earth → Water → Fire: each beats the next. */
function Circle({ id }) {
  const spots = { Fire: [160, 30], Air: [252, 90], Earth: [160, 150], Water: [68, 90] };
  const order = ["Fire", "Air", "Earth", "Water"];
  const ellipse = (deg) => [160 + 92 * Math.cos((deg * Math.PI) / 180), 90 + 60 * Math.sin((deg * Math.PI) / 180)];
  return (
    <>
      <Sky id={id} />
      <defs>
        {order.map((el) => (
          <marker key={el} id={`${id}-tip-${el}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10Z" fill={EL[el]} />
          </marker>
        ))}
      </defs>
      {order.map((el, i) => {
        const start = -90 + i * 90 + 22;
        const [x0, y0] = ellipse(start);
        const [x1, y1] = ellipse(start + 46);
        return (
          <path
            key={el}
            d={`M${x0} ${y0} A92 60 0 0 1 ${x1} ${y1}`}
            fill="none"
            stroke={EL[el]}
            strokeWidth="2.5"
            strokeLinecap="round"
            markerEnd={`url(#${id}-tip-${el})`}
          />
        );
      })}
      {order.map((el) => (
        <g key={el}>
          <circle cx={spots[el][0]} cy={spots[el][1]} r="19" fill="#0b0d16" stroke={EL[el]} strokeWidth="2" />
          <Glyph el={el} x={spots[el][0]} y={spots[el][1]} size={22} />
        </g>
      ))}
      <Label x={160} y={88}>each beats</Label>
      <Label x={160} y={101}>the next</Label>
    </>
  );
}

/** The Sovereign on the mountain, pressing the four winds into a card. */
function Sovereign({ id }) {
  const streams = [
    ["Fire", "M8 20 C 70 30, 110 80, 160 120"],
    ["Water", "M312 20 C 250 30, 210 80, 160 120"],
    ["Earth", "M4 170 C 60 150, 110 120, 160 122"],
    ["Air", "M316 170 C 260 150, 210 120, 160 122"],
  ];
  return (
    <>
      <Sky id={id} from="#0a0716" to="#3a2a18" />
      <defs>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="160" cy="40" r="52" fill={`url(#${id}-halo)`} />
      <polygon points="0,180 70,96 108,120 160,44 214,118 252,92 320,180" fill="#120f1a" />
      <polygon points="160,44 176,66 168,64 160,74 150,62 144,66" fill="#e2e8f0" opacity="0.5" />
      <path d="M146 34 L150 22 L156 30 L160 18 L164 30 L170 22 L174 34 Z" fill={GOLD} stroke="#7a5a16" strokeWidth="1" />
      {streams.map(([el, d]) => (
        <g key={el}>
          <path d={d} fill="none" stroke={EL[el]} strokeWidth="7" opacity="0.15" strokeLinecap="round" />
          <path d={d} fill="none" stroke={EL[el]} strokeWidth="2" strokeLinecap="round" strokeDasharray="5 5" className="legend-flow" />
        </g>
      ))}
      <MiniCard x={160} y={130} w={50} h={70} color="#2a2238" glow="#fde68a">
        <Glyph el="Fire" x={-9} y={-15} size={13} />
        <Glyph el="Water" x={9} y={-15} size={13} />
        <Glyph el="Earth" x={-9} y={-1} size={13} />
        <Glyph el="Air" x={9} y={-1} size={13} />
      </MiniCard>
    </>
  );
}

/** The turn loop: aura gathers → play cards → draw again. */
function Loop({ id }) {
  return (
    <>
      <Sky id={id} />
      <defs>
        <radialGradient id={`${id}-aura`}>
          <stop offset="0" stopColor="#fff7d6" />
          <stop offset="0.5" stopColor={GOLD} />
          <stop offset="1" stopColor="#7a5a16" />
        </radialGradient>
        <marker id={`${id}-tip`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0 10 5 0 10Z" fill="#cbd5e1" />
        </marker>
      </defs>
      <circle cx="58" cy="80" r="28" fill={GOLD} opacity="0.08" className="legend-pulse" style={{ transformOrigin: "58px 80px" }} />
      <circle cx="58" cy="80" r="18" fill={`url(#${id}-aura)`} />
      <path d={ICON_PATHS.aura} transform="translate(46 68)" fill="none" stroke="#5b4513" strokeWidth="1.6" strokeLinecap="round" />
      <Label x={58} y={124}>aura gathers</Label>

      <path d="M86 78 C 110 70, 122 70, 136 76" fill="none" stroke="#cbd5e1" strokeWidth="1.6" markerEnd={`url(#${id}-tip)`} />

      <MiniCard x={160} y={96} rot={-14} color={EL.Water} />
      <MiniCard x={210} y={96} rot={14} color={EL.Earth} />
      <MiniCard x={185} y={84} color={EL.Fire} glow={EL.Fire} />
      <Label x={185} y={146}>play</Label>

      <g>
        <rect x="270" y="58" width="34" height="48" rx="4" fill="#17131f" stroke="#64748b" />
        <rect x="266" y="62" width="34" height="48" rx="4" fill="#1e1a2a" stroke="#94a3b8" />
        <path d="M276 76 L290 96 M290 76 L276 96" stroke="#475569" strokeWidth="1.4" />
      </g>
      <Label x={283} y={124}>draw</Label>
      <path d="M266 92 C 252 100, 246 104, 238 106" fill="none" stroke="#cbd5e1" strokeWidth="1.6" markerEnd={`url(#${id}-tip)`} />
      <path d="M283 136 C 250 172, 90 172, 60 134" fill="none" stroke="#64748b" strokeWidth="1.2" strokeDasharray="3 4" markerEnd={`url(#${id}-tip)`} />
      <Label x={170} y={172} color="#94a3b8">next turn</Label>
    </>
  );
}

/** A card climbing the rarities, past Mythic, to Ascendant. */
function Ascend({ id }) {
  const rungs = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"];
  return (
    <>
      <Sky id={id} from="#0b0716" to="#1c1030" />
      <defs>
        <linearGradient id={`${id}-rainbow`} x1="0" y1="0" x2="1" y2="1">
          {RAINBOW.map((c, i) => (
            <stop key={c} offset={i / (RAINBOW.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <line x1="44" y1="160" x2="44" y2="22" stroke="#334155" strokeWidth="2" />
      {rungs.map((r, i) => {
        const y = 158 - i * 20;
        return (
          <g key={r}>
            <path d={`M44 ${y - 6} L50 ${y} L44 ${y + 6} L38 ${y} Z`} fill={RARITY_COLORS[r]} />
            <Label x={58} y={y + 3.5} anchor="start" color={RARITY_COLORS[r]}>
              {r}
            </Label>
          </g>
        );
      })}
      <path d="M44 14 L52 24 L44 34 L36 24 Z" fill={`url(#${id}-rainbow)`} className="legend-pulse" style={{ transformOrigin: "44px 24px" }} />
      <text x="58" y="28" fontSize="11" fontWeight="700" fill={`url(#${id}-rainbow)`}>
        Ascendant
      </text>

      <path d="M200 156 V122 M220 160 V124 M240 156 V122" stroke="#f0abfc" strokeWidth="1.5" strokeDasharray="3 3" className="legend-flow" />
      <path d="M214 132 l6 -6 6 6 M214 142 l6 -6 6 6" fill="none" stroke="#f0abfc" strokeWidth="1.5" opacity="0.7" />
      <circle cx="220" cy="70" r="46" fill="none" stroke={`url(#${id}-rainbow)`} strokeWidth="3" opacity="0.7" className="legend-pulse" style={{ transformOrigin: "220px 70px" }} />
      <MiniCard x={220} y={70} color={EL.Fire} frame={`url(#${id}-rainbow)`} glow="#f0abfc">
        <Glyph el="Fire" x={0} y={-11} size={14} color="#fff7ed" />
      </MiniCard>
      <rect x="236" y="92" width="34" height="16" rx="8" fill="#1c1030" stroke="#f0abfc" />
      <text x="253" y="104" textAnchor="middle" fontSize="11" fontWeight="700" fill="#f0abfc">
        ×2
      </text>
      <Label x={220} y={174}>one play, then it returns</Label>
    </>
  );
}

const VOID = "#8b5cf6";

/** The mountain's light going out. */
function LightOut({ id }) {
  return (
    <>
      <Sky id={id} from="#04050a" to="#141022" />
      <defs>
        <radialGradient id={`${id}-dying`}>
          <stop offset="0" stopColor="#fde68a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="48" r="44" fill={`url(#${id}-dying)`} className="legend-fade" />
      <polygon points="70,180 150,92 176,110 200,52 232,104 262,86 330,180" fill="#0c0a14" />
      <polygon points="200,52 214,72 206,70 200,80 192,68 186,72" fill="#e2e8f0" opacity="0.35" />
      <polygon points="-10,180 40,130 70,150 110,120 160,180" fill="#07060c" />
      {/* the Academy's towers, small in the foreground */}
      <g fill="#1e1b2e" stroke="#3b3555" strokeWidth="1">
        <rect x="38" y="128" width="12" height="40" />
        <polygon points="36,128 44,112 52,128" />
        <rect x="56" y="138" width="10" height="30" />
        <polygon points="54,138 61,126 68,138" />
      </g>
      <rect x="41" y="136" width="5" height="6" fill="#fbbf24" opacity="0.8" />
      <Label x={200} y={30} color="#94a3b8">…and then, darkness</Label>
    </>
  );
}

/** A shard of void, humming in the ash. */
function Shard({ id }) {
  return (
    <>
      <Sky id={id} from="#140806" to="#2a0e08" />
      <defs>
        <radialGradient id={`${id}-cold`}>
          <stop offset="0" stopColor={VOID} stopOpacity="0.6" />
          <stop offset="1" stopColor={VOID} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="0.45" stopColor="#1e1033" />
          <stop offset="1" stopColor="#4c1d95" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="150" rx="150" ry="26" fill="#3a1a10" />
      {[[40, 150], [90, 160], [230, 156], [280, 146], [130, 166]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2" fill={EL.Fire} opacity="0.7" className="legend-pulse" style={{ transformOrigin: `${x}px ${y}px` }} />
      ))}
      <circle cx="160" cy="98" r="60" fill={`url(#${id}-cold)`} className="legend-pulse" style={{ transformOrigin: "160px 98px" }} />
      <polygon points="160,40 184,96 168,150 146,112 140,80" fill={`url(#${id}-glass)`} stroke="#ddd6fe" strokeWidth="1.2" />
      <path d="M160 40 L160 112 M140 80 L160 112 L184 96" stroke="#ddd6fe" strokeWidth="0.8" opacity="0.5" fill="none" />
      <path d="M150 150 c-6 4 -2 8 -10 10 M178 146 c6 4 2 9 10 10" stroke="#e5e7eb" strokeWidth="1" opacity="0.5" fill="none" />
      <Label x={160} y={24} color="#c4b5fd">cold, in the heart of the fire</Label>
    </>
  );
}

/** The drowned bell rising from the bay — not a bell. */
function Bell({ id }) {
  return (
    <>
      <Sky id={id} from="#020a12" to="#0b2e40" />
      <defs>
        <linearGradient id={`${id}-sea`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b4362" />
          <stop offset="1" stopColor="#020a12" />
        </linearGradient>
      </defs>
      <path d="M120 120 C 120 60, 200 60, 200 120 L 210 128 L 110 128 Z" fill="#1f3b3a" stroke="#5eead4" strokeWidth="1.2" />
      <path d="M134 92 L150 100 L144 116 M186 90 L172 104 L180 118" stroke={VOID} strokeWidth="2" fill="none" className="legend-flow" strokeDasharray="4 3" />
      <circle cx="146" cy="104" r="4" fill="#fde68a" />
      <circle cx="174" cy="104" r="4" fill="#fde68a" />
      <rect x="0" y="118" width="320" height="62" fill={`url(#${id}-sea)`} />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx="160" cy="124" rx={70 + i * 40} ry={6 + i * 4} fill="none" stroke="#7fdcff" strokeWidth="1" opacity={0.5 - i * 0.14} className="legend-pulse" style={{ transformOrigin: "160px 124px", animationDelay: `${i * 0.4}s` }} />
      ))}
      <path d="M20 150 q10 -6 20 0 t20 0 M240 160 q10 -6 20 0 t20 0" stroke="#3fb8e6" strokeWidth="1.4" fill="none" opacity="0.6" />
      <Label x={160} y={30} color="#7fdcff">BONG</Label>
    </>
  );
}

/** The crown of the four winds, burning in Nyx's hands — gone violet. */
function Crown({ id }) {
  return (
    <>
      <Sky id={id} from="#07030f" to="#1d0b33" />
      <defs>
        <radialGradient id={`${id}-v`}>
          <stop offset="0" stopColor={VOID} stopOpacity="0.8" />
          <stop offset="1" stopColor={VOID} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="160" cy="84" r="70" fill={`url(#${id}-v)`} className="legend-pulse" style={{ transformOrigin: "160px 84px" }} />
      <path d="M112 104 L120 56 L140 82 L160 46 L180 82 L200 56 L208 104 Z" fill="#2e1065" stroke={GOLD} strokeWidth="2" />
      {["Fire", "Water", "Earth", "Air"].map((el, i) => (
        <circle key={el} cx={126 + i * 23} cy="94" r="6" fill={EL[el]} opacity="0.35" />
      ))}
      <path d="M118 112 c 10 18 74 18 84 0" fill="none" stroke="#c4b5fd" strokeWidth="2" opacity="0.6" />
      {/* hands */}
      <path d="M96 140 c10 -16 20 -24 30 -28 M224 140 c-10 -16 -20 -24 -30 -28" stroke="#cbd5e1" strokeWidth="5" strokeLinecap="round" fill="none" />
      <Label x={160} y={166} color="#c4b5fd">the crown, in the wrong hands</Label>
    </>
  );
}

/** The Rift torn open where Nyx fell. */
function Rift({ id }) {
  return (
    <>
      <Sky id={id} from="#06070d" to="#151a2a" />
      <defs>
        <linearGradient id={`${id}-tear`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0abfc" />
          <stop offset="0.5" stopColor={VOID} />
          <stop offset="1" stopColor="#0b0716" />
        </linearGradient>
      </defs>
      <polygon points="0,180 0,120 80,104 160,96 240,104 320,118 320,180" fill="#1c1f2e" />
      <path d="M160 30 L150 60 L166 78 L148 104 L164 128 L156 160 L172 128 L160 104 L178 78 L162 60 Z" fill={`url(#${id}-tear)`} className="legend-pulse" style={{ transformOrigin: "162px 96px" }} />
      <path d="M160 30 L150 60 L166 78 L148 104 L164 128 L156 160" fill="none" stroke="#f0abfc" strokeWidth="1" opacity="0.6" />
      {[[120, 70], [206, 84], [132, 136], [196, 140]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.5" fill="#f0abfc" className="legend-pulse" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${i * 0.3}s` }} />
      ))}
      <Label x={160} y={176} color="#f0abfc">the Rift</Label>
    </>
  );
}

const SCENES = { winds: Winds, circle: Circle, sovereign: Sovereign, loop: Loop, ascend: Ascend, lightout: LightOut, shard: Shard, bell: Bell, crown: Crown, rift: Rift };
const ALT = {
  winds: "The four elements, Fire, Air, Earth and Water, chasing each other around a bare world.",
  circle: "A ring of the four elements: Fire beats Air, Air beats Earth, Earth beats Water, Water beats Fire.",
  sovereign: "A crowned light on a mountain peak draws the four elements down into a single card.",
  loop: "The turn: aura gathers, you play cards from your hand, then draw again for the next turn.",
  ascend: "A card climbs the rarities from Common to Mythic and on to Ascendant, multiplied for one play.",
  lightout: "Night over the Academy: the golden light on the mountain peak goes dark.",
  shard: "A jagged violet shard of void lies glowing cold in the embers.",
  bell: "A huge bell-shaped creature with glowing eyes and black threads rises from the bay.",
  crown: "The Crown of the Four Winds glows violet with void, held in pale hands.",
  rift: "A jagged violet tear splits the summit open: the Rift.",
};

export const LEGEND_SCENES = Object.keys(SCENES);

/** The illustration `scene` names, or nothing for an unknown one. */
export default function LegendArt({ scene, className = "", slice = false }) {
  const id = useId().replace(/:/g, "");
  const Scene = SCENES[scene];
  if (!Scene) return null;
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio={slice ? "xMidYMid slice" : "xMidYMid meet"} className={`legend-art ${className}`} role="img" aria-label={ALT[scene]}>
      <Scene id={id} />
    </svg>
  );
}
