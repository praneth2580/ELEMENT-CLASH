// The human cast as inked comic busts (300 × 360, facing us, lit from the
// upper left): one shared anatomy and face — eyes, brows and mouth change
// with the mood — dressed per character in hair, headwear and outfit.
//
// Moods: calm · happy · angry · worried · shout · smirk

import React from "react";
import { INK, ink, mix, shade, tint } from "./ink";

const CX = 150;

// ---- the face ---------------------------------------------------------------------

/** The head's outline (an egg; `age` lengthens it, `width` widens it). */
function headPath({ age = "adult", width = 1 }) {
  const w = 70 * width;
  const chin = age === "young" ? 228 : age === "old" ? 240 : 236;
  const jaw = age === "young" ? 205 : 210;
  return `M${CX},58 C${CX + w * 0.8},58 ${CX + w},100 ${CX + w},146 C${CX + w},180 ${CX + w * 0.75},${jaw} ${CX + 22},${chin - 6} C${CX + 10},${chin} ${CX - 10},${chin} ${CX - 22},${chin - 6} C${CX - w * 0.75},${jaw} ${CX - w},180 ${CX - w},146 C${CX - w},100 ${CX - w * 0.8},58 ${CX},58 Z`;
}

function Eye({ x, y, mood, iris, skin, side, glow }) {
  const wide = mood === "worried" || mood === "shout";
  const h = wide ? 12 : 10;
  const white = `M${x - 17},${y} C${x - 10},${y - h} ${x + 10},${y - h} ${x + 17},${y} C${x + 10},${y + 8} ${x - 10},${y + 8} ${x - 17},${y} Z`;
  // Lids that close over the eye: angry slants down to the nose, smirk half-shut, happy pushed up from below.
  let lid = null;
  if (mood === "angry") {
    const inner = side < 0 ? x + 18 : x - 18;
    const outer = side < 0 ? x - 18 : x + 18;
    lid = `M${outer},${y - 16} L${inner},${y - 16} L${inner},${y - 1} L${outer},${y - 8} Z`;
  } else if (mood === "smirk") {
    lid = `M${x - 19},${y - 16} L${x + 19},${y - 16} L${x + 19},${y - 3} L${x - 19},${y - 3} Z`;
  }
  const cheek = mood === "happy" ? `M${x - 19},${y + 12} C${x - 8},${y + 1} ${x + 8},${y + 1} ${x + 19},${y + 12} Z` : null;
  const lidLine = mood === "angry" ? (side < 0 ? `M${x - 18},${y - 8} L${x + 18},${y - 1}` : `M${x - 18},${y - 1} L${x + 18},${y - 8}`) : mood === "smirk" ? `M${x - 18},${y - 3} L${x + 18},${y - 3}` : `M${x - 19},${y + 1} C${x - 10},${y - h - 3} ${x + 10},${y - h - 3} ${x + 19},${y - 1}`;
  const look = mood === "smirk" ? 4 * -side : 0; // a sideways glance
  return (
    <g>
      {glow ? (
        <>
          <path d={white} fill={iris} {...ink(2)} />
          <ellipse cx={x} cy={y} rx="9" ry="4" fill="#ffffff" />
          <ellipse cx={x} cy={y} rx="22" ry="14" fill={iris} opacity="0.25" />
        </>
      ) : (
        <>
          <path d={white} fill="#ffffff" {...ink(2)} />
          <circle cx={x + look} cy={y} r={wide ? 7 : 8} fill={iris} />
          <circle cx={x + look} cy={y} r={wide ? 2.6 : 4} fill={INK} />
          <circle cx={x + look - 3} cy={y - 3} r="2.3" fill="#ffffff" />
        </>
      )}
      {lid && <path d={lid} fill={skin} />}
      {cheek && <path d={cheek} fill={skin} />}
      <path d={lidLine} fill="none" {...ink(4.5)} />
    </g>
  );
}

