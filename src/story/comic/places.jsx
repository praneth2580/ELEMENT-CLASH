// The story's places as inked comic backgrounds (1600 × 900, sliced to fit
// any screen). Kept a little muted and pushed back with halftone so the
// characters standing in front of them read first. Light from the upper left.

import React from "react";
import { INK, InkDefs, ink, mix, shade, tint, useInkIds } from "./ink";

const W = 1600;
const H = 900;

/** A vertical sky gradient with a halftone fade toward the horizon. */
function Sky({ id, top, bottom, ids, dots = 0.12 }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <linearGradient id={`${id}-fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${id}-mask`}>
          <rect width={W} height={H} fill={`url(#${id}-fade)`} />
        </mask>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-sky)`} />
      <rect width={W} height={H} fill={`url(#${ids.dots})`} opacity={dots} mask={`url(#${id}-mask)`} />
    </g>
  );
}

function Stars({ count = 40, seed = 1, fill = "#fff8d8" }) {
  const stars = [];
  let s = seed * 9301;
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    const x = (s / 233280) * W;
    s = (s * 9301 + 49297) % 233280;
    const y = (s / 233280) * 420;
    stars.push(<circle key={i} cx={x} cy={y} r={i % 5 === 0 ? 3 : 1.6} fill={fill} />);
  }
  return <g>{stars}</g>;
}

/** A shape filled flat, shaded with dots on its right, inked. */
function Mass({ d, fill, ids, shadow, line = 4, dots = 0.18 }) {
  return (
    <g>
      <path d={d} fill={fill} />
      {shadow && <path d={shadow} fill={shade(fill, 0.25)} />}
      {shadow && <path d={shadow} fill={`url(#${ids.dots})`} opacity={dots} />}
      <path d={d} fill="none" {...ink(line)} />
    </g>
  );
}

function Cloud({ x, y, s = 1, fill = "#ffffff", line = 3.5 }) {
  const d = `M${x},${y} c${-10 * s},${-40 * s} ${50 * s},${-60 * s} ${80 * s},${-34 * s} c${16 * s},${-36 * s} ${90 * s},${-36 * s} ${104 * s},${4 * s} c${40 * s},${-10 * s} ${70 * s},${20 * s} ${56 * s},${50 * s} Z`;
  return <path d={d} fill={fill} {...ink(line)} />;
}

// ---- the places ----------------------------------------------------------------------

