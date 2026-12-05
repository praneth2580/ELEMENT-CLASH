// The non-human cast as inked comic busts (300 × 360, lit from the upper
// left): Brakk the hill troll, Ignis the ember drake and the Sovereign, a
// colossus of stone crowned in fire. Moods change brows, eyes and mouths
// the same way as the humans.

import React from "react";
import { INK, ink, shade, tint } from "./ink";

const CX = 150;

/** Brakk: a hill troll — a broad, heavy head, a shelf of a brow, small amber eyes, tusks, mossy tufts, a fur mantle. */
export function Brakk({ mood = "angry", ids }) {
  const skin = "#7f876c";
  const dark = shade(skin, 0.35);
  const eye = "#ffb347";
  const open = mood === "shout" || mood === "happy";
  const angry = mood === "angry" || mood === "shout";
  const browTilt = angry ? 10 : mood === "worried" ? -8 : 0;
  const head = "M60,150 C54,96 90,52 150,50 C210,52 246,96 240,150 C246,186 236,216 214,236 C196,252 172,258 150,258 C128,258 104,252 86,236 C64,216 54,186 60,150 Z";
  return (
    <g>
      {/* fur mantle over enormous shoulders */}
      <path d="M0,360 C2,290 30,250 90,236 L210,236 C270,250 298,290 300,360 Z" fill="#6a5238" />
      <path d="M150,236 L210,236 C270,250 298,290 300,360 L170,360 Z" fill={shade("#6a5238", 0.35)} />
      <path d="M0,360 C2,290 30,250 90,236 L210,236 C270,250 298,290 300,360 Z" fill="none" {...ink(5)} />
      <path d="M40,280 l10,-16 l8,14 l10,-18 l8,16 l10,-16 l8,16 M190,264 l10,-16 l8,14 l10,-16 l8,16 l10,-14 l8,16" fill="none" {...ink(3)} opacity="0.7" />
      {/* ears: long and pointed, sticking out */}
      <path d="M66,128 C40,108 20,104 8,112 C24,126 40,148 64,164 Z" fill={skin} {...ink(4.5)} />
      <path d="M234,128 C260,108 280,104 292,112 C276,126 260,148 236,164 Z" fill={dark} {...ink(4.5)} />
      <path d="M58,134 C40,122 28,118 22,118 M242,134 C260,122 272,118 278,118" fill="none" {...ink(2.5)} opacity="0.7" />
      <path d={head} fill={skin} />
      <path d="M190,62 C236,86 248,140 240,170 C236,206 214,240 168,256 C206,226 220,170 212,120 C208,96 200,78 190,62 Z" fill={dark} />
      <path d="M190,62 C236,86 248,140 240,170 C236,206 214,240 168,256 C206,226 220,170 212,120 C208,96 200,78 190,62 Z" fill={`url(#${ids.dots})`} opacity="0.25" />
      {/* warts and moss */}
      <circle cx="96" cy="190" r="5" fill={dark} {...ink(2)} />
      <circle cx="206" cy="118" r="4" fill={shade(skin, 0.5)} {...ink(2)} />
      <path d="M104,62 C96,44 112,36 120,48 C124,30 146,30 146,48 C156,34 176,38 172,54 C190,46 200,62 188,72 C170,64 130,62 104,62 Z" fill="#4a6a2a" {...ink(3.5)} />
      <path d={head} fill="none" {...ink(5.5)} />
      {/* the brow shelf */}
      <path d={`M72,${126 + browTilt * 0.2} C96,${108 + browTilt} 132,${110 + browTilt} 150,${124 + browTilt * 0.6} C168,${110 + browTilt} 204,${108 + browTilt} 228,${126 + browTilt * 0.2} C214,138 188,136 150,138 C112,136 86,138 72,${126 + browTilt * 0.2} Z`} fill={shade(skin, 0.15)} {...ink(4)} />
      {/* small deep-set eyes */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={CX + s * 34} cy={150} rx="14" ry={mood === "worried" ? 11 : angry ? 7 : 9} fill={INK} />
          <ellipse cx={CX + s * 34} cy={150} rx="8" ry={angry ? 4 : 6} fill={eye} />
          <circle cx={CX + s * 34 - 2} cy={148} r="2" fill="#ffffff" />
        </g>
      ))}
      {/* a big flat nose */}
      <path d="M132,150 C126,170 116,184 122,194 C130,200 140,194 150,198 C160,194 170,200 178,194 C184,184 174,170 168,150" fill={shade(skin, 0.1)} {...ink(4)} />
      <path d="M130,190 C134,186 140,186 142,190 M158,190 C160,186 166,186 170,190" fill="none" {...ink(3)} />
      {/* the mouth: an underbite with tusks */}
      {open ? (
        <g>
          <path d={mood === "shout" ? "M104,212 C120,204 180,204 196,212 C200,240 180,256 150,256 C120,256 100,240 104,212 Z" : "M106,214 C126,222 174,222 194,214 C190,236 172,246 150,246 C128,246 110,236 106,214 Z"} fill="#3a1418" {...ink(4)} />
          <path d={mood === "shout" ? "M114,250 L120,226 L128,250 Z M172,250 L180,226 L186,250 Z" : "M114,236 L120,214 L128,238 Z M172,238 L180,214 L186,236 Z"} fill="#f4ecd4" {...ink(2.5)} />
          {mood === "happy" && <path d="M120,216 L180,216 L178,224 L122,224 Z" fill="#f4ecd4" />}
        </g>
      ) : (
        <g>
          <path d={mood === "angry" ? "M104,226 C124,214 176,214 196,226" : mood === "worried" ? "M110,224 C126,218 140,226 150,220 C160,226 174,218 190,224" : "M106,220 C126,228 174,228 194,220"} fill="none" {...ink(5)} />
          <path d="M112,224 L116,196 L128,222 Z M172,222 L184,196 L188,224 Z" fill="#f4ecd4" {...ink(2.5)} />
        </g>
      )}
    </g>
  );
}