function Brows({ mood, y, color, thick = 1 }) {
  // [inner y offset, outer y offset] per side, then tilt for the smirk's raised brow
  const shapes = {
    calm: [0, 0],
    happy: [-4, -2],
    angry: [10, -6],
    shout: [9, -7],
    worried: [-9, 4],
    smirk: [2, 0],
  };
  const [inner, outer] = shapes[mood] ?? shapes.calm;
  return [-1, 1].map((s) => {
    const raise = mood === "smirk" && s > 0 ? -9 : 0;
    const xi = CX + s * 12;
    const xo = CX + s * 50;
    const yi = y + inner + raise;
    const yo = y + outer + raise;
    const t = 4 * thick;
    return <path key={s} d={`M${xi},${yi} Q${(xi + xo) / 2},${Math.min(yi, yo) - 7} ${xo},${yo} L${xo},${yo + t * 0.6} Q${(xi + xo) / 2},${Math.min(yi, yo) - 7 + t} ${xi},${yi + t} Z`} fill={color} {...ink(2)} />;
  });
}

function Mouth({ mood, y, lips }) {
  switch (mood) {
    case "happy":
      return (
        <g>
          <path d={`M${CX - 24},${y - 4} C${CX - 14},${y + 2} ${CX + 14},${y + 2} ${CX + 24},${y - 4} C${CX + 18},${y + 20} ${CX - 18},${y + 20} ${CX - 24},${y - 4} Z`} fill="#5a1a22" {...ink(3.5)} />
          <path d={`M${CX - 19},${y - 1} C${CX - 8},${y + 4} ${CX + 8},${y + 4} ${CX + 19},${y - 1} L${CX + 17},${y + 4} C${CX + 6},${y + 8} ${CX - 6},${y + 8} ${CX - 17},${y + 4} Z`} fill="#ffffff" />
        </g>
      );
    case "shout":
      return (
        <g>
          <path d={`M${CX - 20},${y - 6} C${CX - 14},${y - 12} ${CX + 14},${y - 12} ${CX + 20},${y - 6} C${CX + 22},${y + 14} ${CX + 10},${y + 26} ${CX},${y + 26} C${CX - 10},${y + 26} ${CX - 22},${y + 14} ${CX - 20},${y - 6} Z`} fill="#4a1018" {...ink(3.5)} />
          <path d={`M${CX - 16},${y - 7} C${CX - 8},${y - 10} ${CX + 8},${y - 10} ${CX + 16},${y - 7} L${CX + 15},${y - 2} L${CX - 15},${y - 2} Z`} fill="#ffffff" />
          <path d={`M${CX - 10},${y + 20} C${CX - 4},${y + 13} ${CX + 4},${y + 13} ${CX + 10},${y + 20} C${CX + 5},${y + 25} ${CX - 5},${y + 25} ${CX - 10},${y + 20} Z`} fill="#c84a5a" />
        </g>
      );
    case "angry":
      return <path d={`M${CX - 20},${y + 6} C${CX - 10},${y - 3} ${CX + 10},${y - 3} ${CX + 20},${y + 6}`} fill="none" {...ink(4)} />;
    case "worried":
      return <path d={`M${CX - 16},${y + 3} C${CX - 8},${y - 3} ${CX - 2},${y + 5} ${CX + 4},${y} C${CX + 9},${y - 3} ${CX + 13},${y + 2} ${CX + 16},${y + 3}`} fill="none" {...ink(3.5)} />;
    case "smirk":
      return <path d={`M${CX - 18},${y + 2} C${CX - 6},${y + 5} ${CX + 8},${y + 2} ${CX + 20},${y - 7}`} fill="none" {...ink(4)} />;
    case "calm":
    default:
      return <path d={`M${CX - 16},${y} C${CX - 6},${y + 5} ${CX + 6},${y + 5} ${CX + 16},${y}`} fill="none" stroke={lips ?? INK} strokeWidth="4" strokeLinecap="round" />;
  }
}

/**
 * The face: head, ears, cel shadow, eyes, brows, nose and mouth.
 * f: { skin, iris, brow, age, width, freckles, scar, wrinkles, stubble, masked }
 */