/** The Academy of the Four Winds: a courtyard of arches and element banners under the mountain and its light. */
function Academy({ ids, night = false }) {
  const sky = night ? ["#0c1430", "#2a3a6a"] : ["#7cc4ec", "#f8d8a8"];
  const stone = night ? "#4a5272" : "#c8b89a";
  const far = night ? "#20284a" : "#8aa6c8";
  return (
    <g>
      <Sky id={`${ids.id}-ac`} top={sky[0]} bottom={sky[1]} ids={ids} dots={night ? 0.1 : 0.08} />
      {night && <Stars seed={3} count={60} />}
      {/* the far mountain with the Sovereign's light on its peak */}
      <Mass d="M0,560 L260,380 L420,460 L700,190 L860,330 L1040,250 L1300,430 L1600,340 L1600,900 L0,900 Z" fill={far} ids={ids} shadow="M700,190 L860,330 L1040,250 L1300,430 L1600,340 L1600,900 L760,900 Z" line={3} dots={0.12} />
      <path d="M660,226 L700,190 L740,224 L716,232 L700,214 L684,234 Z" fill={night ? "#3a4670" : "#ffffff"} {...ink(2.5)} />
      {night ? (
        <circle cx="700" cy="180" r="9" fill="#3a3a4a" {...ink(2)} />
      ) : (
        <g>
          <circle cx="700" cy="180" r="60" fill="#fff6c8" opacity="0.5" />
          <circle cx="700" cy="180" r="16" fill="#fffbe6" {...ink(2.5)} />
          <path d="M700,120 L700,90 M740,140 L762,118 M660,140 L638,118 M760,180 L790,180 M640,180 L610,180" stroke="#fff6c8" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {/* academy towers behind the courtyard wall */}
      <Mass d="M120,520 L120,300 L100,300 L160,200 L220,300 L200,300 L200,520 Z" fill={stone} ids={ids} shadow="M160,200 L220,300 L200,300 L200,520 L170,520 L170,300 Z" />
      <Mass d="M1360,520 L1360,260 L1336,260 L1410,140 L1484,260 L1460,260 L1460,520 Z" fill={stone} ids={ids} shadow="M1410,140 L1484,260 L1460,260 L1460,520 L1420,520 L1420,260 Z" />
      {[[150, 360], [150, 440], [1400, 330], [1400, 420]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="22" height="36" rx="11" fill={night ? "#ffd27a" : INK} {...ink(2.5)} />
      ))}
      {/* the courtyard wall with arches */}
      <Mass d="M0,520 L1600,520 L1600,690 L0,690 Z" fill={tint(stone, 0.1)} ids={ids} line={4} />
      {[100, 360, 620, 880, 1140, 1400].map((x) => (
        <path key={x} d={`M${x},690 L${x},600 C${x},556 ${x + 120},556 ${x + 120},600 L${x + 120},690 Z`} fill={night ? "#141a34" : "#3a3248"} {...ink(4)} />
      ))}
      {/* banners in the four colours */}
      {[["#ff6a1a", 230], ["#1f86ff", 490], ["#53ce17", 1010], ["#3dd8f5", 1270]].map(([c, x]) => (
        <g key={x}>
          <path d={`M${x},500 L${x + 60},500 L${x + 60},610 L${x + 30},590 L${x},610 Z`} fill={night ? shade(c, 0.45) : c} {...ink(3.5)} />
          <path d={`M${x - 8},500 L${x + 68},500`} {...ink(5)} />
        </g>
      ))}
      {/* flagstones in perspective */}
      <path d="M0,690 L1600,690 L1600,900 L0,900 Z" fill={shade(stone, 0.12)} />
      <path d="M0,760 L1600,760 M0,840 L1600,840 M800,690 L800,900 M560,690 L380,900 M1040,690 L1220,900 M320,690 L-40,900 M1280,690 L1640,900" fill="none" {...ink(2.5)} opacity="0.6" />
      <rect x="0" y="690" width={W} height="210" fill={`url(#${ids.dots})`} opacity="0.12" />
      <path d="M0,690 L1600,690" {...ink(4)} />
    </g>
  );
}

/** A crossroads in the borderlands: a dusty road to the horizon, a signpost, a dead tree. */
function Road({ ids }) {
  return (
    <g>
      <Sky id={`${ids.id}-rd`} top="#e8b07a" bottom="#f8e4b8" ids={ids} />
      <Mass d="M0,500 C200,440 380,470 560,430 C760,390 980,440 1200,410 C1380,390 1500,420 1600,400 L1600,900 L0,900 Z" fill="#b8a070" ids={ids} line={3} />
      <Mass d="M0,600 C260,560 520,590 800,560 C1080,530 1360,580 1600,550 L1600,900 L0,900 Z" fill="#a08850" ids={ids} shadow="M1000,548 C1200,540 1400,575 1600,550 L1600,900 L1100,900 Z" />
      {/* the road */}
      <path d="M760,560 L840,560 L1260,900 L340,900 Z" fill="#d8c08a" {...ink(4)} />
      <path d="M800,600 L800,640 M800,700 L800,760 M800,820 L800,900" stroke="#b8a070" strokeWidth="8" />
      <path d="M560,700 L520,760 M1100,760 L1150,820" fill="none" {...ink(2.5)} opacity="0.5" />
      {/* a dead tree, a signpost */}
      <path d="M300,700 C306,600 290,520 260,460 M284,560 C250,530 220,530 196,500 M276,500 C300,470 330,460 350,430 M262,460 C250,420 256,390 240,360" fill="none" stroke="#3a2a1a" strokeWidth="18" strokeLinecap="round" />
      <path d="M300,700 C306,600 290,520 260,460 M284,560 C250,530 220,530 196,500 M276,500 C300,470 330,460 350,430 M262,460 C250,420 256,390 240,360" fill="none" stroke="#5a4028" strokeWidth="10" strokeLinecap="round" />
      <g>
        <rect x="1180" y="560" width="18" height="200" fill="#6a4a2a" {...ink(3.5)} />
        <path d="M1110,580 L1250,580 L1272,604 L1250,628 L1110,628 Z" fill="#c8a060" {...ink(3.5)} />
        <path d="M1290,650 L1150,650 L1128,674 L1150,698 L1290,698 Z" fill="#b89050" {...ink(3.5)} />
      </g>
      {/* a rope across the road */}
      <path d="M420,640 C620,700 980,700 1180,640" fill="none" stroke="#8a6a3a" strokeWidth="7" />
      <path d="M420,640 C620,700 980,700 1180,640" fill="none" {...ink(2)} />
      <rect x="0" y="560" width={W} height="340" fill={`url(#${ids.dots})`} opacity="0.08" />
    </g>
  );
}

/** The Ember Court: a caldera ringed with black glass, lava below, the court's spired hall. */
function Caldera({ ids }) {
  return (
    <g>
      <Sky id={`${ids.id}-ca`} top="#3a0e0a" bottom="#e8582a" ids={ids} dots={0.18} />
      {/* smoke columns */}
      <path d="M300,500 C260,380 340,300 300,160 C380,240 360,360 400,480 Z M1260,520 C1220,400 1300,320 1270,200 C1340,280 1330,380 1360,500 Z" fill="#5a2a22" opacity="0.6" />
      {/* black glass cliffs ringing the caldera */}
      <Mass d="M0,420 L120,300 L200,380 L330,260 L440,400 L560,330 L640,420 L0,640 Z" fill="#1e1420" ids={ids} shadow="M330,260 L440,400 L560,330 L640,420 L300,520 Z" line={4} dots={0.25} />
      <Mass d="M960,420 L1060,310 L1180,390 L1300,250 L1420,370 L1520,290 L1600,340 L1600,640 Z" fill="#1e1420" ids={ids} shadow="M1300,250 L1420,370 L1520,290 L1600,340 L1600,640 L1250,520 Z" line={4} dots={0.25} />
      <path d="M150,330 L180,370 M340,290 L360,340 M1300,280 L1320,330 M1080,330 L1100,370" stroke="#ff9a5a" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      {/* the court hall: a crown of spires */}
      <Mass d="M620,560 L620,330 L660,260 L700,330 L700,280 L760,160 L800,90 L840,160 L900,280 L900,330 L940,260 L980,330 L980,560 Z" fill="#3a1a18" ids={ids} shadow="M800,90 L840,160 L900,280 L900,330 L940,260 L980,330 L980,560 L800,560 Z" />
      <path d="M770,560 L770,440 C770,400 830,400 830,440 L830,560 Z" fill="#ffb347" {...ink(4)} />
      {[680, 900].map((x) => (
        <rect key={x} x={x} y="380" width="22" height="44" rx="11" fill="#ffb347" {...ink(2.5)} />
      ))}
      {/* the lava lake and glowing rim */}
      <path d="M0,640 C300,580 600,600 800,580 C1000,600 1300,580 1600,640 L1600,900 L0,900 Z" fill="#ff6a1a" />
      <path d="M0,700 C300,660 600,690 800,670 C1000,690 1300,660 1600,700 L1600,900 L0,900 Z" fill="#ffb347" />
      <path d="M200,760 C260,740 320,760 380,740 M900,790 C980,770 1060,792 1140,770 M560,840 C620,820 700,842 760,822" fill="none" stroke="#fff4c8" strokeWidth="6" strokeLinecap="round" />
      <path d="M0,640 C300,580 600,600 800,580 C1000,600 1300,580 1600,640" fill="none" {...ink(4)} />
      {/* embers in the air */}
      {[[220, 300], [480, 220], [1120, 260], [1400, 200], [980, 140], [600, 460], [1240, 460]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 5 : 3.5} fill="#ffd27a" />
      ))}
      {/* black glass shelf in the foreground */}
      <Mass d="M0,820 L260,780 L520,810 L760,790 L1000,812 L1260,780 L1600,810 L1600,900 L0,900 Z" fill="#241a26" ids={ids} line={4} />
    </g>
  );
}