/** Ignis: an ancient ember drake — swept-back horns, a golden crown, plated scales, eyes like coals, smoke at the nostrils. */
export function Ignis({ mood = "calm", ids }) {
  const scale = "#7a2412";
  const dark = shade(scale, 0.4);
  const belly = "#c8642a";
  const ember = "#ffb347";
  const angry = mood === "angry" || mood === "shout";
  const open = mood === "shout";
  // A wide brow narrowing into a long snout, nostrils at the tip.
  const head = "M150,72 C200,72 230,98 232,132 C234,160 216,178 202,192 C198,220 184,250 150,258 C116,250 102,220 98,192 C84,178 66,160 68,132 C70,98 100,72 150,72 Z";
  return (
    <g>
      {/* the long neck and shoulders, with a row of plates */}
      <path d="M86,360 C90,300 100,262 116,238 L184,238 C200,262 210,300 214,360 Z" fill={scale} />
      <path d="M150,238 L184,238 C200,262 210,300 214,360 L156,360 Z" fill={dark} />
      <path d="M124,262 C136,272 164,272 176,262 L172,290 C160,298 140,298 128,290 Z M122,302 C136,312 164,312 178,302 L176,334 C160,342 140,342 124,334 Z" fill={belly} {...ink(3)} />
      <path d="M86,360 C90,300 100,262 116,238 L184,238 C200,262 210,300 214,360 Z" fill="none" {...ink(5)} />
      {/* wings folded behind, just their tops showing */}
      <path d="M100,300 C60,250 20,250 0,280 C24,276 36,290 40,310 C54,296 70,300 80,316 Z" fill={shade(scale, 0.2)} {...ink(4)} />
      <path d="M200,300 C240,250 280,250 300,280 C276,276 264,290 260,310 C246,296 230,300 220,316 Z" fill={dark} {...ink(4)} />
      {/* horns sweeping back */}
      <path d="M100,98 C80,72 62,42 40,24 C66,32 96,56 120,84 Z" fill="#3a2a22" {...ink(4)} />
      <path d="M200,98 C220,72 238,42 260,24 C234,32 204,56 180,84 Z" fill="#2a1e18" {...ink(4)} />
      {/* frills at the cheeks */}
      <path d="M74,150 C46,150 30,166 22,188 C42,180 58,182 74,190 Z M226,150 C254,150 270,166 278,188 C258,180 242,182 226,190 Z" fill={shade(scale, 0.15)} {...ink(3.5)} />
      <path d={head} fill={scale} />
      <path d="M178,78 C218,98 234,140 228,168 C224,184 214,190 204,196 C200,222 186,248 160,256 C190,224 200,190 198,150 C196,116 192,96 178,78 Z" fill={dark} />
      <path d="M178,78 C218,98 234,140 228,168 C224,184 214,190 204,196 C200,222 186,248 160,256 C190,224 200,190 198,150 C196,116 192,96 178,78 Z" fill={`url(#${ids.dots})`} opacity="0.25" />
      {/* scale rows across the brow, and the snout's ridge */}
      <path d="M112,106 q8,-8 16,0 q8,-8 16,0 q8,-8 16,0 q8,-8 16,0 q8,-8 16,0 M104,124 q8,-8 16,0 q8,-8 16,0 q8,-8 16,0 q8,-8 16,0 q8,-8 16,0 q8,-8 16,0" fill="none" stroke={shade(scale, 0.5)} strokeWidth="2.5" />
      <path d="M134,166 C138,190 140,214 142,236 M166,166 C162,190 160,214 158,236" fill="none" stroke={shade(scale, 0.45)} strokeWidth="3" strokeLinecap="round" />
      <path d="M140,176 L160,176 M141,196 L159,196 M142,216 L158,216" fill="none" stroke={shade(scale, 0.45)} strokeWidth="2.5" />
      {/* mouth line along the jaw, with fangs at the corners */}
      {!open && (
        <g>
          <path d={mood === "happy" || mood === "smirk" ? "M104,200 C116,226 132,240 150,242 C170,240 186,224 198,196" : "M104,204 C116,228 132,242 150,244 C168,242 184,228 196,204"} fill="none" {...ink(4)} />
          <path d="M112,214 L118,230 L122,218 Z M188,214 L182,230 L178,218 Z" fill="#f4ecd4" {...ink(2)} />
        </g>
      )}
      {/* slit nostrils at the tip, smoke drifting out of them */}
      <path d="M136,238 C138,232 142,232 144,238 M156,238 C158,232 162,232 164,238" fill="none" {...ink(4)} />
      {!open && <path d="M136,244 C120,256 104,250 88,262 C80,268 72,266 64,272 M164,244 C180,256 196,250 212,262 C220,268 228,266 236,272" fill="none" stroke="#d8d0c8" strokeWidth="5" strokeLinecap="round" opacity="0.6" />}
      <path d={head} fill="none" {...ink(5.5)} />
      {/* when it roars, the jaw drops open over the chest and fire wells up inside */}
      {open && (
        <g>
          <path d="M104,200 C118,228 134,240 150,242 C166,240 182,228 196,200 C194,252 174,292 150,298 C126,292 106,252 104,200 Z" fill="#2a0806" {...ink(4.5)} />
          <path d="M118,224 C130,262 140,284 150,286 C160,284 170,262 182,224 C170,236 130,236 118,224 Z" fill={ember} />
          <path d="M132,238 C138,262 144,276 150,276 C156,276 162,262 168,238 C160,246 140,246 132,238 Z" fill="#fff4c8" />
          <path d="M108,206 L116,226 L122,212 Z M192,206 L184,226 L178,212 Z M114,262 L124,252 L122,270 Z M186,262 L176,252 L178,270 Z" fill="#f4ecd4" {...ink(2)} />
        </g>
      )}
      {/* brow ridges and coal eyes */}
      {[-1, 1].map((s) => {
        const x = CX + s * 40;
        const lid = angry ? 8 : mood === "worried" ? -4 : 2;
        return (
          <g key={s}>
            <path d={`M${x - 20},140 C${x - 12},128 ${x + 12},128 ${x + 20},140 C${x + 12},150 ${x - 12},150 ${x - 20},140 Z`} fill={ember} {...ink(3)} />
            <ellipse cx={x} cy={140} rx="3.5" ry="9" fill={INK} />
            <path d={`M${x - 24},${136 + (s < 0 ? -lid : lid) * 0.4} L${x + 24},${136 + (s < 0 ? lid : -lid)} L${x + 24},${126} L${x - 24},${126} Z`} fill={s < 0 ? scale : dark} />
            <path d={`M${x - 24},${136 + (s < 0 ? -lid : lid) * 0.4} L${x + 24},${136 + (s < 0 ? lid : -lid)}`} fill="none" {...ink(4.5)} />
          </g>
        );
      })}
      {/* the crown of the Ember Court */}
      <path d="M108,84 L114,52 L128,72 L140,40 L150,66 L160,40 L172,72 L186,52 L192,84 C164,76 136,76 108,84 Z" fill="#f2b632" {...ink(4)} />
      <path d="M150,66 L160,40 L172,72 L186,52 L192,84 C178,80 164,78 150,78 Z" fill={shade("#f2b632", 0.25)} />
      <circle cx="150" cy="70" r="6" fill="#ff4a2a" {...ink(2.5)} />
      <path d="M108,84 L114,52 L128,72 L140,40 L150,66 L160,40 L172,72 L186,52 L192,84 C164,76 136,76 108,84 Z" fill="none" {...ink(4)} />
    </g>
  );
}

