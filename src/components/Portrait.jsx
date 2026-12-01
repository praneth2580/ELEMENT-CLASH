import React, { useId } from "react";

// Character portraits drawn as SVG from a small config (see `portrait` in
// opponents.js): background colours, skin, hair, headwear, robe, eyes, mouth
// and an optional extra (freckles, beard, glowing eyes).

const MOUTHS = {
  grin: <path d="M52 63 Q60 71 68 63" fill="#7f1d1d" stroke="#3f0d0d" strokeWidth="1.2" />,
  calm: <path d="M54 65 Q60 68 66 65" fill="none" stroke="#5b2a1a" strokeWidth="1.6" strokeLinecap="round" />,
  shout: <ellipse cx="60" cy="66" rx="5.5" ry="4.5" fill="#450a0a" stroke="#1c0606" strokeWidth="1" />,
  smirk: <path d="M54 65 Q61 68 67 62" fill="none" stroke="#5b2a1a" strokeWidth="1.6" strokeLinecap="round" />,
  stern: <path d="M54 66 L66 66" stroke="#3b1d12" strokeWidth="1.8" strokeLinecap="round" />,
  flat: <path d="M55 66 L65 66" stroke="#1e1b4b" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />,
};

const BROWS = {
  grin: ["M47 44 Q52 41 56 44", "M64 44 Q68 41 73 44"],
  calm: ["M47 45 Q52 43 56 45", "M64 45 Q68 43 73 45"],
  shout: ["M46 42 L56 46", "M64 46 L74 42"],
  smirk: ["M47 43 Q52 41 56 44", "M64 45 Q68 44 73 45"],
  stern: ["M46 43 L56 46", "M64 46 L74 43"],
  flat: ["M47 45 L56 45", "M64 45 L73 45"],
};

function BackHair({ style, hair }) {
  if (style === "long")
    return <path d="M36 50 C34 30 48 22 60 22 C72 22 86 30 84 50 L88 96 L32 96 Z" fill={hair} />;
  if (style === "wild")
    return <path d="M38 48 C36 28 52 20 64 22 C80 24 92 34 104 30 C96 40 100 50 108 56 C94 58 88 66 82 70 L40 70 Z" fill={hair} />;
  if (style === "hood" || style === "sovereign")
    return <path d="M30 104 C28 60 38 24 60 20 C82 24 92 60 90 104 Z" fill={style === "hood" ? hair : "#1e1b4b"} />;
  return null;
}

function Headwear({ style, hair, trim }) {
  switch (style) {
    case "messy":
      return (
        <path
          d="M39 46 C38 30 48 24 60 24 C73 24 83 31 81 46 L77 38 L73 44 L69 34 L64 42 L58 32 L54 42 L49 34 L46 44 Z"
          fill={hair}
        />
      );
    case "long":
      return <path d="M39 48 C38 31 48 25 60 25 C72 25 82 31 81 48 C74 38 66 34 60 34 C54 34 46 38 39 48 Z" fill={hair} />;
    case "wild":
      return <path d="M39 47 C38 31 50 24 62 25 C74 26 84 34 82 46 C76 38 70 34 62 35 C54 36 46 40 39 47 Z" fill={hair} />;
    case "helmet":
      return (
        <g>
          <path d="M36 50 C36 28 48 20 60 20 C72 20 84 28 84 50 Z" fill="#78716c" stroke="#292524" strokeWidth="1.5" />
          <rect x="57" y="40" width="6" height="18" rx="2" fill="#a8a29e" stroke="#292524" strokeWidth="1" />
          <path d="M36 42 C26 36 22 24 26 14 C30 26 34 32 40 34 Z" fill="#e7e5e4" stroke="#292524" strokeWidth="1" />
          <path d="M84 42 C94 36 98 24 94 14 C90 26 86 32 80 34 Z" fill="#e7e5e4" stroke="#292524" strokeWidth="1" />
          <path d="M36 50 L84 50" stroke={trim} strokeWidth="3" />
        </g>
      );
    case "crown":
      return (
        <g>
          <path d="M40 44 C40 32 49 27 60 27 C71 27 80 32 80 44 C72 38 66 36 60 36 C54 36 48 38 40 44 Z" fill={hair} />
          <path d="M42 34 L46 18 L53 28 L60 12 L67 28 L74 18 L78 34 Z" fill={trim} stroke="#78350f" strokeWidth="1.2" />
          <circle cx="60" cy="24" r="2.5" fill="#dc2626" />
        </g>
      );
    case "hood":
      return (
        <path
          d="M34 70 C32 40 42 22 60 20 C78 22 88 40 86 70 C80 52 72 40 60 40 C48 40 40 52 34 70 Z"
          fill={hair}
          stroke="#000"
          strokeOpacity="0.3"
        />
      );
    case "sovereign":
      return (
        <g>
          <circle cx="60" cy="22" r="26" fill="none" stroke={trim} strokeOpacity="0.4" strokeWidth="2" />
          <path d="M38 40 L40 14 L49 26 L54 6 L60 22 L66 6 L71 26 L80 14 L82 40 Z" fill={trim} stroke="#78350f" strokeWidth="1.2" />
          <circle cx="44" cy="30" r="2.6" fill="#f97316" />
          <circle cx="54" cy="28" r="2.6" fill="#38bdf8" />
          <circle cx="66" cy="28" r="2.6" fill="#84cc16" />
          <circle cx="76" cy="30" r="2.6" fill="#e2e8f0" />
          <path d="M40 44 C42 36 50 34 60 34 C70 34 78 36 80 44" fill="none" stroke="#fafaf9" strokeWidth="4" />
        </g>
      );
    default:
      return null;
  }
}

