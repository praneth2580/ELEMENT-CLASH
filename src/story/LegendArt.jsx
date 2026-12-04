import React, { useId } from "react";
import { ICON_PATHS } from "../components/Icon";
import { RARITY_COLORS } from "../scripts/cardPool";

// Small illustrations for story lines that carry a third entry, e.g.
// ["narrator", "…", "winds"]. Drawn in the same flat poster language as the
// cards: bright solid fills in the element colours on a deep navy ground,
// with dark outlines, no gradients.

const EL = { Fire: "#ff6a1a", Water: "#1f86ff", Earth: "#53ce17", Air: "#3dd8f5" };
const BRASS = "#fac602";
const PAPER = "#ffffff";
const INK = "#0e2356";
const CARD = "#1e3d7d";
const LINE = "#0b1b45";
const VOID = "#8f45f5";
const VOID_LIGHT = "#b98bff";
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

/** A little duel card: flat body, art window in `color`, brass cost disc. */
function MiniCard({ x, y, rot = 0, w = 44, h = 62, color = LINE, frame = LINE, children }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} fill={CARD} stroke={frame} strokeWidth={2.4} />
      <rect x={-w / 2 + 4} y={-h / 2 + 9} width={w - 8} height={h * 0.45} rx={3} fill={color} />
      <rect x={-w / 2 + 6} y={h * 0.12} width={w - 12} height={2} rx={1} fill={LINE} />
      <rect x={-w / 2 + 6} y={h * 0.22} width={w - 18} height={2} rx={1} fill={LINE} />
      <circle cx={-w / 2 + 2} cy={-h / 2 + 2} r={5.5} fill={BRASS} />
      {children}
    </g>
  );
}

/** The ground: one flat colour, reaching past the frame so a wider panel never shows an edge. */
function Sky({ fill = INK }) {
  return (
    <>
      <rect x="-320" y="-180" width="960" height="540" fill={fill} />
      {STARS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 ? 0.8 : 1.2} fill={PAPER} opacity={0.35} />
      ))}
    </>
  );
}

const Label = ({ x, y, children, anchor = "middle", color = "#d8e6ff" }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize="10" fontWeight="800" fill={color} fontFamily="Nunito, system-ui, sans-serif">
    {children}
  </text>
);