/** The Sovereign: a colossus of stone and storm, crowned in living fire, gold light in its cracks and eyes. */
export function Sovereign({ mood = "calm", ids }) {
  const stone = "#5a5a66";
  const dark = shade(stone, 0.4);
  const gold = "#fde68a";
  const angry = mood === "angry" || mood === "shout";
  const head = "M86,96 L108,66 L192,66 L214,96 L224,170 L208,226 L176,252 L124,252 L92,226 L76,170 Z";
  return (
    <g>
      {/* living fire: the crown */}
      <path d="M92,88 C80,60 96,40 92,14 C112,30 112,50 120,58 C118,34 132,16 146,2 C150,26 160,40 162,58 C170,40 186,30 196,16 C196,40 206,60 208,88 Z" fill="#ff7a2a" />
      <path d="M104,86 C100,66 110,52 108,34 C120,48 122,62 128,70 C130,50 140,38 150,26 C154,44 160,56 164,70 C170,56 180,48 188,40 C188,58 196,72 196,86 Z" fill="#ffd25a" />
      <path d="M120,84 C120,72 128,64 128,52 C136,62 140,72 146,78 C150,66 156,58 162,52 C162,64 170,74 172,84 Z" fill="#fff6d0" />
      <path d="M92,88 C80,60 96,40 92,14 C112,30 112,50 120,58 C118,34 132,16 146,2 C150,26 160,40 162,58 C170,40 186,30 196,16 C196,40 206,60 208,88 Z" fill="none" {...ink(3.5)} />
      {/* shoulders like cliffs, with runes */}
      <path d="M0,360 L10,280 L60,250 L110,244 L190,244 L240,250 L290,280 L300,360 Z" fill={stone} />
      <path d="M150,244 L190,244 L240,250 L290,280 L300,360 L160,360 Z" fill={dark} />
      <path d="M150,244 L190,244 L240,250 L290,280 L300,360 L160,360 Z" fill={`url(#${ids.hatch})`} opacity="0.25" />
      <path d="M0,360 L10,280 L60,250 L110,244 L190,244 L240,250 L290,280 L300,360 Z" fill="none" {...ink(5)} />
      <path d="M44,300 l14,-10 l6,16 l12,-12 M226,296 l14,10 l-6,14 l14,4" fill="none" stroke={gold} strokeWidth="4" strokeLinecap="round" />
      <path d="M40,292 L80,262 M260,292 L220,262 M120,300 L130,340 M180,300 L170,344" fill="none" {...ink(3)} opacity="0.7" />
      {/* the head: a block of stone */}
      <path d={head} fill={stone} />
      <path d="M150,66 L192,66 L214,96 L224,170 L208,226 L176,252 L150,252 Z" fill={dark} />
      <path d="M150,66 L192,66 L214,96 L224,170 L208,226 L176,252 L150,252 Z" fill={`url(#${ids.hatch})`} opacity="0.2" />
      <path d="M108,66 L116,100 L96,130 M192,66 L180,96 L206,124 M92,226 L118,206 M208,226 L184,210" fill="none" {...ink(3)} opacity="0.75" />
      {/* cracks full of gold light */}
      <path d="M128,74 L138,102 L128,118 L136,136 M178,206 L190,224 L184,242" fill="none" stroke={gold} strokeWidth="4" strokeLinecap="round" />
      <path d={head} fill="none" {...ink(5.5)} />
      {/* a heavy brow and burning eye-slits */}
      <path d={angry ? "M88,128 L150,148 L212,128 L212,140 L150,160 L88,140 Z" : "M88,132 L150,140 L212,132 L212,144 L150,152 L88,144 Z"} fill={shade(stone, 0.2)} {...ink(4)} />
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${CX + s * 18},${160 + (angry ? 4 : 0)} L${CX + s * 58},${154} L${CX + s * 54},${mood === "worried" ? 174 : 168} L${CX + s * 20},${172} Z`} fill={gold} {...ink(3)} />
          <path d={`M${CX + s * 18},${160} L${CX + s * 58},${154} L${CX + s * 54},${168} L${CX + s * 20},${172} Z`} fill="#ffffff" opacity="0.45" />
          <ellipse cx={CX + s * 38} cy={164} rx="34" ry="20" fill={gold} opacity="0.18" />
        </g>
      ))}
      {/* a great jaw: a crack of light when it speaks loud */}
      {mood === "shout" ? (
        <g>
          <path d="M104,210 L196,210 L186,240 L114,240 Z" fill="#2a1a10" {...ink(4)} />
          <path d="M116,216 L184,216 L178,234 L122,234 Z" fill={gold} />
        </g>
      ) : (
        <path d={mood === "happy" || mood === "smirk" ? "M108,214 L150,224 L196,208" : "M106,216 L194,216"} fill="none" {...ink(5)} />
      )}
      <path d="M100,196 L118,200 M182,200 L200,196" fill="none" {...ink(3)} opacity="0.7" />
      {/* a stone beard of slabs */}
      <path d="M118,240 L128,272 L142,250 L150,284 L158,250 L172,272 L182,240 Z" fill={stone} {...ink(4)} />
      <path d="M150,252 L158,250 L172,272 L182,240 L150,240 Z" fill={dark} />
      <path d="M118,240 L128,272 L142,250 L150,284 L158,250 L172,272 L182,240 Z" fill="none" {...ink(4)} />
      <circle cx={CX} cy={40} r="60" fill="#ffb347" opacity="0.08" />
      <path d={`M${CX},0 L${CX},0`} stroke={tint(gold, 0.2)} />
    </g>
  );
}
