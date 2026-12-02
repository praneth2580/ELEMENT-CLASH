import React, { useId } from "react";

// Painterly opponent portraits, in the same backlit dark-fantasy style as the
// card art: a light behind the head, faces mostly in shadow, a rim of light
// along the edges and glowing eyes where something isn't human.
//
// portrait = {
//   bg: [dark, light]           background and rim-light colours
//   kind: "human" | "monster" | "beast"
//   species                     monster: troll | ghoul | wraith | lich | golem | sovereign
//                               beast:   wolf | bear | boar | spider | serpent | drake
//   skin, hair, accent          colours (accent = glowing details)
//   // humans only
//   head: hood | helm | bandana | hat | short | long | messy | shaved
//   outfit: robe | leather | plate | coat,  outfitColor
//   beard: beard | stubble | moustache,  scar, freckles, warpaint, mask
//   age: young | adult | old,  mouth: grim | smirk | sneer | grin | calm
// }

function mix(a, b, amount) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * amount).toString(16).padStart(2, "0")).join("")}`;
}

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

export const PLAYER_PORTRAIT = {
  bg: ["#12151c", "#d4ab4a"],
  kind: "human",
  skin: "#d9a77f",
  hair: "#3b2416",
  head: "short",
  outfit: "coat",
  outfitColor: "#2a2418",
  beard: "stubble",
  mouth: "grim",
  accent: "#e2c46c",
};

// ============================================================== humans

const OUTFITS = {
  robe: ({ p, u }) => (
    <g>
      <path d="M10 122 C12 98 28 88 44 84 L60 96 L76 84 C92 88 108 98 110 122 Z" fill={`url(#${u.cloth})`} />
      <path d="M44 84 L60 106 L76 84" fill="none" stroke={p.accent} strokeOpacity="0.7" strokeWidth="1.4" />
    </g>
  ),
  leather: ({ u }) => (
    <g>
      <path d="M10 122 C12 98 28 88 44 84 L60 92 L76 84 C92 88 108 98 110 122 Z" fill={`url(#${u.cloth})`} />
      <path d="M30 92 L52 122 M90 92 L68 122" stroke="#120c07" strokeWidth="4" />
      <rect x="56" y="104" width="8" height="6" rx="1" fill="none" stroke="#b9a07a" strokeWidth="1.2" />
    </g>
  ),
  plate: ({ u }) => (
    <g>
      <path d="M10 122 C12 98 28 88 44 84 L60 90 L76 84 C92 88 108 98 110 122 Z" fill={`url(#${u.steel})`} />
      <path d="M12 104 C18 90 32 84 46 84 C40 92 30 98 12 104 Z M108 104 C102 90 88 84 74 84 C80 92 90 98 108 104 Z" fill={`url(#${u.steel})`} stroke="#000" strokeOpacity="0.5" />
      <path d="M60 92 V122" stroke="#000" strokeOpacity="0.45" />
    </g>
  ),
  coat: ({ p, u }) => (
    <g>
      <path d="M10 122 C12 98 28 88 44 84 L60 96 L76 84 C92 88 108 98 110 122 Z" fill={`url(#${u.cloth})`} />
      <path d="M40 86 L46 74 L56 92 Z M80 86 L74 74 L64 92 Z" fill={mix(p.outfitColor ?? "#2a2418", "#000000", 0.3)} />
      {[100, 110].map((y) => (
        <circle key={y} cx="60" cy={y} r="1.6" fill="#c9cdd3" />
      ))}
    </g>
  ),
};

const MOUTHS = {
  grim: "M54 72.5 Q60 71.5 66 72.5",
  smirk: "M54 72.5 Q61 73.5 67 70.5",
  sneer: "M54 73.5 Q57 71 60 72 Q63 71 66 73",
  grin: "M53 71 Q60 77 67 71",
  calm: "M55 72 Q60 73.5 65 72",
};
const BROWS = {
  grim: ["M45 47 L56 49", "M64 49 L75 47"],
  smirk: ["M45 46 Q50 44 56 47", "M64 48 L75 47.5"],
  sneer: ["M45 46 L56 50", "M64 50 L75 46"],
  grin: ["M45 46 Q50 44 56 46", "M64 46 Q70 44 75 46"],
  calm: ["M45 47 Q50 45.5 56 47", "M64 47 Q70 45.5 75 47"],
};