/** The Drowned Coast: a still grey sea that won't turn, a cliff shrine with lanterns, a wet beach. */
function Coast({ ids }) {
  return (
    <g>
      <Sky id={`${ids.id}-co`} top="#5a7488" bottom="#c8d8d8" ids={ids} />
      <Cloud x={160} y={200} s={2.2} fill="#e4ecec" />
      <Cloud x={1040} y={150} s={2.6} fill="#e4ecec" />
      <Cloud x={620} y={260} s={1.6} fill="#d8e2e4" />
      {/* the flat, dead-still sea */}
      <path d="M0,500 L1600,500 L1600,760 L0,760 Z" fill="#4a7484" />
      <path d="M100,560 L300,560 M520,600 L780,600 M1000,560 L1180,560 M260,660 L520,660 M1180,680 L1460,680" stroke="#8ab0bc" strokeWidth="4" strokeLinecap="round" />
      <rect x="0" y="500" width={W} height="260" fill={`url(#${ids.dots})`} opacity="0.12" />
      <path d="M0,500 L1600,500" {...ink(3.5)} />
      {/* a cliff with the shrine */}
      <Mass d="M1100,760 L1160,520 L1260,470 L1360,330 L1600,300 L1600,760 Z" fill="#6a6a62" ids={ids} shadow="M1360,330 L1600,300 L1600,760 L1400,760 Z" />
      <Mass d="M1300,330 L1300,230 L1280,230 L1360,150 L1440,230 L1420,230 L1420,330 Z" fill="#e8dcc0" ids={ids} shadow="M1360,150 L1440,230 L1420,230 L1420,330 L1376,330 L1376,230 Z" />
      <path d="M1340,330 L1340,276 C1340,256 1380,256 1380,276 L1380,330 Z" fill="#7fdcff" {...ink(3.5)} />
      {[1250, 1470].map((x) => (
        <g key={x}>
          <path d={`M${x},340 L${x},300`} {...ink(3)} />
          <rect x={x - 10} y="280" width="20" height="26" rx="6" fill="#ffd27a" {...ink(2.5)} />
          <circle cx={x} cy="293" r="26" fill="#ffd27a" opacity="0.3" />
        </g>
      ))}
      {/* rocks and the beach */}
      <Mass d="M80,740 C120,660 220,650 260,740 Z M420,760 C450,700 520,700 540,760 Z" fill="#5a5a58" ids={ids} line={3.5} />
      <path d="M0,760 C300,730 700,750 1000,730 C1300,712 1460,740 1600,730 L1600,900 L0,900 Z" fill="#d8c8a0" />
      <path d="M0,770 C300,742 700,762 1000,742 C1300,724 1460,752 1600,742" fill="none" stroke="#ffffff" strokeWidth="6" opacity="0.6" />
      <path d="M0,760 C300,730 700,750 1000,730 C1300,712 1460,740 1600,730" fill="none" {...ink(4)} />
      <path d="M200,840 L240,830 M700,860 L760,850 M1200,830 L1250,822" fill="none" {...ink(2.5)} opacity="0.5" />
    </g>
  );
}