/** The four winds chasing each other around a bare world. */
function Winds() {
  const R = 60;
  const at = (deg) => [160 + R * Math.cos((deg * Math.PI) / 180), 90 + R * Math.sin((deg * Math.PI) / 180)];
  return (
    <>
      <Sky />
      <circle cx="160" cy="90" r="26" fill="#2c4c8f" />
      <path d="M146 80l8 6-4 8 9 5 M168 74l-3 9 8 4 M162 104l6-6" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <g className="legend-spin" style={{ transformOrigin: "160px 90px" }}>
        {["Fire", "Air", "Earth", "Water"].map((el, i) => {
          const head = i * 90;
          const [x0, y0] = at(head - 75);
          const [x1, y1] = at(head);
          const trail = `M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1}`;
          return (
            <g key={el}>
              <path d={trail} fill="none" stroke={EL[el]} strokeWidth="3" strokeLinecap="round" />
              <circle cx={x1} cy={y1} r="14" fill={EL[el]} />
              <Glyph el={el} x={x1} y={y1} size={16} color={INK} />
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
      <Sky />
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
          <circle cx={spots[el][0]} cy={spots[el][1]} r="19" fill={EL[el]} />
          <Glyph el={el} x={spots[el][0]} y={spots[el][1]} size={20} color={INK} />
        </g>
      ))}
      <Label x={160} y={88}>each beats</Label>
      <Label x={160} y={101}>the next</Label>
    </>
  );
}

/** The Sovereign on the mountain, pressing the four winds into a card. */
function Sovereign() {
  const streams = [
    ["Fire", "M8 20 C 70 30, 110 80, 160 120"],
    ["Water", "M312 20 C 250 30, 210 80, 160 120"],
    ["Earth", "M4 170 C 60 150, 110 120, 160 122"],
    ["Air", "M316 170 C 260 150, 210 120, 160 122"],
  ];
  return (
    <>
      <Sky />
      <circle cx="160" cy="44" r="30" fill={BRASS} opacity="0.9" />
      <polygon points="0,180 70,96 108,120 160,44 214,118 252,92 320,180" fill="#1e3d7d" />
      <polygon points="160,44 176,66 168,64 160,74 150,62 144,66" fill={PAPER} opacity="0.55" />
      <path d="M146 34 L150 22 L156 30 L160 18 L164 30 L170 22 L174 34 Z" fill={BRASS} stroke={INK} strokeWidth="1" strokeLinejoin="round" />
      {streams.map(([el, d]) => (
        <path key={el} d={d} fill="none" stroke={EL[el]} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="5 5" className="legend-flow" />
      ))}
      <MiniCard x={160} y={130} w={50} h={70} color="#2c4c8f" frame={BRASS}>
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
      <Sky />
      <defs>
        <marker id={`${id}-tip`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0 10 5 0 10Z" fill="#d8e6ff" />
        </marker>
      </defs>
      <circle cx="58" cy="80" r="27" fill="none" stroke={BRASS} strokeWidth="1" opacity="0.4" />
      <circle cx="58" cy="80" r="18" fill={BRASS} />
      <path d={ICON_PATHS.aura} transform="translate(46 68)" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
      <Label x={58} y={124}>aura gathers</Label>

      <path d="M86 78 C 110 70, 122 70, 136 76" fill="none" stroke="#d8e6ff" strokeWidth="1.6" markerEnd={`url(#${id}-tip)`} />

      <MiniCard x={160} y={96} rot={-14} color={EL.Water} />
      <MiniCard x={210} y={96} rot={14} color={EL.Earth} />
      <MiniCard x={185} y={84} color={EL.Fire} frame={PAPER} />
      <Label x={185} y={146}>play</Label>

      <g>
        <rect x="270" y="58" width="34" height="48" rx="5" fill="#15306a" stroke={LINE} />
        <rect x="266" y="62" width="34" height="48" rx="5" fill={CARD} stroke="#6286c9" />
        <path d="M276 76 L290 96 M290 76 L276 96" stroke={LINE} strokeWidth="1.4" />
      </g>
      <Label x={283} y={124}>draw</Label>
      <path d="M266 92 C 252 100, 246 104, 238 106" fill="none" stroke="#d8e6ff" strokeWidth="1.6" markerEnd={`url(#${id}-tip)`} />
      <path d="M283 136 C 250 172, 90 172, 60 134" fill="none" stroke="#6286c9" strokeWidth="1.2" strokeDasharray="3 4" markerEnd={`url(#${id}-tip)`} />
      <Label x={170} y={172} color="#aec8f5">next turn</Label>
    </>
  );
}

/** A card climbing the rarities, past Mythic, to Ascendant. */
function Ascend() {
  const rungs = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"];
  // The Ascendant ring: the four elements and brass, as flat arcs.
  const ring = [EL.Fire, BRASS, EL.Earth, EL.Air, EL.Water];
  const arc = (k) => {
    const a0 = ((k * 72 - 90 + 4) * Math.PI) / 180;
    const a1 = (((k + 1) * 72 - 90 - 4) * Math.PI) / 180;
    return `M${220 + 46 * Math.cos(a0)} ${70 + 46 * Math.sin(a0)} A46 46 0 0 1 ${220 + 46 * Math.cos(a1)} ${70 + 46 * Math.sin(a1)}`;
  };
  return (
    <>
      <Sky />
      <line x1="44" y1="160" x2="44" y2="22" stroke="#2c4c8f" strokeWidth="2" />
      {rungs.map((r, i) => {
        const y = 158 - i * 20;
        return (
          <g key={r}>
            <circle cx="44" cy={y} r="5" fill={RARITY_COLORS[r]} />
            <Label x={58} y={y + 3.5} anchor="start" color={RARITY_COLORS[r]}>
              {r}
            </Label>
          </g>
        );
      })}
      <path d="M44 14 L52 24 L44 34 L36 24 Z" fill={BRASS} />
      <text x="58" y="28" fontSize="11" fontWeight="700" fill={BRASS} fontFamily="Geist, system-ui, sans-serif">
        Ascendant
      </text>

      <path d="M200 156 V122 M220 160 V124 M240 156 V122" stroke={VOID_LIGHT} strokeWidth="1.5" strokeDasharray="3 3" className="legend-flow" />
      <path d="M214 132 l6 -6 6 6 M214 142 l6 -6 6 6" fill="none" stroke={VOID_LIGHT} strokeWidth="1.5" strokeLinecap="round" />
      {ring.map((c, k) => (
        <path key={c} d={arc(k)} fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" />
      ))}
      <MiniCard x={220} y={70} color={EL.Fire} frame={BRASS}>
        <Glyph el="Fire" x={0} y={-11} size={14} color={PAPER} />
      </MiniCard>
      <rect x="236" y="92" width="34" height="16" rx="8" fill={BRASS} />
      <text x="253" y="104" textAnchor="middle" fontSize="11" fontWeight="700" fill={INK} fontFamily="Geist, system-ui, sans-serif">
        ×2
      </text>
      <Label x={220} y={174}>one play, then it returns</Label>
    </>
  );
}

/** The mountain's light going out. */
function LightOut() {
  return (
    <>
      <Sky fill="#0b1b45" />
      <circle cx="200" cy="48" r="30" fill={BRASS} className="legend-fade" />
      <polygon points="70,180 150,92 176,110 200,52 232,104 262,86 330,180" fill="#15306a" />
      <polygon points="200,52 214,72 206,70 200,80 192,68 186,72" fill={PAPER} opacity="0.3" />
      <polygon points="-10,180 40,130 70,150 110,120 160,180" fill="#1e3d7d" />
      {/* the Academy's towers, small in the foreground */}
      <g fill="#2c4c8f">
        <rect x="38" y="128" width="12" height="40" />
        <polygon points="36,128 44,112 52,128" />
        <rect x="56" y="138" width="10" height="30" />
        <polygon points="54,138 61,126 68,138" />
      </g>
      <rect x="41" y="136" width="5" height="6" fill={BRASS} />
      <Label x={200} y={30} color="#aec8f5">…and then, darkness</Label>
    </>
  );
}

/** A shard of void, humming in the ash. */
function Shard() {
  return (
    <>
      <Sky fill="#2d1008" />
      <ellipse cx="160" cy="150" rx="150" ry="26" fill="#521e10" />
      {[[40, 150], [90, 160], [230, 156], [280, 146], [130, 166]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2" fill={EL.Fire} />
      ))}
      <circle cx="160" cy="98" r="54" fill={VOID} opacity="0.18" />
      {/* the shard in two flat facets */}
      <polygon points="160,40 184,96 168,150 160,112" fill={VOID} />
      <polygon points="160,40 160,112 146,112 140,80" fill={VOID_LIGHT} />
      <polygon points="146,112 160,112 168,150" fill="#5a40a8" />
      <path d="M150 150 c-6 4 -2 8 -10 10 M178 146 c6 4 2 9 10 10" stroke={PAPER} strokeWidth="1" opacity="0.4" fill="none" />
      <Label x={160} y={24} color={VOID_LIGHT}>cold, in the heart of the fire</Label>
    </>
  );
}

/** The drowned bell rising from the bay — not a bell. */
function Bell() {
  return (
    <>
      <Sky fill="#0c1a31" />
      <path d="M120 120 C 120 60, 200 60, 200 120 L 210 128 L 110 128 Z" fill="#245c66" />
      <path d="M134 92 L150 100 L144 116 M186 90 L172 104 L180 118" stroke={INK} strokeWidth="2" fill="none" className="legend-flow" strokeDasharray="4 3" />
      <circle cx="146" cy="104" r="4" fill={BRASS} />
      <circle cx="174" cy="104" r="4" fill={BRASS} />
      <rect x="-320" y="118" width="960" height="240" fill="#172f56" />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx="160" cy="124" rx={70 + i * 40} ry={6 + i * 4} fill="none" stroke={EL.Air} strokeWidth="1" opacity={0.6 - i * 0.18} />
      ))}
      <path d="M20 150 q10 -6 20 0 t20 0 M240 160 q10 -6 20 0 t20 0" stroke={EL.Water} strokeWidth="1.4" fill="none" />
      <Label x={160} y={30} color={EL.Air}>BONG</Label>
    </>
  );
}