function Face({ f, mood, ids }) {
  const skin = f.skin;
  const head = headPath(f);
  const shadow = mix(skin, "#6a2a3a", 0.32);
  return (
    <g>
      {/* ears */}
      {[-1, 1].map((s) => (
        <path key={s} d={`M${CX + s * 68},132 C${CX + s * 86},126 ${CX + s * 90},160 ${CX + s * 70},170`} fill={s > 0 ? shadow : skin} {...ink(4)} />
      ))}
      <path d={head} fill={skin} />
      {/* cel shadow down the right side and under the brow, with halftone */}
      <path d={`M${CX + 40},70 C${CX + 66},92 ${CX + 74},140 ${CX + 64},180 C${CX + 54},208 ${CX + 34},226 ${CX + 12},232 C${CX + 40},206 ${CX + 52},160 ${CX + 40},70 Z`} fill={shadow} />
      <path d={`M${CX + 40},70 C${CX + 66},92 ${CX + 74},140 ${CX + 64},180 C${CX + 54},208 ${CX + 34},226 ${CX + 12},232 C${CX + 40},206 ${CX + 52},160 ${CX + 40},70 Z`} fill={`url(#${ids.dots})`} opacity="0.22" />
      {/* a highlight on the left cheekbone */}
      <path d={`M${CX - 56},150 C${CX - 52},132 ${CX - 44},124 ${CX - 36},122`} fill="none" stroke={tint(skin, 0.45)} strokeWidth="5" strokeLinecap="round" />
      <path d={head} fill="none" {...ink(5)} />
      {f.wrinkles && (
        <g fill="none" {...ink(2)} opacity="0.7">
          <path d={`M${CX - 30},104 Q${CX},98 ${CX + 30},104`} />
          <path d={`M${CX - 62},152 Q${CX - 66},160 ${CX - 60},166`} />
          <path d={`M${CX + 62},152 Q${CX + 66},160 ${CX + 60},166`} />
          <path d={`M${CX - 34},190 Q${CX - 38},204 ${CX - 30},214`} />
          <path d={`M${CX + 34},190 Q${CX + 38},204 ${CX + 30},214`} />
        </g>
      )}
      {f.gaunt && (
        <g>
          {[-1, 1].map((s) => (
            <ellipse key={s} cx={CX + s * 31} cy={150} rx="27" ry="20" fill={shade(skin, 0.5)} opacity="0.55" />
          ))}
          <path d={`M${CX - 62},170 C${CX - 52},186 ${CX - 46},198 ${CX - 44},212 M${CX + 62},170 C${CX + 52},186 ${CX + 46},198 ${CX + 44},212`} fill="none" {...ink(2.5)} opacity="0.7" />
          <path d={`M${CX + 18},96 L${CX + 28},110 L${CX + 22},118 M${CX - 40},200 L${CX - 30},210`} fill="none" stroke={shade(skin, 0.6)} strokeWidth="2" />
        </g>
      )}
      <Brows mood={mood} y={126} color={f.brow} thick={f.age === "old" ? 1.2 : 1} />
      {[-1, 1].map((s) => (
        <Eye key={s} x={CX + s * 31} y={150} mood={mood} iris={f.iris} skin={skin} side={s} glow={f.glow} />
      ))}
      {!f.masked && (
        <>
          {/* nose: a shadow side and a tip */}
          <path d={`M${CX + 4},158 C${CX + 10},172 ${CX + 12},180 ${CX + 4},186 C${CX},188 ${CX - 6},187 ${CX - 8},184`} fill="none" {...ink(3)} />
          {f.freckles &&
            [
              [-46, 172], [-38, 178], [-52, 180], [-30, 172], [46, 172], [38, 178], [52, 180], [30, 172], [-6, 168], [6, 170],
            ].map(([dx, y], i) => <circle key={i} cx={CX + dx} cy={y} r="2.2" fill={mix(skin, "#8a3a1a", 0.55)} />)}
          {f.blush !== false && mood === "happy" && [-1, 1].map((s) => <ellipse key={s} cx={CX + s * 44} cy={184} rx="11" ry="6" fill="#ff7a7a" opacity="0.45" />)}
          {f.stubble && <path d={`M${CX - 56},190 C${CX - 40},226 ${CX + 40},226 ${CX + 56},190 C${CX + 30},214 ${CX - 30},214 ${CX - 56},190 Z`} fill={`url(#${ids.fine})`} opacity="0.55" />}
          <Mouth mood={mood} y={206} lips={f.lips} />
        </>
      )}
      {f.scar && <path d={`M${CX + 22},118 L${CX + 46},176 M${CX + 27},132 L${CX + 37},128 M${CX + 33},148 L${CX + 43},144 M${CX + 39},164 L${CX + 49},160`} fill="none" stroke="#9a3040" strokeWidth="3.5" strokeLinecap="round" />}
    </g>
  );
}