/** The bay where the drowned bell rises — dark water, a great bell threaded with black, gulls fleeing. */
function Bay({ ids }) {
  return (
    <g>
      <Sky id={`${ids.id}-ba`} top="#2a3a4a" bottom="#8aa0a8" ids={ids} dots={0.16} />
      <Cloud x={100} y={160} s={2.4} fill="#6a7c84" />
      <Cloud x={1100} y={120} s={2.8} fill="#6a7c84" />
      <path d="M0,560 L1600,560 L1600,900 L0,900 Z" fill="#244a58" />
      {/* the bell, rising out of the water */}
      <Mass d="M640,560 L660,360 C670,250 730,200 800,200 C870,200 930,250 940,360 L960,560 Z" fill="#5a6a5a" ids={ids} shadow="M800,200 C870,200 930,250 940,360 L960,560 L840,560 C860,420 850,280 800,200 Z" />
      <path d="M672,330 L928,330 M664,420 L936,420" {...ink(3.5)} />
      <path d="M780,200 L780,170 C780,150 820,150 820,170 L820,200" fill="none" {...ink(6)} />
      {/* black threads wrapped round it */}
      <path d="M660,380 C720,340 760,460 820,400 C880,340 900,460 950,430 M680,480 C740,520 800,440 860,500 C900,540 930,480 960,500" fill="none" stroke="#2a1040" strokeWidth="9" strokeLinecap="round" />
      <path d="M660,380 C720,340 760,460 820,400 C880,340 900,460 950,430 M680,480 C740,520 800,440 860,500 C900,540 930,480 960,500" fill="none" stroke="#9a6ad8" strokeWidth="2.5" strokeLinecap="round" />
      {/* the water pouring off it, rings spreading */}
      <path d="M600,580 C700,560 900,560 1000,580 M480,620 C640,590 960,590 1120,620 M320,680 C560,640 1040,640 1280,680" fill="none" stroke="#9ac8d4" strokeWidth="5" strokeLinecap="round" />
      <path d="M660,420 L650,560 M940,420 L950,560" stroke="#9ac8d4" strokeWidth="5" opacity="0.7" />
      <rect x="0" y="560" width={W} height="340" fill={`url(#${ids.dots})`} opacity="0.14" />
      <path d="M0,560 L1600,560" {...ink(3.5)} />
      {/* gulls */}
      {[[300, 260], [380, 300], [1300, 320], [1220, 280]].map(([x, y], i) => (
        <path key={i} d={`M${x - 24},${y} Q${x - 12},${y - 14} ${x},${y} Q${x + 12},${y - 14} ${x + 24},${y}`} fill="none" {...ink(4)} />
      ))}
    </g>
  );
}