/** The crown of the four winds, burning in Nyx's hands — gone violet. */
function Crown() {
  return (
    <>
      <Sky fill="#18122d" />
      <circle cx="160" cy="84" r="62" fill={VOID} opacity="0.22" />
      <path d="M112 104 L120 56 L140 82 L160 46 L180 82 L200 56 L208 104 Z" fill="#41307a" stroke={BRASS} strokeWidth="2" strokeLinejoin="round" />
      {["Fire", "Water", "Earth", "Air"].map((el, i) => (
        <circle key={el} cx={126 + i * 23} cy="94" r="5" fill={EL[el]} />
      ))}
      <path d="M118 112 c 10 18 74 18 84 0" fill="none" stroke={VOID_LIGHT} strokeWidth="2" strokeLinecap="round" />
      {/* hands */}
      <path d="M96 140 c10 -16 20 -24 30 -28 M224 140 c-10 -16 -20 -24 -30 -28" stroke="#d8e6ff" strokeWidth="5" strokeLinecap="round" fill="none" />
      <Label x={160} y={166} color={VOID_LIGHT}>the crown, in the wrong hands</Label>
    </>
  );
}

/** The Rift torn open where Nyx fell. */
function Rift() {
  return (
    <>
      <Sky />
      <polygon points="-320,180 0,120 80,104 160,96 240,104 320,118 640,180 640,360 -320,360" fill="#1e3d7d" />
      <path d="M160 30 L150 60 L166 78 L148 104 L164 128 L156 160 L172 128 L160 104 L178 78 L162 60 Z" fill={VOID} />
      <path d="M160 30 L150 60 L166 78 L148 104 L164 128 L156 160" fill="none" stroke={VOID_LIGHT} strokeWidth="1.2" strokeLinejoin="round" />
      {[[120, 70], [206, 84], [132, 136], [196, 140]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.5" fill={VOID_LIGHT} />
      ))}
      <Label x={160} y={176} color={VOID_LIGHT}>the Rift</Label>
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
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio={slice ? "xMidYMid slice" : "xMidYMid meet"}
      overflow="visible"
      className={`legend-art ${className}`}
      role="img"
      aria-label={ALT[scene]}
    >
      <Scene id={id} />
    </svg>
  );
}