// ---- bodies -----------------------------------------------------------------------

/** Neck and shoulders under an outfit: robe, leather, coat. */
function Body({ outfit, color, trim, skin, ids }) {
  const dark = shade(color, 0.35);
  const neck = <path d={`M${CX - 28},196 L${CX - 30},262 L${CX + 30},262 L${CX + 28},196 Z`} fill={mix(skin, "#4a2a40", 0.28)} {...ink(4)} />;
  const shoulders = `M6,360 C10,296 40,268 ${CX - 44},252 L${CX + 44},252 C260,268 290,296 294,360 Z`;
  const shadowSide = `M${CX + 30},258 C230,266 282,292 294,360 L${CX + 40},360 Z`;
  return (
    <g>
      {neck}
      <path d={shoulders} fill={color} />
      <path d={shadowSide} fill={dark} />
      <path d={shadowSide} fill={`url(#${ids.dots})`} opacity="0.25" />
      {outfit === "robe" && (
        <g>
          {/* a V neckline with a broad trimmed collar */}
          <path d={`M${CX - 50},252 L${CX},322 L${CX + 50},252 L${CX + 34},250 L${CX},300 L${CX - 34},250 Z`} fill={trim} {...ink(4)} />
          <path d={`M${CX - 34},250 L${CX},300 L${CX + 34},250 Z`} fill={mix(skin, "#6a2a3a", 0.35)} {...ink(3)} />
          <path d={`M60,320 C70,300 90,290 110,282 M240,320 C230,300 210,290 190,282`} fill="none" {...ink(3)} opacity="0.7" />
        </g>
      )}
      {outfit === "leather" && (
        <g>
          <path d={`M${CX - 40},252 C${CX - 20},274 ${CX + 20},274 ${CX + 40},252`} fill="none" {...ink(4)} />
          {/* a strap across the chest, with buckles */}
          <path d={`M70,300 L230,262 L238,282 L78,322 Z`} fill={shade(color, 0.5)} {...ink(4)} />
          <rect x="140" y="278" width="20" height="20" rx="3" fill={trim} transform="rotate(-14 150 288)" {...ink(3)} />
          <path d={`M40,330 C60,310 76,300 96,296`} fill="none" {...ink(3)} opacity="0.6" />
        </g>
      )}
      {outfit === "coat" && (
        <g>
          {/* high collar and lapels */}
          <path d={`M${CX - 56},240 L${CX - 30},320 L${CX},280 L${CX - 26},236 Z`} fill={shade(color, 0.15)} {...ink(4)} />
          <path d={`M${CX + 56},240 L${CX + 30},320 L${CX},280 L${CX + 26},236 Z`} fill={dark} {...ink(4)} />
          <path d={`M${CX - 26},236 L${CX},280 L${CX + 26},236 Z`} fill={mix(skin, "#6a2a3a", 0.35)} {...ink(3)} />
          <circle cx={CX - 6} cy="334" r="5" fill={trim} {...ink(2.5)} />
          <circle cx={CX - 6} cy="352" r="5" fill={trim} {...ink(2.5)} />
        </g>
      )}
      <path d={shoulders} fill="none" {...ink(5)} />
    </g>
  );
}

// ---- hair and headwear ----------------------------------------------------------------