/** The High Pass: cliffs either side, snow, and boulders falling upward. */
function Pass({ ids }) {
  return (
    <g>
      <Sky id={`${ids.id}-pa`} top="#8ab0d0" bottom="#e8eef0" ids={ids} />
      <Mass d="M520,560 L680,300 L780,380 L860,240 L1000,420 L1100,560 Z" fill="#a8b8c8" ids={ids} shadow="M860,240 L1000,420 L1100,560 L900,560 Z" line={3} dots={0.12} />
      <path d="M680,300 L710,330 L690,340 M860,240 L890,280 L870,290" fill="#ffffff" {...ink(2.5)} />
      {/* the cliffs */}
      <Mass d="M0,0 L460,0 L520,200 L480,420 L560,640 L520,900 L0,900 Z" fill="#6a6258" ids={ids} shadow="M380,0 L460,0 L520,200 L480,420 L560,640 L520,900 L420,900 Z" />
      <Mass d="M1600,0 L1160,0 L1100,240 L1150,460 L1060,680 L1100,900 L1600,900 Z" fill="#5a544c" ids={ids} shadow="M1300,0 L1600,0 L1600,900 L1240,900 Z" />
      <path d="M100,160 L240,200 M60,460 L220,430 M280,700 L420,740 M1300,180 L1440,220 M1260,520 L1420,500" fill="none" {...ink(3)} opacity="0.6" />
      {/* boulders lifting off the ground, with motion lines below them */}
      {[[640, 420, 46], [960, 300, 34], [800, 520, 26], [1040, 480, 52]].map(([x, y, r], i) => (
        <g key={i}>
          <path d={`M${x - r * 0.6},${y + r + 20} L${x - r * 0.6},${y + r + 90} M${x},${y + r + 30} L${x},${y + r + 120} M${x + r * 0.6},${y + r + 20} L${x + r * 0.6},${y + r + 80}`} fill="none" {...ink(3)} opacity="0.6" />
          <path d={`M${x - r},${y} C${x - r},${y - r * 0.8} ${x - r * 0.2},${y - r} ${x + r * 0.3},${y - r * 0.9} C${x + r},${y - r * 0.7} ${x + r},${y + r * 0.4} ${x + r * 0.6},${y + r * 0.8} C${x},${y + r * 1.1} ${x - r},${y + r * 0.7} ${x - r},${y} Z`} fill="#7a7266" {...ink(4)} />
        </g>
      ))}
      {/* the snowy path between the cliffs */}
      <path d="M520,900 L620,620 L1000,620 L1100,900 Z" fill="#eef2f4" {...ink(4)} />
      <path d="M640,700 L700,690 M900,760 L980,750 M760,840 L840,830" fill="none" {...ink(2.5)} opacity="0.4" />
    </g>
  );
}