function Human({ p, u }) {
  const head = p.head ?? "short";
  const Outfit = OUTFITS[p.outfit] ?? OUTFITS.robe;
  const mouth = p.mouth ?? "grim";
  const eye = p.eyes ?? "#3a2a1a";
  const hooded = head === "hood";
  return (
    <g>
      {/* back layers: long hair, hood */}
      {head === "long" && <path d="M38 50 C34 74 36 92 30 106 L90 106 C84 92 86 74 82 50 Z" fill={p.hair} />}
      {hooded && <path d="M24 122 C22 80 32 30 60 24 C88 30 98 80 96 122 Z" fill={`url(#${u.cloth})`} />}
      <Outfit p={p} u={u} />
      {/* neck */}
      <path d="M51 74 L51 90 Q60 94 69 90 L69 74 Z" fill={mix(p.skin, "#000000", 0.45)} />
      {/* face, with the far side in shadow */}
      <path d="M60 30 C73 30 80 40 80 54 C80 66 74 78 60 82 C46 78 40 66 40 54 C40 40 47 30 60 30 Z" fill={`url(#${u.skin})`} />
      <path d="M40 58 C42 70 50 80 60 82 C54 76 48 70 46 60 Z" fill="#000" opacity="0.1" />
      <path d="M70 58 C72 66 70 74 64 80 C72 78 78 70 80 58 Z" fill="#000" opacity="0.18" />
      {/* eye sockets, eyes, brows */}
      <ellipse cx="51" cy="53" rx="6.5" ry="4" fill="#000" opacity="0.22" />
      <ellipse cx="69" cy="53" rx="6.5" ry="4" fill="#000" opacity="0.32" />
      {[51, 69].map((x) => (
        <g key={x}>
          <path d={`M${x - 5} 54 Q${x} 50.6 ${x + 5} 54 Q${x} 56.2 ${x - 5} 54 Z`} fill="#e9e3d6" opacity={x > 60 ? 0.7 : 0.85} />
          <circle cx={x + 0.4} cy="53.9" r="1.8" fill={p.glowEyes ? p.accent : eye} />
          <circle cx={x + 0.4} cy="53.9" r="0.8" fill="#000" />
          <path d={`M${x - 5.2} 53.8 Q${x} 50 ${x + 5.2} 53.8`} fill="none" stroke="#1a100b" strokeWidth="1" />
        </g>
      ))}
      {(BROWS[mouth] ?? BROWS.grim).map((d, i) => (
        <path key={i} d={d} stroke={hooded ? "#120c08" : mix(p.hair, "#000000", 0.2)} strokeWidth="2" strokeLinecap="round" fill="none" />
      ))}
      {/* nose and mouth */}
      <path d="M60 54 L57.6 65.5 Q60 67.6 63 65.8" fill="none" stroke="#000" strokeOpacity="0.4" strokeWidth="1.1" />
      <path d="M61 56 L63 65" stroke="#000" strokeOpacity="0.08" strokeWidth="2" />
      <path d={MOUTHS[mouth] ?? MOUTHS.grim} fill="none" stroke="#3a1e14" strokeWidth="1.4" strokeLinecap="round" />
      {mouth === "grin" && <path d="M55 72 Q60 75.5 65 72 Z" fill="#efe9dc" />}
      <path d="M56 75.5 Q60 76.5 64 75.5" stroke="#000" strokeOpacity="0.2" fill="none" />
      {/* age, freckles, scar, warpaint */}
      {p.age === "old" && <path d="M48 40 Q60 37 72 40 M49 43 Q60 41 71 43 M46 62 Q47 68 51 71 M74 62 Q73 68 69 71" stroke="#000" strokeOpacity="0.22" fill="none" />}
      {p.freckles && [46, 49, 52, 68, 71, 74].map((x, i) => <circle key={i} cx={x} cy={61 + (i % 2)} r="0.55" fill="#8a4a2a" opacity="0.7" />)}
      {p.scar && <path d="M46 44 L55 62" stroke="#c98a80" strokeWidth="1.2" opacity="0.85" />}
      {p.warpaint && (
        <g filter={`url(#${u.glow})`}>
          <path d="M45 58 L52 62 M75 58 L68 62 M60 32 V40" stroke={p.accent} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
      {/* facial hair */}
      {p.beard === "beard" && <path d="M41 60 C43 76 50 88 60 90 C70 88 77 76 79 60 C75 70 68 75 60 75 C52 75 45 70 41 60 Z" fill={p.hair} />}
      {p.beard === "stubble" && <path d="M42 62 C45 74 52 81 60 82 C68 81 75 74 78 62 C74 70 68 76 60 76 C52 76 46 70 42 62 Z" fill={p.hair} opacity="0.35" />}
      {(p.beard === "moustache" || p.beard === "beard") && <path d="M52 70 Q60 66 68 70 Q60 69 52 70 Z" fill={p.hair} />}
      {/* lower-face mask */}
      {p.mask && <path d="M41 61 C48 65 72 65 79 61 C78 72 72 82 60 84 C48 82 42 72 41 61 Z" fill={`url(#${u.cloth})`} />}
      {/* hair and headwear */}
      {head === "short" && <path d="M40 52 C38 34 48 26 60 26 C72 26 82 34 80 52 C78 42 72 37 60 37 C48 37 42 42 40 52 Z" fill={p.hair} />}
      {head === "long" && <path d="M39 56 C36 34 48 25 60 25 C72 25 84 34 81 56 C78 42 70 36 60 36 C50 36 42 42 39 56 Z" fill={p.hair} />}
      {head === "messy" && <path d="M39 52 C36 36 44 26 54 25 L56 20 L60 25 L66 19 L68 26 L76 23 L75 30 C82 36 82 44 81 52 C78 42 72 36 60 36 C48 36 42 42 39 52 Z" fill={p.hair} />}
      {head === "shaved" && <path d="M41 46 C42 34 50 29 60 29 C70 29 78 34 79 46 C74 38 68 35 60 35 C52 35 46 38 41 46 Z" fill={p.hair} opacity="0.3" />}
      {head === "bandana" && (
        <g>
          <path d="M39 48 C39 32 48 26 60 26 C72 26 81 32 81 48 C74 42 68 40 60 40 C52 40 46 42 39 48 Z" fill={p.outfitColor ?? "#6b1d1d"} />
          <path d="M80 44 L92 52 L86 56 Z M80 46 L88 60 L82 60 Z" fill={p.outfitColor ?? "#6b1d1d"} />
        </g>
      )}
      {head === "helm" && (
        <g>
          <path d="M37 56 C35 34 46 24 60 24 C74 24 85 34 83 56 L78 58 C78 44 72 38 60 38 C48 38 42 44 42 58 Z" fill={`url(#${u.steel})`} />
          <path d="M58 38 H62 V62 H58 Z" fill={`url(#${u.steel})`} />
          <path d="M37 56 L42 58 L44 70 L38 66 Z M83 56 L78 58 L76 70 L82 66 Z" fill={`url(#${u.steel})`} />
        </g>
      )}
      {head === "hat" && (
        <g>
          <ellipse cx="60" cy="40" rx="36" ry="7" fill="#100d0a" />
          <path d="M44 40 C44 26 50 16 60 16 C70 16 76 26 76 40 Z" fill="#14100c" />
          <path d="M44 36 H76 V40 H44 Z" fill="#6f5317" />
        </g>
      )}
      {hooded && (
        <g>
          <path d="M34 66 C32 40 44 28 60 28 C76 28 88 40 86 66 C82 50 74 42 60 42 C46 42 38 50 34 66 Z" fill={`url(#${u.cloth})`} />
          <path d="M40 60 C44 46 52 42 60 42 C68 42 76 46 80 60 L80 48 C74 40 66 38 60 38 C54 38 46 40 40 48 Z" fill="#000" opacity="0.5" />
        </g>
      )}
      {/* the light is behind: the top of the face falls into shadow (deeply, under a hood) */}
      <path d="M40 54 C40 40 47 30 60 30 C73 30 80 40 80 54 Z" fill={`url(#${u.shade})`} opacity={hooded ? 0.85 : 0.35} />
    </g>
  );
}

// ============================================================== monsters

const GlowEyes = ({ u, color, left = [52, 54], right = [68, 54], r = 2.2, slit = false }) => (
  <g filter={`url(#${u.glow})`}>
    {[left, right].map(([x, y], i) =>
      slit ? <ellipse key={i} cx={x} cy={y} rx={r * 1.4} ry={r * 0.55} fill={color} /> : <circle key={i} cx={x} cy={y} r={r} fill={color} />
    )}
  </g>
);

const MONSTERS = {
  troll: ({ p, u }) => (
    <g>
      <path d="M2 122 C4 92 24 80 40 78 L80 78 C96 80 116 92 118 122 Z" fill={`url(#${u.body})`} />
      <path d="M60 24 C84 24 96 40 94 60 C92 80 78 94 60 96 C42 94 28 80 26 60 C24 40 36 24 60 24 Z" fill={`url(#${u.skin})`} />
      {/* stony growths */}
      {[
        [36, 36, 4],
        [82, 34, 3.4],
        [30, 62, 3],
        [88, 66, 2.6],
      ].map(([x, y, rr], i) => (
        <circle key={i} cx={x} cy={y} r={rr} fill={mix(p.skin, "#000000", 0.35)} />
      ))}
      {/* heavy brow, deep-set eyes */}
      <path d="M32 48 C44 40 76 40 88 48 L86 56 C74 50 46 50 34 56 Z" fill={mix(p.skin, "#000000", 0.4)} />
      <ellipse cx="48" cy="56" rx="7" ry="4" fill="#000" opacity="0.7" />
      <ellipse cx="72" cy="56" rx="7" ry="4" fill="#000" opacity="0.7" />
      <GlowEyes u={u} color={p.accent} left={[48, 56]} right={[72, 56]} r={1.8} />
      <path d="M54 60 C52 68 50 72 54 74 L66 74 C70 72 68 68 66 60 Z" fill={mix(p.skin, "#000000", 0.3)} />
      {/* underbite and tusks */}
      <path d="M40 78 C48 86 72 86 80 78 L78 84 C70 92 50 92 42 84 Z" fill={mix(p.skin, "#000000", 0.45)} />
      <path d="M46 82 L44 70 L50 80 Z M74 82 L76 70 L70 80 Z" fill="#e6dcc4" />
    </g>
  ),
  ghoul: ({ p, u }) => (
    <g>
      <path d="M12 122 C14 96 30 84 44 82 L76 82 C90 84 106 96 108 122 Z" fill="#14120f" />
      <path d="M20 122 C16 80 28 30 60 24 C92 30 104 80 100 122 Z" fill="#1b1814" />
      <path d="M60 30 C72 30 78 40 78 54 C78 70 70 84 60 88 C50 84 42 70 42 54 C42 40 48 30 60 30 Z" fill={`url(#${u.skin})`} />
      <path d="M44 62 C48 70 52 72 54 76 M76 62 C72 70 68 72 66 76" stroke="#000" strokeOpacity="0.45" strokeWidth="2" fill="none" />
      <ellipse cx="51" cy="52" rx="6.5" ry="7" fill="#0a0806" />
      <ellipse cx="69" cy="52" rx="6.5" ry="7" fill="#0a0806" />
      <GlowEyes u={u} color={p.accent} left={[51, 53]} right={[69, 53]} r={1.4} />
      <path d="M58 60 L56 66 H64 L62 60 Z" fill="#0a0806" />
      <path d="M48 74 Q60 82 72 74 Q60 86 48 74 Z" fill="#1a0a08" />
      {range(7, (i) => (
        <path key={i} d={`M${50 + i * 3.4} 76 l1.2 ${i % 2 ? 4 : -3} l1.2 ${i % 2 ? -4 : 3}`} fill="#d8cfb8" />
      ))}
      <path d="M24 66 L30 58 L34 70 L40 60 L42 74" stroke="#2a2620" strokeWidth="2" fill="none" />
    </g>
  ),
  wraith: ({ p, u }) => (
    <g>
      <path d="M10 122 C6 80 26 24 60 20 C94 24 114 80 110 122 L100 112 L92 122 L84 110 L74 122 L66 112 L58 122 L50 110 L40 122 L32 112 L22 122 Z" fill="#0c0d12" />
      <path d="M26 100 C24 60 38 30 60 28 C82 30 96 60 94 100 C84 84 74 76 60 76 C46 76 36 84 26 100 Z" fill="#020203" />
      <GlowEyes u={u} color={p.accent} left={[51, 56]} right={[69, 56]} r={2.4} slit />
      <g filter={`url(#${u.soft})`} opacity="0.5">
        <path d="M30 110 C40 96 48 104 56 92 C62 104 72 96 86 110" stroke={p.accent} strokeWidth="3" fill="none" />
      </g>
      <path d="M10 122 C6 80 26 24 60 20 C94 24 114 80 110 122" fill="none" stroke={`url(#${u.rim})`} strokeWidth="1.2" />
    </g>
  ),
  lich: ({ p, u }) => (
    <g>
      <path d="M10 122 C12 94 28 84 44 80 L60 92 L76 80 C92 84 108 94 110 122 Z" fill="#1a1024" />
      <path d="M30 84 L44 62 L48 84 Z M90 84 L76 62 L72 84 Z" fill="#2a1a3a" stroke={p.accent} strokeOpacity="0.6" />
      {/* skull */}
      <path d="M60 30 C74 30 82 42 82 54 C82 64 76 70 74 76 L68 80 H52 L46 76 C44 70 38 64 38 54 C38 42 46 30 60 30 Z" fill={`url(#${u.skin})`} />
      <ellipse cx="51" cy="54" rx="6" ry="6.5" fill="#0a0612" />
      <ellipse cx="69" cy="54" rx="6" ry="6.5" fill="#0a0612" />
      <GlowEyes u={u} color={p.accent} left={[51, 55]} right={[69, 55]} r={1.9} />
      <path d="M58 62 L56 68 H64 L62 62 Z" fill="#0a0612" />
      <path d="M52 76 V82 M56 76 V83 M60 76 V83 M64 76 V83 M68 76 V82" stroke="#0a0612" strokeWidth="1.2" />
      <path d="M48 40 L56 46 M72 38 L66 44" stroke="#000" strokeOpacity="0.35" />
      {/* crown */}
      <path d="M40 38 L44 22 L50 32 L56 16 L60 28 L64 16 L70 32 L76 22 L80 38 Z" fill={`url(#${u.gold})`} />
      {[44, 56, 64, 76].map((x, i) => (
        <circle key={x} cx={x} cy={i === 1 || i === 2 ? 20 : 26} r="1.6" fill={p.accent} filter={`url(#${u.glow})`} />
      ))}
    </g>
  ),
  golem: ({ p, u }) => (
    <g>
      <path d="M4 122 L14 90 L40 80 L80 80 L106 90 L116 122 Z" fill={`url(#${u.body})`} />
      <path d="M40 28 L80 28 L88 46 L84 80 L72 92 L48 92 L36 80 L32 46 Z" fill={`url(#${u.skin})`} />
      <path d="M40 28 L60 36 L80 28 M32 46 L60 50 L88 46 M36 80 L60 72 L84 80" stroke="#000" strokeOpacity="0.35" fill="none" />
      <g filter={`url(#${u.glow})`}>
        <path d="M48 44 L56 58 L52 70 M74 40 L68 54 L72 64" stroke={p.accent} strokeWidth="1.2" fill="none" />
        <path d="M46 56 H56 M64 56 H74" stroke={p.accent} strokeWidth="2.6" strokeLinecap="round" />
      </g>
      <path d="M40 28 C46 24 54 26 60 24 C66 26 74 24 80 28" stroke="#4a6a3a" strokeWidth="3" fill="none" />
    </g>
  ),
  sovereign: ({ p, u }) => (
    <g>
      <g filter={`url(#${u.soft})`} opacity="0.6">
        <circle cx="60" cy="40" r="34" fill={p.accent} opacity="0.35" />
      </g>
      <path d="M0 122 L10 86 L38 76 L82 76 L110 86 L120 122 Z" fill={`url(#${u.body})`} />
      <path d="M10 86 L24 70 L38 76 Z M110 86 L96 70 L82 76 Z" fill="#3a3a44" />
      <path d="M42 30 L78 30 L86 48 L82 78 L70 90 L50 90 L38 78 L34 48 Z" fill={`url(#${u.skin})`} />
      <g filter={`url(#${u.glow})`}>
        <path d="M44 54 H56 M64 54 H76" stroke="#fff6d6" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M50 66 L54 76 M70 66 L66 76 M60 60 V70" stroke={p.accent} strokeWidth="1" />
      </g>
      {/* crown of the four elements */}
      <path d="M36 34 L40 12 L48 26 L54 6 L60 22 L66 6 L72 26 L80 12 L84 34 Z" fill={`url(#${u.gold})`} />
      {[
        [40, 14, "#ff7a2f"],
        [54, 9, "#3fb8e6"],
        [66, 9, "#9bc24a"],
        [80, 14, "#e8f6ff"],
      ].map(([x, y, col]) => (
        <circle key={x} cx={x} cy={y} r="2.4" fill={col} filter={`url(#${u.glow})`} />
      ))}
    </g>
  ),
};

// ============================================================== beasts

const BEASTS = {
  wolf: ({ p, u }) => (
    <g>
      <path d="M8 122 C12 100 30 88 44 86 L76 86 C90 88 108 100 112 122 Z" fill={`url(#${u.body})`} />
      <path d="M60 32 C70 32 78 38 82 46 L94 26 L96 54 C98 62 94 72 86 76 C80 86 70 94 60 98 C50 94 40 86 34 76 C26 72 22 62 24 54 L26 26 L38 46 C42 38 50 32 60 32 Z" fill={`url(#${u.skin})`} />
      <path d="M30 30 L36 44 L28 46 Z M90 30 L84 44 L92 46 Z" fill="#000" opacity="0.4" />
      {/* lighter muzzle and fur tufts */}
      <path d="M48 62 C50 74 54 84 60 88 C66 84 70 74 72 62 C68 66 64 68 60 68 C56 68 52 66 48 62 Z" fill={mix(p.skin, "#ffffff", 0.25)} />
      <path d="M28 70 L22 78 L32 76 M92 70 L98 78 L88 76" stroke={p.skin} strokeWidth="3" fill="none" />
      <path d="M40 52 L54 58 M80 52 L66 58" stroke="#000" strokeWidth="2" strokeOpacity="0.6" />
      <GlowEyes u={u} color={p.accent} left={[48, 56]} right={[72, 56]} r={2} slit />
      <path d="M56 80 C58 78 62 78 64 80 L60 84 Z" fill="#0a0806" />
      {/* snarl */}
      <path d="M50 88 Q60 96 70 88 Q60 100 50 88 Z" fill="#3a0a0a" />
      <path d="M52 89 l1.6 5 l1.6 -4.4 M68 89 l-1.6 5 l-1.6 -4.4" fill="#f0e8d6" />
    </g>
  ),
  bear: ({ p, u }) => (
    <g>
      <path d="M0 122 C4 94 28 80 46 80 L74 80 C92 80 116 94 120 122 Z" fill={`url(#${u.body})`} />
      {/* small ears flattened back in anger */}
      <path d="M28 40 C24 30 30 24 38 28 Z M92 40 C96 30 90 24 82 28 Z" fill={`url(#${u.skin})`} />
      <path d="M60 26 C84 26 96 42 94 62 C92 80 82 92 60 100 C38 92 28 80 26 62 C24 42 36 26 60 26 Z" fill={`url(#${u.skin})`} />
      {/* shaggy fur around the face */}
      {range(10, (i) => {
        const a = Math.PI * (0.15 + (i / 9) * 0.7);
        return <path key={i} d={`M${60 + Math.cos(a) * 34} ${60 + Math.sin(a) * 32} l${Math.cos(a) * 5} ${Math.sin(a) * 6}`} stroke={p.skin} strokeWidth="3" strokeLinecap="round" />;
      })}
      {/* snarling muzzle */}
      <path d="M44 66 C46 58 74 58 76 66 C78 80 70 92 60 96 C50 92 42 80 44 66 Z" fill={mix(p.skin, "#a0866a", 0.35)} />
      <path d="M53 64 C56 61 64 61 67 64 L60 70 Z" fill="#0a0806" />
      <path d="M50 78 Q60 74 70 78 L66 92 Q60 96 54 92 Z" fill="#3a0a0a" />
      <path d="M51 79 l2 6 l2 -5 M69 79 l-2 6 l-2 -5 M55 92 l1.4 -4 l1.4 4 M65 92 l-1.4 -4 l-1.4 4" fill="#efe6d2" />
      {/* furrowed brow, glaring eyes, an old scar */}
      <path d="M38 48 L54 54 M82 48 L66 54" stroke="#000" strokeWidth="2.6" strokeOpacity="0.65" />
      <GlowEyes u={u} color={p.accent} left={[47, 55]} right={[73, 55]} r={1.7} />
      <path d="M72 36 L80 58" stroke="#c9a090" strokeWidth="1.2" opacity="0.7" />
    </g>
  ),
  boar: ({ p, u }) => (
    <g>
      <path d="M4 122 C8 98 26 86 44 84 L76 84 C94 86 112 98 116 122 Z" fill={`url(#${u.body})`} />
      {range(9, (i) => (
        <path key={i} d={`M${30 + i * 7.5} ${34 - Math.sin(i / 2.6) * 8} l3 -10 l3 10`} fill={mix(p.skin, "#000000", 0.4)} />
      ))}
      <path d="M60 30 C78 30 88 44 86 60 C84 76 74 88 60 92 C46 88 36 76 34 60 C32 44 42 30 60 30 Z" fill={`url(#${u.skin})`} />
      <path d="M36 40 L28 26 L42 34 Z M84 40 L92 26 L78 34 Z" fill={`url(#${u.skin})`} />
      <ellipse cx="60" cy="80" rx="12" ry="8" fill={mix(p.skin, "#e0b0a0", 0.4)} />
      <ellipse cx="56" cy="80" rx="2" ry="3" fill="#1a0a08" />
      <ellipse cx="64" cy="80" rx="2" ry="3" fill="#1a0a08" />
      <path d="M46 84 C40 80 38 70 42 62 C42 72 46 78 50 82 Z M74 84 C80 80 82 70 78 62 C78 72 74 78 70 82 Z" fill="#efe6d2" />
      <GlowEyes u={u} color={p.accent} left={[48, 56]} right={[72, 56]} r={1.6} />
    </g>
  ),
  spider: ({ p, u }) => (
    <g>
      {[-1, 1].map((s) =>
        range(4, (i) => (
          <path key={`${s}${i}`} d={`M${60 + s * 18} ${56 + i * 6} Q${60 + s * (40 + i * 4)} ${30 + i * 14} ${60 + s * (58 - i * 2)} ${70 + i * 14}`} stroke={`url(#${u.skin})`} strokeWidth={5 - i * 0.6} fill="none" strokeLinecap="round" />
        ))
      )}
      <ellipse cx="60" cy="108" rx="34" ry="20" fill={`url(#${u.body})`} />
      <ellipse cx="60" cy="62" rx="24" ry="26" fill={`url(#${u.skin})`} />
      <g filter={`url(#${u.glow})`}>
        {[
          [53, 52, 3.4],
          [67, 52, 3.4],
          [47, 46, 2],
          [73, 46, 2],
          [55, 42, 1.6],
          [65, 42, 1.6],
          [44, 56, 1.4],
          [76, 56, 1.4],
        ].map(([x, y, rr], i) => (
          <circle key={i} cx={x} cy={y} r={rr} fill={p.accent} />
        ))}
      </g>
      <path d="M52 76 C48 84 50 90 54 92 L56 82 Z M68 76 C72 84 70 90 66 92 L64 82 Z" fill="#1a0e0a" stroke={p.accent} strokeOpacity="0.4" />
    </g>
  ),
  serpent: ({ p, u }) => (
    <g>
      <path d="M60 122 C40 112 36 96 44 86 L76 86 C84 96 80 112 60 122 Z" fill={`url(#${u.body})`} />
      {/* hood */}
      <path d="M60 40 C88 40 104 62 98 92 C92 104 76 108 60 108 C44 108 28 104 22 92 C16 62 32 40 60 40 Z" fill={`url(#${u.skin})`} />
      <path d="M60 52 C76 52 86 68 84 90 C78 98 68 100 60 100 C52 100 42 98 36 90 C34 68 44 52 60 52 Z" fill={mix(p.skin, "#000000", 0.35)} />
      {range(5, (i) => (
        <path key={i} d={`M${44 + i * 8} ${66 + (i % 2) * 6} q4 3 8 0`} stroke={p.accent} strokeOpacity="0.35" fill="none" />
      ))}
      {/* head */}
      <path d="M60 22 C70 22 76 30 76 40 C76 50 68 56 60 58 C52 56 44 50 44 40 C44 30 50 22 60 22 Z" fill={`url(#${u.skin})`} />
      <GlowEyes u={u} color={p.accent} left={[53, 38]} right={[67, 38]} r={2} slit />
      <path d="M60 58 V66 L57 70 M60 66 L63 70" stroke="#c23a3a" strokeWidth="1.2" fill="none" />
    </g>
  ),
  drake: ({ p, u }) => (
    <g>
      <path d="M4 122 C8 98 28 86 44 84 L76 84 C92 86 112 98 116 122 Z" fill={`url(#${u.body})`} />
      {/* swept-back horns and cheek frills */}
      <path d="M44 36 C36 24 34 12 38 2 C40 14 46 22 54 28 Z M76 36 C84 24 86 12 82 2 C80 14 74 22 66 28 Z" fill="#d8ccb0" />
      <path d="M36 52 L14 40 L22 52 L10 58 L26 62 L34 66 Z M84 52 L106 40 L98 52 L110 58 L94 62 L86 66 Z" fill={mix(p.skin, "#000000", 0.25)} stroke={p.accent} strokeOpacity="0.35" />
      {/* long reptile skull: wide at the eyes, a narrow snout running down */}
      <path d="M60 24 C76 24 86 36 86 50 C86 60 78 66 72 74 C70 84 68 96 64 104 L56 104 C52 96 50 84 48 74 C42 66 34 60 34 50 C34 36 44 24 60 24 Z" fill={`url(#${u.skin})`} />
      {/* brow ridges and scales along the snout */}
      <path d="M38 46 L52 50 M82 46 L68 50" stroke="#000" strokeWidth="2.6" strokeOpacity="0.6" />
      {range(5, (i) => (
        <path key={i} d={`M${54 + (i % 2) * 2} ${62 + i * 8} q${4 - (i % 2) * 2} 3 ${8 - (i % 2) * 4} 0`} stroke={p.accent} strokeOpacity="0.35" fill="none" />
      ))}
      <GlowEyes u={u} color={p.accent} left={[45, 52]} right={[75, 52]} r={2.1} slit />
      {/* nostrils with smoke, teeth along the jaw */}
      <path d="M55 98 l2 -3 M65 98 l-2 -3" stroke="#0a0806" strokeWidth="2" strokeLinecap="round" />
      <path d="M50 78 l2 4 l1 -4 l2 5 l1 -5 M70 78 l-2 4 l-1 -4 l-2 5 l-1 -5" stroke="#efe6d2" fill="none" strokeWidth="0.9" />
      <g filter={`url(#${u.soft})`} opacity="0.6" className="ca-anim ca-rise">
        <circle cx="55" cy="92" r="4" fill="#5a5048" />
        <circle cx="66" cy="90" r="5" fill="#5a5048" />
      </g>
      {p.crowned && <path d="M50 26 L53 18 L57 24 L60 16 L63 24 L67 18 L70 26 Z" fill={`url(#${u.gold})`} />}
    </g>
  ),
};

export default function Portrait({ portrait, size = 96, className = "", title, dim = false }) {
  const uid = useId().replace(/:/g, "");
  const p = { accent: "#e2c46c", skin: "#d9a77f", hair: "#3b2416", bg: ["#12151c", "#d4ab4a"], kind: "human", ...portrait };
  const [dark, light] = p.bg;
  const u = Object.fromEntries(["bg", "skin", "cloth", "steel", "gold", "body", "rim", "shade", "vig", "glow", "soft"].map((k) => [k, `${uid}-${k}`]));
  const Subject = p.kind === "monster" ? MONSTERS[p.species] ?? MONSTERS.ghoul : p.kind === "beast" ? BEASTS[p.species] ?? BEASTS.wolf : Human;
  const cloth = p.outfitColor ?? mix(light, "#000000", 0.72);

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      // Framed like a medallion: dark gold rim.
      className={`shrink-0 rounded-full shadow-[0_0_0_2px_#6f5317,0_0_0_3px_#000,0_6px_14px_rgba(0,0,0,.6)] ${className}`}
      role="img"
      aria-label={title}
      style={dim ? { filter: "grayscale(1) brightness(0.35)" } : undefined}
    >
      <defs>
        <radialGradient id={u.bg} cx="0.5" cy="0.32" r="0.75">
          <stop offset="0" stopColor={mix(light, "#ffffff", 0.15)} stopOpacity="0.95" />
          <stop offset="0.35" stopColor={mix(light, dark, 0.55)} />
          <stop offset="1" stopColor={mix(dark, "#000000", 0.4)} />
        </radialGradient>
        {/* skin: lit from behind-left, shadowed on the right */}
        <linearGradient id={u.skin} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={mix(p.skin, mix(light, "#ffffff", 0.5), 0.25)} />
          <stop offset="0.5" stopColor={mix(p.skin, "#000000", 0.12)} />
          <stop offset="1" stopColor={mix(p.skin, "#000000", 0.45)} />
        </linearGradient>
        <linearGradient id={u.cloth} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={mix(cloth, "#ffffff", 0.12)} />
          <stop offset="0.6" stopColor={mix(cloth, "#000000", 0.35)} />
          <stop offset="1" stopColor={mix(cloth, "#000000", 0.75)} />
        </linearGradient>
        <linearGradient id={u.steel} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c9cfd8" />
          <stop offset="0.4" stopColor="#6b737f" />
          <stop offset="1" stopColor="#1c2027" />
        </linearGradient>
        <linearGradient id={u.gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="0.4" stopColor="#d4ab4a" />
          <stop offset="1" stopColor="#5a420f" />
        </linearGradient>
        <linearGradient id={u.body} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(p.skin, "#000000", 0.45)} />
          <stop offset="1" stopColor="#050505" />
        </linearGradient>
        <linearGradient id={u.rim} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(light, "#ffffff", 0.4)} />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={u.shade} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.9" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={u.vig} cx="0.5" cy="0.45" r="0.62">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.75" />
        </radialGradient>
        <filter id={u.glow} filterUnits="userSpaceOnUse" x="-20" y="-20" width="160" height="160">
          <feGaussianBlur stdDeviation="1.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={u.soft} filterUnits="userSpaceOnUse" x="-20" y="-20" width="160" height="160">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <rect width="120" height="120" fill={`url(#${u.bg})`} />
      <Subject p={p} u={u} />
      <rect width="120" height="120" fill={`url(#${u.vig})`} />
    </svg>
  );
}