function MessyHair({ color }) {
  const dark = shade(color, 0.35);
  // a crown of tufts, and a fringe that falls in points over the forehead
  const crown = "M72,150 C60,110 66,66 96,46 C88,36 100,24 116,34 C120,16 146,12 156,30 C170,12 198,18 200,38 C220,30 234,50 226,64 C248,80 246,124 228,150 C222,124 214,108 204,100 C206,116 200,124 192,126 C192,110 184,98 174,92 C176,108 168,118 156,120 C158,104 150,94 140,90 C140,106 130,114 118,116 C122,100 116,92 108,90 C104,106 92,118 80,122 C86,132 80,142 72,150 Z";
  return (
    <g>
      <path d={crown} fill={color} />
      <path d="M200,38 C220,30 234,50 226,64 C248,80 246,124 228,150 C222,124 214,108 204,100 C206,116 200,124 192,126 C196,96 210,72 200,38 Z" fill={dark} />
      <path d="M110,46 C126,40 140,42 150,52 M164,40 C178,36 190,44 194,54" fill="none" stroke={tint(color, 0.4)} strokeWidth="5" strokeLinecap="round" />
      <path d={crown} fill="none" {...ink(5)} />
    </g>
  );
}

/** The back of a hood: the cloth behind the head, draping down onto the shoulders. */
function HoodBack({ color }) {
  const back = "M40,300 C24,220 34,96 92,50 C126,24 174,24 208,50 C266,96 276,220 260,300 Z";
  return (
    <g>
      <path d={back} fill={shade(color, 0.25)} />
      <path d="M208,50 C266,96 276,220 260,300 L214,300 C236,220 232,110 192,62 Z" fill={shade(color, 0.45)} />
      <path d={back} fill="none" {...ink(5)} />
    </g>
  );
}

/**
 * The front of a hood: a thick rim framing the face, with soft locks of hair
 * slipping out at the temples, and the shadow it casts on the brow.
 */
function HoodFront({ color, hair, deep = false }) {
  const rim = "M62,262 C44,170 56,44 150,34 C244,44 256,170 238,262 C228,256 220,250 214,244 C222,176 208,108 150,98 C92,108 78,176 86,244 C80,250 72,256 62,262 Z";
  return (
    <g>
      {/* shadow of the hood on the forehead and temples */}
      <path d="M84,150 C82,112 108,98 150,98 C192,98 218,112 216,150 C202,124 178,114 150,114 C122,114 98,124 84,150 Z" fill={INK} opacity={deep ? 0.5 : 0.28} />
      {hair && (
        <g {...ink(3)}>
          <path d="M100,112 C88,134 84,170 90,206 C94,214 100,212 100,204 C98,176 100,146 112,118 Z" fill={hair} />
          <path d="M112,106 C104,124 102,146 106,168 C110,160 112,140 120,112 Z" fill={tint(hair, 0.2)} />
          <path d="M200,112 C212,134 216,170 210,206 C206,214 200,212 200,204 C202,176 200,146 188,118 Z" fill={shade(hair, 0.15)} />
        </g>
      )}
      <path d={rim} fill={color} />
      <path d="M150,34 C244,44 256,170 238,262 C230,256 222,250 214,244 C222,176 208,108 150,98 Z" fill={shade(color, 0.3)} />
      <path d="M88,74 C104,56 126,46 150,42" fill="none" stroke={tint(color, 0.3)} strokeWidth="5" strokeLinecap="round" />
      <path d="M118,44 C112,60 106,80 104,100 M182,44 C188,60 194,80 196,100" fill="none" {...ink(2.5)} opacity="0.5" />
      <path d={rim} fill="none" {...ink(5)} />
    </g>
  );
}

function ShortHair({ color }) {
  const top = "M76,140 C70,96 92,58 140,52 C196,46 232,82 226,140 C218,118 206,104 190,98 C170,106 140,104 118,96 C100,104 86,118 76,140 Z";
  return (
    <g>
      <path d={top} fill={color} />
      <path d="M190,98 C206,104 218,118 226,140 C232,96 214,62 180,54 C196,70 200,84 190,98 Z" fill={shade(color, 0.3)} />
      <path d="M110,66 C130,58 156,58 172,64" fill="none" stroke={tint(color, 0.3)} strokeWidth="5" strokeLinecap="round" />
      <path d={top} fill="none" {...ink(5)} />
    </g>
  );
}