/** The Hollow under the roots: a cold cave, roots hanging from the dark, a violet void-light. */
function Hollow({ ids }) {
  return (
    <g>
      <rect width={W} height={H} fill="#141228" />
      <defs>
        <radialGradient id={`${ids.id}-glow`} cx="0.5" cy="0.62" r="0.5">
          <stop offset="0" stopColor="#7c3aed" stopOpacity="0.8" />
          <stop offset="1" stopColor="#141228" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${ids.id}-glow)`} />
      {/* cave walls */}
      <Mass d="M0,0 L1600,0 L1600,180 C1400,260 1200,160 1000,220 C800,280 600,160 400,230 C240,280 120,200 0,240 Z" fill="#2a2238" ids={ids} line={4} />
      <Mass d="M0,240 C120,300 180,500 120,700 L0,900 Z M1600,180 C1480,300 1460,520 1520,720 L1600,900 Z" fill="#221c30" ids={ids} line={4} />
      {/* roots hanging down, some threaded with black */}
      {[[260, 220, 420], [520, 230, 520], [760, 250, 380], [1040, 210, 470], [1300, 200, 560]].map(([x, y0, y1], i) => (
        <g key={i}>
          <path d={`M${x},${y0} C${x - 30},${(y0 + y1) / 2} ${x + 30},${(y0 + y1) / 2} ${x - 10},${y1}`} fill="none" stroke="#5a4232" strokeWidth="16" strokeLinecap="round" />
          <path d={`M${x},${y0} C${x - 30},${(y0 + y1) / 2} ${x + 30},${(y0 + y1) / 2} ${x - 10},${y1}`} fill="none" {...ink(3)} />
          {i % 2 === 0 && <path d={`M${x - 6},${y0 + 40} C${x - 24},${(y0 + y1) / 2} ${x + 20},${(y0 + y1) / 2} ${x - 12},${y1 - 10}`} fill="none" stroke="#9a6ad8" strokeWidth="3" />}
        </g>
      ))}
      {/* a pool of void light on the floor */}
      <path d="M0,760 C400,720 1200,720 1600,760 L1600,900 L0,900 Z" fill="#1a1630" {...ink(4)} />
      <ellipse cx="800" cy="790" rx="320" ry="40" fill="#7c3aed" opacity="0.45" />
      <ellipse cx="800" cy="790" rx="180" ry="20" fill="#c084fc" opacity="0.5" />
      {[[700, 640], [880, 600], [800, 520], [640, 560], [960, 680]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 4 : 6} fill="#c084fc" opacity="0.8" />
      ))}
      <rect width={W} height={H} fill={`url(#${ids.dots})`} opacity="0.12" />
    </g>
  );
}