export default function Portrait({ portrait, size = 96, className = "", title, dim = false }) {
  const uid = useId().replace(/:/g, "");
  const p = portrait;
  const glow = p.extra === "glow";

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={title}
      style={dim ? { filter: "grayscale(1) brightness(0.35)" } : undefined}
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="0.5" cy="0.35" r="0.75">
          <stop offset="0" stopColor={p.bg[1]} />
          <stop offset="1" stopColor={p.bg[0]} />
        </radialGradient>
        <clipPath id={`clip-${uid}`}>
          <circle cx="60" cy="60" r="56" />
        </clipPath>
        <filter id={`glow-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g clipPath={`url(#clip-${uid})`}>
        <rect width="120" height="120" fill={`url(#bg-${uid})`} />
        <BackHair style={p.headwear} hair={p.hair} />
        {/* shoulders & robe */}
        <path d="M8 124 C12 94 32 82 60 82 C88 82 108 94 112 124 Z" fill={p.robe} />
        <path d="M44 84 L60 104 L76 84" fill="none" stroke={p.trim} strokeWidth="3" />
        {/* neck & head */}
        <rect x="53" y="66" width="14" height="18" rx="4" fill={p.skin} />
        <rect x="53" y="66" width="14" height="18" rx="4" fill="#000" opacity="0.15" />
        <ellipse cx="39.5" cy="54" rx="3.5" ry="5" fill={p.skin} />
        <ellipse cx="80.5" cy="54" rx="3.5" ry="5" fill={p.skin} />
        <ellipse cx="60" cy="52" rx="21" ry="24" fill={p.skin} />
        {/* eyes & brows */}
        <g filter={glow ? `url(#glow-${uid})` : undefined}>
          <ellipse cx="51.5" cy="51" rx="2.8" ry="3.2" fill={p.eyes} />
          <ellipse cx="68.5" cy="51" rx="2.8" ry="3.2" fill={p.eyes} />
        </g>
        {!glow && (
          <>
            <circle cx="52.5" cy="50" r="0.9" fill="#fff" />
            <circle cx="69.5" cy="50" r="0.9" fill="#fff" />
          </>
        )}
        {(BROWS[p.mouth] ?? BROWS.calm).map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#1f1308" strokeOpacity="0.75" strokeWidth="1.8" strokeLinecap="round" />
        ))}
        {/* cheeks & extras */}
        <ellipse cx="46" cy="60" rx="4" ry="2.4" fill="#f43f5e" opacity="0.18" />
        <ellipse cx="74" cy="60" rx="4" ry="2.4" fill="#f43f5e" opacity="0.18" />
        {p.extra === "freckles" &&
          [
            [45, 57],
            [48, 59],
            [44, 60],
            [72, 57],
            [75, 59],
            [76, 56],
          ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="0.8" fill="#9a3412" opacity="0.7" />)}
        {p.extra === "beard" && (
          <path d="M40 56 C42 76 50 84 60 84 C70 84 78 76 80 56 C74 66 68 70 60 70 C52 70 46 66 40 56 Z" fill={p.hair} />
        )}
        {MOUTHS[p.mouth] ?? MOUTHS.calm}
        <Headwear style={p.headwear} hair={p.hair} trim={p.trim} />
      </g>
      <circle cx="60" cy="60" r="56" fill="none" stroke={p.trim} strokeWidth="3" />
    </svg>
  );
}

export const PLAYER_PORTRAIT = {
  bg: ["#0f172a", "#f59e0b"],
  skin: "#e0ac83",
  hair: "#27272a",
  headwear: "messy",
  robe: "#1e3a8a",
  trim: "#fbbf24",
  eyes: "#1f2937",
  mouth: "smirk",
};