function Bandana({ color, hair }) {
  return (
    <g>
      {/* loose dark hair under the bandana */}
      <path d="M72,170 C60,130 66,100 86,92 L214,92 C234,100 240,130 228,170 C220,140 212,120 200,112 L100,112 C88,120 80,140 72,170 Z" fill={hair} {...ink(4)} />
      <path d="M76,118 C80,70 112,46 150,46 C188,46 220,70 224,118 C200,104 176,100 150,100 C124,100 100,104 76,118 Z" fill={color} />
      <path d="M190,52 C214,66 224,92 224,118 C210,110 196,105 182,103 C192,86 194,70 190,52 Z" fill={shade(color, 0.3)} />
      <path d="M76,118 C80,70 112,46 150,46 C188,46 220,70 224,118 C200,104 176,100 150,100 C124,100 100,104 76,118 Z" fill="none" {...ink(5)} />
      {/* the knot and its tails, blowing out to the side */}
      <path d="M222,96 C246,88 262,96 276,84 C270,104 252,108 236,110 C252,116 262,128 280,124 C266,140 244,128 226,114 Z" fill={color} {...ink(4)} />
      <circle cx="226" cy="104" r="9" fill={shade(color, 0.2)} {...ink(3.5)} />
      <path d="M100,72 L104,96 M128,58 L130,86 M172,58 L170,86 M200,72 L196,96" fill="none" stroke={shade(color, 0.25)} strokeWidth="3" opacity="0.7" />
    </g>
  );
}

/** A cloth mask over the nose and mouth (the thief). */
function Mask({ color }) {
  const mask = "M78,158 C100,170 200,170 222,158 C222,200 196,236 150,240 C104,236 78,200 78,158 Z";
  return (
    <g>
      <path d={mask} fill={color} />
      <path d="M150,166 C196,166 222,158 222,158 C222,200 196,236 150,240 Z" fill={shade(color, 0.3)} />
      <path d="M110,186 C130,194 170,194 190,186 M118,210 C136,216 164,216 182,210" fill="none" stroke={shade(color, 0.4)} strokeWidth="3" />
      <path d={mask} fill="none" {...ink(5)} />
    </g>
  );
}

// ---- the cast ---------------------------------------------------------------------

/** Puts a human together: body, then hair or hood behind/around the face, then the face, then anything in front. */
function Human({ mood, ids, look }) {
  const { face, outfit, color, trim, back, front } = look;
  return (
    <g>
      {back}
      <Body outfit={outfit} color={color} trim={trim} skin={face.skin} ids={ids} />
      <Face f={face} mood={mood} ids={ids} />
      {front}
    </g>
  );
}

export function Pip({ mood = "happy", ids }) {
  const hair = "#a5451f";
  return (
    <Human
      mood={mood}
      ids={ids}
      look={{
        face: { skin: "#f0caa4", iris: "#c8641e", brow: shade(hair, 0.2), age: "young", width: 1.02, freckles: true },
        outfit: "robe",
        color: "#7a3012",
        trim: "#ff9a4a",
        front: (
          <g>
            <MessyHair color={hair} />
            {/* a little flame badge on the collar */}
            <path d="M118,300 C110,288 116,276 124,268 C124,278 132,280 132,290 C132,298 124,304 118,300 Z" fill="#ffb347" {...ink(2.5)} />
          </g>
        ),
      }}
    />
  );
}

export function Mara({ mood = "calm", ids }) {
  const robe = "#0f4a5c";
  return (
    <Human
      mood={mood}
      ids={ids}
      look={{
        face: { skin: "#b98260", iris: "#2aa3d6", brow: "#e8e2d4", age: "old", width: 0.98, wrinkles: true },
        outfit: "robe",
        color: robe,
        trim: "#7fdcff",
        back: <HoodBack color={tint(robe, 0.08)} />,
        front: (
          <g>
            <HoodFront color={tint(robe, 0.08)} hair="#ece6d8" />
            {/* a shell pendant */}
            <path d="M150,318 C138,318 132,306 140,298 C144,302 156,302 160,298 C168,306 162,318 150,318 Z" fill="#f4e4c8" {...ink(2.5)} />
            <path d="M150,318 L150,302 M144,316 L146,303 M156,316 L154,303" fill="none" {...ink(1.5)} />
          </g>
        ),
      }}
    />
  );
}

