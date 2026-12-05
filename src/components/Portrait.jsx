import React from "react";
import { CastDrawing, hasComicArt } from "../story/comic/cast";
import { InkDefs, useInkIds } from "../story/comic/ink";

// Flat geometric avatars, in the same poster style as the card art: a disc of
// the character's colour, a figure built from a few solid shapes, no shading,
// and their accent colour on one or two details (eyes, trim, a crown).
//
// portrait = {
//   bg: [dark, light]           the disc is a muted take on `light`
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

const GRAPHITE = "#0b1b45";
const PAPER = "#ffffff";

function mix(a, b, amount) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * amount).toString(16).padStart(2, "0")).join("")}`;
}
const shade = (c, n = 0.25) => mix(c, GRAPHITE, n);

export const PLAYER_PORTRAIT = {
  art: "player",
  bg: ["#0e2356", "#fac602"],
  kind: "human",
  skin: "#d9a77f",
  hair: "#3b2416",
  head: "short",
  outfit: "coat",
  outfitColor: "#33373e",
  beard: "stubble",
  mouth: "grim",
  accent: "#fac602",
};

// The shoulders every bust stands on.
const SHOULDERS = "M14 124 C16 100 34 88 60 88 C86 88 104 100 106 124 Z";

// ============================================================== humans

const OUTFITS = {
  robe: ({ p, cloth }) => (
    <g>
      <path d={SHOULDERS} fill={cloth} />
      <path d="M48 88 L60 108 L72 88 Z" fill={shade(cloth, 0.35)} />
      <path d="M46 88 L60 110 L74 88" fill="none" stroke={p.accent} strokeWidth="2.4" strokeLinejoin="round" />
    </g>
  ),
  leather: ({ cloth }) => (
    <g>
      <path d={SHOULDERS} fill={cloth} />
      <path d="M32 94 L54 124 H64 L40 92 Z" fill={shade(cloth, 0.4)} />
    </g>
  ),
  plate: ({ p }) => (
    <g>
      <path d={SHOULDERS} fill="#8e939c" />
      <path d="M14 110 C16 96 28 88 44 88 L40 104 Z M106 110 C104 96 92 88 76 88 L80 104 Z" fill="#b8bbc1" />
      <rect x="57" y="92" width="6" height="32" fill={p.accent} />
    </g>
  ),
  coat: ({ p, cloth }) => (
    <g>
      <path d={SHOULDERS} fill={cloth} />
      <path d="M44 88 L60 104 L76 88 L70 86 L60 96 L50 86 Z" fill={shade(cloth, 0.4)} />
      <circle cx="60" cy="110" r="2.6" fill={p.accent} />
    </g>
  ),
};

const MOUTHS = {
  grim: "M54 72 H66",
  smirk: "M54 72.5 Q61 73.5 66 70",
  sneer: "M54 73 L60 71 L66 73",
  grin: "M53 70 Q60 77 67 70",
  calm: "M55 71.5 Q60 73.5 65 71.5",
};
const BROWS = {
  grim: ["M46 49 L55 50", "M65 50 L74 49"],
  smirk: ["M46 48 L55 48", "M65 50 L74 47"],
  sneer: ["M46 47 L55 51", "M65 51 L74 47"],
  grin: ["M46 49 L55 48", "M65 48 L74 49"],
  calm: ["M46 49.5 L55 49.5", "M65 49.5 L74 49.5"],
};

const HAIR_BACK = {
  long: (c) => <path d="M38 48 C36 70 36 88 32 100 H88 C84 88 84 70 82 48 Z" fill={c} />,
};
const HAIR_FRONT = {
  short: (c) => <path d="M39 50 C38 34 48 27 60 27 C72 27 82 34 81 50 C76 42 68 39 60 39 C52 39 44 42 39 50 Z" fill={c} />,
  long: (c) => <path d="M38 52 C37 34 48 27 60 27 C72 27 83 34 82 52 C78 42 70 38 60 38 C50 38 42 42 38 52 Z" fill={c} />,
  messy: (c) => <path d="M37 50 L40 32 L48 34 L52 24 L60 30 L68 23 L72 33 L80 31 L83 50 C78 42 70 38 60 38 C50 38 42 42 37 50 Z" fill={c} />,
  shaved: () => null,
  bandana: (c, p) => (
    <g>
      <path d="M38 46 C38 32 48 27 60 27 C72 27 82 32 82 46 Z" fill={p.accent} />
      <path d="M80 42 L92 50 L86 54 Z" fill={p.accent} />
    </g>
  ),
  hat: (c, p) => (
    <g>
      <path d="M22 44 H98 L96 48 H24 Z" fill={GRAPHITE} />
      <path d="M40 44 L44 20 H76 L80 44 Z" fill={GRAPHITE} />
      <rect x="42" y="36" width="36" height="5" fill={p.accent} />
    </g>
  ),
  helm: (c, p) => (
    <g>
      <path d="M36 58 C36 34 46 25 60 25 C74 25 84 34 84 58 L76 58 L76 48 H44 V58 Z" fill="#8e939c" />
      <rect x="58" y="25" width="4" height="24" fill="#b8bbc1" />
      <rect x="44" y="48" width="32" height="3" fill={p.accent} />
    </g>
  ),
};

function Human({ p }) {
  const head = p.head ?? "short";
  const Outfit = OUTFITS[p.outfit] ?? OUTFITS.robe;
  const cloth = p.outfitColor ?? shade(p.bg[1], 0.6);
  const mouth = p.mouth ?? "grim";
  const hooded = head === "hood";
  const eyes = p.glowEyes ? p.accent : GRAPHITE;
  return (
    <g>
      {HAIR_BACK[head]?.(p.hair)}
      {hooded && <path d="M26 124 C24 70 36 26 60 24 C84 26 96 70 94 124 Z" fill={shade(cloth, 0.2)} />}
      <Outfit p={p} cloth={cloth} />
      {/* neck and face */}
      <rect x="52" y="72" width="16" height="18" fill={shade(p.skin, 0.25)} />
      <path d="M60 32 C72 32 80 41 80 54 C80 68 71 80 60 80 C49 80 40 68 40 54 C40 41 48 32 60 32 Z" fill={p.skin} />
      {hooded && <path d="M36 62 C34 40 44 30 60 30 C76 30 86 40 84 62 C80 46 72 40 60 40 C48 40 40 46 36 62 Z" fill={shade(cloth, 0.2)} />}
      {/* eyes, brows, mouth */}
      <circle cx="51" cy="55" r="2.4" fill={eyes} />
      <circle cx="69" cy="55" r="2.4" fill={eyes} />
      {!hooded &&
        (BROWS[mouth] ?? BROWS.grim).map((d, i) => <path key={i} d={d} stroke={shade(p.hair, 0.2)} strokeWidth="2.4" strokeLinecap="round" />)}
      {!p.mask && <path d={MOUTHS[mouth] ?? MOUTHS.grim} fill="none" stroke={shade(p.skin, 0.6)} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {/* details */}
      {p.age === "old" && <path d="M47 62 L49 66 M73 62 L71 66" stroke={shade(p.skin, 0.4)} strokeWidth="1.6" strokeLinecap="round" />}
      {p.freckles && [47, 50, 70, 73].map((x, i) => <circle key={i} cx={x} cy={62 + (i % 2)} r="0.9" fill={shade(p.skin, 0.4)} />)}
      {p.scar && <path d="M45 44 L54 62" stroke={mix(p.skin, "#ef4a52", 0.5)} strokeWidth="2" strokeLinecap="round" />}
      {p.warpaint && <path d="M44 60 H56 M64 60 H76" stroke={p.accent} strokeWidth="3" strokeLinecap="round" />}
      {p.beard === "beard" && <path d="M41 60 C43 76 50 86 60 86 C70 86 77 76 79 60 C74 70 68 74 60 74 C52 74 46 70 41 60 Z" fill={p.hair} />}
      {p.beard === "stubble" && <path d="M43 64 C46 74 52 80 60 80 C68 80 74 74 77 64 C72 70 66 74 60 74 C54 74 48 70 43 64 Z" fill={p.hair} opacity="0.4" />}
      {p.beard === "moustache" && <path d="M52 69 Q60 64 68 69 Q60 68 52 69 Z" fill={p.hair} />}
      {p.mask && <path d="M41 63 H79 C78 72 70 80 60 80 C50 80 42 72 41 63 Z" fill={GRAPHITE} />}
      {!hooded && HAIR_FRONT[head]?.(p.hair, p)}
    </g>
  );
}

// ============================================================== monsters

const glowEye = (x, y, c, r = 3) => <circle cx={x} cy={y} r={r} fill={c} />;

const MONSTERS = {
  troll: ({ p }) => (
    <g>
      <path d={SHOULDERS} fill={shade(p.skin, 0.35)} />
      <path d="M32 58 C32 36 44 28 60 28 C76 28 88 36 88 58 C88 76 76 86 60 86 C44 86 32 76 32 58 Z" fill={p.skin} />
      <rect x="38" y="46" width="44" height="7" rx="3.5" fill={shade(p.skin, 0.35)} />
      {glowEye(50, 57, p.accent, 2.6)}
      {glowEye(70, 57, p.accent, 2.6)}
      <rect x="46" y="70" width="28" height="4" rx="2" fill={shade(p.skin, 0.55)} />
      <path d="M48 72 L50 62 L53 72 Z M67 72 L70 62 L72 72 Z" fill={PAPER} />
    </g>
  ),
  ghoul: ({ p }) => (
    <g>
      <path d={SHOULDERS} fill={GRAPHITE} />
      <path d="M44 34 C50 28 70 28 76 34 C80 46 78 66 70 80 C64 86 56 86 50 80 C42 66 40 46 44 34 Z" fill={p.skin} />
      <ellipse cx="52" cy="54" rx="5" ry="6" fill={GRAPHITE} />
      <ellipse cx="68" cy="54" rx="5" ry="6" fill={GRAPHITE} />
      {glowEye(52, 55, p.accent, 1.8)}
      {glowEye(68, 55, p.accent, 1.8)}
      <path d="M52 72 H68 M55 69 V75 M60 69 V75 M65 69 V75" stroke={GRAPHITE} strokeWidth="1.8" strokeLinecap="round" />
    </g>
  ),
  wraith: ({ p }) => (
    <g>
      <path d="M20 124 C22 80 34 24 60 22 C86 24 98 80 100 124 L88 116 L76 124 L64 116 L52 124 L40 116 L30 124 Z" fill={GRAPHITE} />
      <path d="M42 66 C42 46 50 38 60 38 C70 38 78 46 78 66 C74 74 68 78 60 78 C52 78 46 74 42 66 Z" fill="#000000" opacity="0.55" />
      {glowEye(52, 58, p.accent, 3.2)}
      {glowEye(68, 58, p.accent, 3.2)}
    </g>
  ),
  lich: ({ p }) => (
    <g>
      <path d={SHOULDERS} fill={GRAPHITE} />
      <path d="M46 88 L60 112 L74 88" fill="none" stroke={p.accent} strokeWidth="2.4" />
      <path d="M40 54 C40 38 49 30 60 30 C71 30 80 38 80 54 C80 64 76 70 72 72 V80 H48 V72 C44 70 40 64 40 54 Z" fill={PAPER} />
      <circle cx="51" cy="55" r="6" fill={GRAPHITE} />
      <circle cx="69" cy="55" r="6" fill={GRAPHITE} />
      {glowEye(51, 55, p.accent, 2)}
      {glowEye(69, 55, p.accent, 2)}
      <path d="M57 64 L60 68 L63 64 Z" fill={GRAPHITE} />
      <path d="M52 76 V80 M56 76 V80 M60 76 V80 M64 76 V80 M68 76 V80" stroke={GRAPHITE} strokeWidth="1.4" />
      <path d="M40 32 L46 18 L53 28 L60 14 L67 28 L74 18 L80 32 Z" fill={p.accent} />
    </g>
  ),
  golem: ({ p }) => (
    <g>
      <path d="M12 124 V102 C12 94 20 88 30 88 H90 C100 88 108 94 108 102 V124 Z" fill={shade(p.skin, 0.3)} />
      <rect x="36" y="30" width="48" height="54" rx="6" fill={p.skin} />
      <path d="M46 30 L50 44 L44 52 M78 62 L70 68 L74 84" fill="none" stroke={shade(p.skin, 0.45)} strokeWidth="2" strokeLinejoin="round" />
      <rect x="44" y="52" width="32" height="8" rx="4" fill={GRAPHITE} />
      {glowEye(60, 56, p.accent, 3.4)}
    </g>
  ),
  sovereign: ({ p }) => (
    <g>
      <path d={SHOULDERS} fill={GRAPHITE} />
      <path d="M22 106 C26 92 38 88 48 88 L40 110 Z M98 106 C94 92 82 88 72 88 L80 110 Z" fill={p.accent} />
      <path d="M42 56 C42 40 50 34 60 34 C70 34 78 40 78 56 C78 70 70 82 60 82 C50 82 42 70 42 56 Z" fill={shade(p.skin, 0.5)} />
      {glowEye(52, 57, p.accent, 2.4)}
      {glowEye(68, 57, p.accent, 2.4)}
      <path d="M40 38 L42 14 L50 26 L60 8 L70 26 L78 14 L80 38 Z" fill={p.accent} />
      <rect x="40" y="36" width="40" height="5" fill={shade(p.accent, 0.3)} />
    </g>
  ),
};

// ============================================================== beasts

const BEASTS = {
  wolf: ({ p }) => (
    <g>
      <path d="M34 50 L38 18 L54 38 Z M86 50 L82 18 L66 38 Z" fill={shade(p.skin, 0.2)} />
      <path d="M30 124 C28 80 36 36 60 34 C84 36 92 80 90 124 Z" fill={p.skin} />
      <path d="M46 70 L60 98 L74 70 C70 64 66 62 60 62 C54 62 50 64 46 70 Z" fill={mix(p.skin, PAPER, 0.45)} />
      <path d="M55 92 H65 L60 98 Z" fill={GRAPHITE} />
      <path d="M44 56 L54 58 L46 61 Z M76 56 L66 58 L74 61 Z" fill={p.accent} />
    </g>
  ),
  bear: ({ p }) => (
    <g>
      <circle cx="36" cy="38" r="11" fill={shade(p.skin, 0.2)} />
      <circle cx="84" cy="38" r="11" fill={shade(p.skin, 0.2)} />
      <path d={SHOULDERS} fill={shade(p.skin, 0.25)} />
      <circle cx="60" cy="62" r="30" fill={p.skin} />
      <ellipse cx="60" cy="76" rx="14" ry="11" fill={mix(p.skin, PAPER, 0.3)} />
      <ellipse cx="60" cy="71" rx="5" ry="3.5" fill={GRAPHITE} />
      {glowEye(48, 56, p.accent, 2.6)}
      {glowEye(72, 56, p.accent, 2.6)}
    </g>
  ),
  boar: ({ p }) => (
    <g>
      <path d={SHOULDERS} fill={shade(p.skin, 0.25)} />
      <path d="M34 44 L42 26 L50 40 Z M86 44 L78 26 L70 40 Z" fill={shade(p.skin, 0.2)} />
      <path d="M32 60 C32 42 44 34 60 34 C76 34 88 42 88 60 C88 76 76 88 60 88 C44 88 32 76 32 60 Z" fill={p.skin} />
      <rect x="47" y="66" width="26" height="18" rx="9" fill={mix(p.skin, "#ef4a52", 0.25)} />
      <circle cx="55" cy="75" r="2.4" fill={GRAPHITE} />
      <circle cx="65" cy="75" r="2.4" fill={GRAPHITE} />
      <path d="M44 80 C40 74 40 68 42 64 L46 76 Z M76 80 C80 74 80 68 78 64 L74 76 Z" fill={PAPER} />
      {glowEye(48, 54, p.accent, 2.4)}
      {glowEye(72, 54, p.accent, 2.4)}
    </g>
  ),
  spider: ({ p }) => (
    <g>
      <g stroke={shade(p.skin, 0.3)} strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M44 66 L22 50 L12 76 M42 74 L20 74 L14 100 M76 66 L98 50 L108 76 M78 74 L100 74 L106 100" />
      </g>
      <ellipse cx="60" cy="104" rx="30" ry="24" fill={shade(p.skin, 0.25)} />
      <circle cx="60" cy="64" r="22" fill={p.skin} />
      {[
        [52, 58, 3],
        [68, 58, 3],
        [46, 52, 2],
        [74, 52, 2],
        [55, 50, 1.6],
        [65, 50, 1.6],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={p.accent} />
      ))}
      <path d="M54 80 L56 88 M66 80 L64 88" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
    </g>
  ),
  serpent: ({ p }) => (
    <g>
      <path d="M40 124 C40 104 80 104 80 88 C80 78 70 74 60 74" fill="none" stroke={shade(p.skin, 0.2)} strokeWidth="22" />
      <path d="M38 60 C38 40 48 30 60 30 C72 30 82 40 82 60 C82 72 72 80 60 80 C48 80 38 72 38 60 Z" fill={p.skin} />
      <path d="M48 52 L56 54 L48 58 Z M72 52 L64 54 L72 58 Z" fill={p.accent} />
      <path d="M60 80 V92 M60 92 L56 98 M60 92 L64 98" stroke="#ef4a52" strokeWidth="2" strokeLinecap="round" />
      <path d="M52 40 H68 M50 46 H70" stroke={shade(p.skin, 0.25)} strokeWidth="2" />
    </g>
  ),
  drake: ({ p }) => (
    <g>
      <path d="M40 40 L28 14 L50 32 Z M80 40 L92 14 L70 32 Z" fill={PAPER} />
      <path d={SHOULDERS} fill={shade(p.skin, 0.3)} />
      <path d="M36 54 C36 38 46 30 60 30 C74 30 84 38 84 54 L78 84 C72 90 48 90 42 84 Z" fill={p.skin} />
      <path d="M46 72 H74 L70 84 H50 Z" fill={shade(p.skin, 0.35)} />
      <circle cx="54" cy="76" r="1.6" fill={GRAPHITE} />
      <circle cx="66" cy="76" r="1.6" fill={GRAPHITE} />
      <path d="M44 52 L56 56 L44 59 Z M76 52 L64 56 L76 59 Z" fill={p.accent} />
      {p.crowned && <path d="M44 32 L46 18 L53 26 L60 14 L67 26 L74 18 L76 32 Z" fill="#fac602" />}
    </g>
  ),
};

/** The main cast's portraits: their inked comic head, in the same tile. */
function ComicHead({ id }) {
  const ids = useInkIds();
  return (
    <svg x="0" y="0" width="120" height="120" viewBox="45 22 210 210" overflow="hidden">
      <InkDefs ids={ids} />
      <CastDrawing id={id} ids={ids} />
    </svg>
  );
}

export default function Portrait({ portrait, size = 96, className = "", title, dim = false }) {
  const p = { accent: "#fac602", skin: "#d9a77f", hair: "#3b2416", bg: ["#0e2356", "#86a8e3"], kind: "human", ...portrait };
  const Subject = p.kind === "monster" ? MONSTERS[p.species] ?? MONSTERS.ghoul : p.kind === "beast" ? BEASTS[p.species] ?? BEASTS.wolf : Human;
  // The tile: the character's colour, bright, with a lighter burst behind the
  // head, framed by a thick dark outline (the arcade avatar frame).
  const tile = mix(p.bg[1], "#15306a", 0.25);
  const clip = `pt-${React.useId().replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={title}
      style={dim ? { filter: "grayscale(1) brightness(0.45)" } : undefined}
    >
      <defs>
        <clipPath id={clip}>
          <rect x="3" y="3" width="114" height="114" rx="26" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="120" height="120" fill={tile} />
        <circle cx="60" cy="52" r="44" fill={mix(p.bg[1], "#ffffff", 0.3)} opacity="0.55" />
        {p.art && hasComicArt(p.art) ? <ComicHead id={p.art} /> : <Subject p={p} />}
        <rect x="3" y="3" width="114" height="114" rx="26" fill="none" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="10" transform="translate(0 4)" />
      </g>
      <rect x="3" y="3" width="114" height="114" rx="26" fill="none" stroke="#0b1b45" strokeWidth="6" />
    </svg>
  );
}