/** Above the clouds at the top of the pass: a stormy sky, and the thief's airship on its rope. */
function Skyship({ ids }) {
  return (
    <g>
      <Sky id={`${ids.id}-sk`} top="#3a5a8a" bottom="#c8daec" ids={ids} />
      {/* the storm curling above */}
      <path d="M0,120 C300,40 600,180 900,100 C1200,20 1400,140 1600,80 L1600,0 L0,0 Z" fill="#2a3a5a" {...ink(3.5)} />
      <path d="M1180,40 L1150,140 L1190,140 L1160,240" fill="none" stroke="#fff6a8" strokeWidth="8" strokeLinejoin="round" />
      <path d="M1180,40 L1150,140 L1190,140 L1160,240" fill="none" {...ink(2.5)} />
      {/* the airship */}
      <g>
        <path d="M760,120 C760,60 1220,60 1220,120 C1220,200 760,200 760,120 Z" fill="#c8483a" {...ink(4.5)} />
        <path d="M990,62 C1120,64 1220,84 1220,120 C1220,170 1120,196 990,198 C1080,170 1100,96 990,62 Z" fill={shade("#c8483a", 0.3)} />
        <path d="M820,100 C900,92 1080,92 1160,100 M820,144 C900,152 1080,152 1160,144" fill="none" {...ink(3)} opacity="0.7" />
        <path d="M800,120 C760,120 760,120 760,120" {...ink(4.5)} />
        <path d="M880,190 L860,250 M1100,190 L1120,250 M990,196 L990,250" {...ink(3)} />
        <path d="M840,250 L1140,250 L1110,300 L870,300 Z" fill="#8a5a3a" {...ink(4)} />
        <path d="M1220,110 L1270,90 L1270,150 L1220,130 Z" fill="#c8483a" {...ink(3.5)} />
        {/* the rope hanging down to the ledge */}
        <path d="M900,300 C880,420 920,520 880,640" fill="none" stroke="#c8a060" strokeWidth="6" />
        <path d="M900,300 C880,420 920,520 880,640" fill="none" {...ink(2)} />
      </g>
      <Cloud x={60} y={420} s={2.8} />
      <Cloud x={1180} y={460} s={2.4} />
      {/* the sea of clouds below and the ledge */}
      <path d="M0,640 C120,600 220,640 320,610 C440,580 520,640 640,610 C760,580 860,640 980,606 C1100,576 1220,640 1340,606 C1460,580 1540,620 1600,600 L1600,900 L0,900 Z" fill="#ffffff" {...ink(4)} />
      <Mass d="M300,900 L380,700 L620,680 L900,700 L1140,690 L1300,900 Z" fill="#7a7266" ids={ids} shadow="M900,700 L1140,690 L1300,900 L980,900 Z" />
      <path d="M380,700 L620,680 L900,700 L1140,690" fill="none" stroke="#eef2f4" strokeWidth="10" strokeLinecap="round" />
      <path d="M380,700 L620,680 L900,700 L1140,690" fill="none" {...ink(3)} />
    </g>
  );
}