export function Sel({ mood = "calm", ids }) {
  const robe = "#3a2f58";
  return (
    <Human
      mood={mood}
      ids={ids}
      look={{
        face: { skin: "#c9a27e", iris: "#8f7fd6", brow: "#ddd6c8", age: "old", width: 0.94, wrinkles: true },
        outfit: "robe",
        color: robe,
        trim: "#b8a8ff",
        back: <HoodBack color={robe} />,
        front: (
          <g>
            <HoodFront color={robe} hair="#d8d2c4" deep />
            {/* reading spectacles pushed low */}
            <g fill="none" {...ink(2.5)}>
              <circle cx="119" cy="156" r="20" />
              <circle cx="181" cy="156" r="20" />
              <path d="M139,154 Q150,148 161,154" />
            </g>
            <circle cx="119" cy="156" r="20" fill="#cfe8ff" opacity="0.18" />
            <circle cx="181" cy="156" r="20" fill="#cfe8ff" opacity="0.18" />
          </g>
        ),
      }}
    />
  );
}

export function Zephyra({ mood = "smirk", ids }) {
  const leather = "#5a4030";
  return (
    <Human
      mood={mood}
      ids={ids}
      look={{
        face: { skin: "#d9a77f", iris: "#5ac8d8", brow: "#1b1410", age: "adult", width: 0.97, scar: true, masked: true },
        outfit: "leather",
        color: leather,
        trim: "#c9b07a",
        back: <path d="M70,180 C50,240 60,290 40,330 C80,300 92,260 96,220 Z M230,180 C250,240 240,290 260,330 C220,300 208,260 204,220 Z" fill="#1b1410" {...ink(4)} />,
        front: (
          <g>
            <Mask color="#2a3540" />
            <Bandana color="#7fc8d8" hair="#1b1410" />
          </g>
        ),
      }}
    />
  );
}

/** Nyx, the void archmage: pale and gaunt, eyes burning violet, under a high-collared cowl and a circlet. */
export function Nyx({ mood = "calm", ids }) {
  const cowl = "#2a1748";
  const glow = "#c084fc";
  return (
    <Human
      mood={mood}
      ids={ids}
      look={{
        face: { skin: "#d6cfbd", iris: glow, brow: "#e9e4f2", age: "adult", width: 0.92, glow: true, gaunt: true, lips: "#4a2a5a" },
        outfit: "robe",
        color: "#1e1036",
        trim: glow,
        back: (
          <g>
            <HoodBack color={cowl} />
            {/* void wisps rising behind her */}
            <path d="M30,250 C10,200 40,170 20,120 C50,150 46,190 60,220 Z M270,250 C290,200 260,170 280,120 C250,150 254,190 240,220 Z" fill={glow} opacity="0.35" />
          </g>
        ),
        front: (
          <g>
            <HoodFront color={cowl} hair="#ece8f4" deep />
            {/* a high stiff collar */}
            <path d="M70,300 C70,270 84,244 100,232 L120,262 Z M230,300 C230,270 216,244 200,232 L180,262 Z" fill={shade(cowl, 0.2)} {...ink(4)} />
            {/* the circlet and its gem */}
            <path d="M92,104 C120,92 180,92 208,104" fill="none" stroke="#b9a6d8" strokeWidth="6" />
            <path d="M92,104 C120,92 180,92 208,104" fill="none" {...ink(2)} />
            <path d="M150,88 L160,100 L150,114 L140,100 Z" fill={glow} {...ink(2.5)} />
            <circle cx="150" cy="100" r="16" fill={glow} opacity="0.3" />
          </g>
        ),
      }}
    />
  );
}

export function Player({ mood = "calm", ids }) {
  return (
    <Human
      mood={mood}
      ids={ids}
      look={{
        face: { skin: "#d9a77f", iris: "#5a3a1a", brow: "#3b2416", age: "adult", width: 1, stubble: true },
        outfit: "coat",
        color: "#3a3f48",
        trim: "#fac602",
        front: <ShortHair color="#3b2416" />,
      }}
    />
  );
}