/** The summit: wind from four ways at once, the Sovereign's dais, a crown on it. `mood`: void | gold | storm. */
function Summit({ ids, mood = "void" }) {
  const skies = { void: ["#1a1030", "#5a3a8a"], gold: ["#f2b632", "#fff4c8"], storm: ["#20283a", "#7a8aa0"] };
  const [top, bottom] = skies[mood] ?? skies.void;
  return (
    <g>
      <Sky id={`${ids.id}-su`} top={top} bottom={bottom} ids={ids} dots={0.16} />
      {mood !== "gold" && <Stars seed={7} count={30} />}
      {/* the four winds, curling in from each side in their colours */}
      {[["#ff6a1a", "M0,200 C300,160 500,300 700,240"], ["#1f86ff", "M1600,180 C1300,150 1100,290 900,230"], ["#53ce17", "M0,420 C260,400 460,500 680,440"], ["#3dd8f5", "M1600,400 C1340,380 1140,480 920,430"]].map(([c, d], i) => (
        <g key={i}>
          <path d={d} fill="none" stroke={c} strokeWidth="18" strokeLinecap="round" opacity="0.85" />
          <path d={d} fill="none" {...ink(3)} />
        </g>
      ))}
      {mood === "void" && <path d="M800,60 L760,180 L820,240 L740,360 M800,60 L860,160 L830,260 L900,340 M780,200 L700,220" fill="none" stroke="#c084fc" strokeWidth="5" strokeLinecap="round" />}
      {mood === "storm" && <path d="M420,40 L380,160 L430,160 L390,290" fill="none" stroke="#fff6a8" strokeWidth="9" strokeLinejoin="round" />}
      {mood === "gold" && <circle cx="800" cy="260" r="200" fill="#ffffff" opacity="0.4" />}
      {/* the mountaintop and the dais */}
      <Mass d="M0,720 L320,560 L560,620 L800,540 L1040,620 L1280,560 L1600,720 L1600,900 L0,900 Z" fill={mood === "gold" ? "#a8987a" : "#4a4658"} ids={ids} shadow="M800,540 L1040,620 L1280,560 L1600,720 L1600,900 L820,900 Z" />
      <path d="M320,560 L360,590 L340,600 M1280,560 L1240,590 L1260,600" fill="#eef2f4" {...ink(2.5)} />
      <Mass d="M600,700 L1000,700 L1060,780 L540,780 Z" fill={mood === "gold" ? "#e8dcc0" : "#6a6478"} ids={ids} shadow="M800,700 L1000,700 L1060,780 L800,780 Z" />
      <Mass d="M560,780 L1040,780 L1080,860 L520,860 Z" fill={mood === "gold" ? "#d8ccb0" : "#5a5468"} ids={ids} shadow="M800,780 L1040,780 L1080,860 L800,860 Z" />
      {/* the crown on the dais */}
      <path d="M740,700 L748,650 L770,676 L786,636 L800,664 L814,636 L830,676 L852,650 L860,700 Z" fill="#f2b632" {...ink(3.5)} />
      <circle cx="800" cy="680" r={mood === "gold" ? 60 : 40} fill={mood === "void" ? "#c084fc" : "#ffd27a"} opacity="0.3" />
    </g>
  );
}

export const PLACES = {
  academy: (p) => <Academy {...p} />,
  "academy-night": (p) => <Academy {...p} night />,
  road: (p) => <Road {...p} />,
  caldera: (p) => <Caldera {...p} />,
  coast: (p) => <Coast {...p} />,
  bay: (p) => <Bay {...p} />,
  pass: (p) => <Pass {...p} />,
  hollow: (p) => <Hollow {...p} />,
  skyship: (p) => <Skyship {...p} />,
  summit: (p) => <Summit {...p} mood="void" />,
  "summit-gold": (p) => <Summit {...p} mood="gold" />,
  "summit-storm": (p) => <Summit {...p} mood="storm" />,
};

export const hasPlace = (id) => Boolean(PLACES[id]);

/** A place, drawn to fill its box (cropped to the box's shape). */
export function PlaceArt({ place, className = "" }) {
  const ids = useInkIds();
  const Draw = PLACES[place] ?? PLACES.academy;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <InkDefs ids={ids} />
      <Draw ids={ids} />
    </svg>
  );
}

export { mix };
