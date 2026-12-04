import React from "react";

// The battlefield behind a duel, drawn in the game's arcade style: flat bright
// colours, banded skies, chunky shapes with a dark navy outline, and a little
// ambient motion (lava bubbles, drifting clouds, twinkling stars) that stops
// under prefers-reduced-motion. One scene per battlefield in arenas.js.
//
// Drawn in a 1200×1200 box anchored to the bottom centre and cropped to the
// screen ("xMidYMax slice"): a phone sees the middle strip (x ≈ 320–880, all of
// y), a wide screen sees the full width from y ≈ 430 down. So the horizon sits
// near y 840, landmarks near the centre, and the sky reaches the top.

const O = "#0b1b45"; // the outline
const line = (w = 6) => ({ stroke: O, strokeWidth: w, strokeLinejoin: "round", strokeLinecap: "round" });

/** Flat horizontal sky bands, top to bottom, ending at y. */
const Sky = ({ bands, to = 900 }) => {
  const h = to / bands.length;
  return bands.map((c, i) => <rect key={i} x="-20" y={i * h - (i ? 0 : 20)} width="1240" height={h + 21} fill={c} />);
};

/** A wavy surface from y down to the bottom of the box. */
function wave(y, amp = 14, len = 160, phase = 0) {
  let d = `M-60 ${y}`;
  for (let x = -60, k = phase % 2 ? 1 : -1; x < 1260; x += len, k = -k) d += ` q${len / 2} ${amp * k} ${len} 0`;
  return `${d} V1260 H-60 Z`;
}

/** Just the wavy line (no fill to the bottom). */
function waveLine(x0, x1, y, amp = 10, len = 90) {
  let d = `M${x0} ${y}`;
  for (let x = x0, k = -1; x < x1; x += len, k = -k) d += ` q${len / 2} ${amp * k} ${len} 0`;
  return d;
}

const Stars = ({ points, fill = "#fff" }) =>
  points.map(([x, y, s = 1], i) => (
    <path
      key={i}
      className="ab-twinkle"
      style={{ animationDelay: `${(i * 0.37) % 2.4}s` }}
      d={`M${x} ${y - 9 * s} L${x + 2.5 * s} ${y - 2.5 * s} L${x + 9 * s} ${y} L${x + 2.5 * s} ${y + 2.5 * s} L${x} ${y + 9 * s} L${x - 2.5 * s} ${y + 2.5 * s} L${x - 9 * s} ${y} L${x - 2.5 * s} ${y - 2.5 * s} Z`}
      fill={fill}
    />
  ));

const Cloud = ({ x, y, s = 1, fill = "#fff", shade = "#cfe6ff", className = "" }) => (
  <g className={className} transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-110 30 a40 40 0 0 1 30 -62 a55 55 0 0 1 100 -12 a45 45 0 0 1 75 30 a32 32 0 0 1 15 44 Z" fill={fill} {...line(6 / s)} />
    <path d="M-100 22 h200" stroke={shade} strokeWidth={10 / s} strokeLinecap="round" />
  </g>
);

const Rock = ({ d, fill, hi }) => (
  <g>
    <path d={d} fill={fill} {...line()} />
    {hi && <path d={hi} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="7" strokeLinecap="round" />}
  </g>
);

// ---- the scenes ---------------------------------------------------------------

/** Molten Caldera: a volcano spilling lava into a molten lake, embers rising. */
const Caldera = () => (
  <>
    <Sky bands={["#4a1208", "#6e1a0b", "#9c2a0e", "#cf4512", "#ff6a1a"]} to={880} />
    <g className="ab-smoke">
      <circle cx="600" cy="470" r="42" fill="#6b3a4a" {...line()} />
      <circle cx="652" cy="420" r="54" fill="#7d4757" {...line()} />
      <circle cx="585" cy="372" r="36" fill="#6b3a4a" {...line()} />
    </g>
    <path d="M-60 880 L110 690 L270 880 Z" fill="#3a1828" {...line()} />
    <path d="M930 880 L1090 670 L1260 880 Z" fill="#3a1828" {...line()} />
    <path d="M230 900 L470 560 L520 582 L560 546 L640 546 L680 582 L730 560 L970 900 Z" fill="#552338" {...line()} />
    <path d="M470 560 L520 582 L540 640 L420 640 Z" fill="#6c2f48" />
    <path d="M520 582 Q600 612 680 582 L640 546 L560 546 Z" fill="#ff8a1a" {...line(5)} />
    <path d="M578 600 C560 690 612 760 572 900 L632 900 C656 770 600 690 622 600 Z" fill="#ff8a1a" {...line(5)} />
    <path d="M600 620 C590 700 626 770 604 900" fill="none" stroke="#fac602" strokeWidth="8" strokeLinecap="round" />
    <path d="M668 590 C700 660 690 740 760 900 L800 900 C730 730 740 660 690 584 Z" fill="#ff7a1a" {...line(5)} />
    <rect x="-20" y="870" width="1240" height="400" fill="#2e1424" />
    <path d={wave(952, 16, 150)} fill="#ff6a1a" {...line()} />
    <path d={waveLine(-40, 1240, 990, 9, 110)} fill="none" stroke="#fac602" strokeWidth="9" strokeLinecap="round" className="ab-drift" />
    <path d={waveLine(-40, 1240, 1060, 9, 130)} fill="none" stroke="#ffb347" strokeWidth="7" strokeLinecap="round" className="ab-drift ab-slow" />
    {[
      [300, 1010, 14, 0],
      [520, 1080, 18, 0.8],
      [760, 1020, 12, 1.6],
      [905, 1100, 16, 0.4],
      [410, 1140, 11, 1.2],
    ].map(([x, y, r, d], i) => (
      <circle key={i} className="ab-bubble" style={{ animationDelay: `${d}s` }} cx={x} cy={y} r={r} fill="#fac602" {...line(4)} />
    ))}
    <Rock d="M140 960 L210 900 L300 915 L330 975 L250 1000 Z" fill="#4a2236" hi="M212 915 L285 926" />
    <Rock d="M860 975 L930 905 L1020 920 L1050 990 Z" fill="#4a2236" hi="M935 922 L1005 932" />
    <Rock d="M560 1170 L620 1120 L700 1135 L720 1200 L560 1200 Z" fill="#4a2236" />
    {[340, 450, 600, 720, 830, 520, 680].map((x, i) => (
      <circle key={i} className="ab-ember" style={{ animationDelay: `${(i * 0.7) % 4}s` }} cx={x} cy={900 + (i % 3) * 40} r={i % 2 ? 5 : 7} fill="#fac602" />
    ))}
  </>
);

/** Tidepool Grotto: a sea cave open to the sky, stalactites, rock pools, starfish. */
const Grotto = () => (
  <>
    <Sky bands={["#0b3550", "#0e4a6b", "#11587d", "#14668f"]} to={1200} />
    <path d="M330 900 C330 520 430 380 600 380 C770 380 870 520 870 900 Z" fill="#8fe3ff" {...line()} />
    <path d="M330 900 C330 700 360 620 420 560 L780 560 C840 620 870 700 870 900 Z" fill="#5fd3f5" />
    <Cloud x={560} y={520} s={0.55} className="ab-drift ab-slow" />
    <path d="M330 900 C330 520 430 380 600 380 C770 380 870 520 870 900" fill="none" {...line(10)} />
    {[
      [400, 470, 70],
      [470, 420, 110],
      [560, 390, 60],
      [650, 395, 95],
      [740, 430, 70],
      [800, 490, 50],
    ].map(([x, y, h], i) => (
      <path key={i} d={`M${x - 28} ${y - 20} L${x + 28} ${y - 20} L${x + 4} ${y + h} Z`} fill="#0b3550" {...line(5)} />
    ))}
    <path d="M-60 -20 H1260 V420 C1000 430 900 300 600 300 C300 300 200 430 -60 420 Z" fill="#0b3550" {...line()} />
    {[160, 250, 950, 1040].map((x, i) => (
      <path key={i} d={`M${x - 30} 410 L${x + 30} 410 L${x} ${520 + (i % 2) * 70} Z`} fill="#0b3550" {...line(5)} />
    ))}
    <path d={wave(870, 12, 140)} fill="#17bfe0" {...line()} />
    <path d={waveLine(-40, 1240, 905, 8, 100)} fill="none" stroke="#a0f0fd" strokeWidth="8" strokeLinecap="round" className="ab-drift" />
    <path d={wave(1000, 10, 170, 1)} fill="#0e98b9" {...line()} />
    <Rock d="M60 1000 C80 930 220 900 300 950 C340 980 330 1040 280 1060 L60 1060 Z" fill="#3f6f8f" hi="M110 950 C160 925 220 925 260 945" />
    <Rock d="M880 1010 C900 940 1040 915 1120 960 C1160 990 1150 1050 1100 1070 L880 1070 Z" fill="#3f6f8f" hi="M930 958 C980 935 1040 935 1080 955" />
    <ellipse cx="190" cy="985" rx="70" ry="18" fill="#3dd8f5" {...line(4)} />
    <ellipse cx="1010" cy="995" rx="70" ry="18" fill="#3dd8f5" {...line(4)} />
    <path transform="translate(470 1110) rotate(-12)" d="M0 -32 L9 -10 L32 -8 L14 7 L20 30 L0 17 L-20 30 L-14 7 L-32 -8 L-9 -10 Z" fill="#ff7f3a" {...line(4)} />
    <path transform="translate(760 1150) rotate(18) scale(0.8)" d="M0 -32 L9 -10 L32 -8 L14 7 L20 30 L0 17 L-20 30 L-14 7 L-32 -8 L-9 -10 Z" fill="#fac602" {...line(4)} />
    <path d="M590 1160 a28 28 0 0 1 56 0 Z" fill="#ffc4a1" {...line(4)} />
    {[380, 820, 600].map((x, i) => (
      <circle key={i} className="ab-drip" style={{ animationDelay: `${i * 1.1}s` }} cx={x} cy={470} r="7" fill="#a0f0fd" {...line(3)} />
    ))}
  </>
);

/** Stonehold Pass: snowy peaks, a stone gate between cliffs, a dusty path. */
const Stonehold = () => (
  <>
    <Sky bands={["#4396ff", "#62a8ff", "#8fc4ff", "#b9dcff"]} to={860} />
    <Cloud x={300} y={560} s={0.8} className="ab-drift" />
    <Cloud x={900} y={500} s={0.6} className="ab-drift ab-slow" />
    <path d="M100 860 L330 560 L470 700 L600 520 L760 720 L880 600 L1100 860 Z" fill="#8c7f9e" {...line()} />
    <path d="M330 560 L380 625 L350 615 L320 640 L290 612 Z M600 520 L652 585 L620 575 L590 600 L555 578 Z M880 600 L925 660 L896 650 L870 672 L842 650 Z" fill="#fff" {...line(4)} />
    <path d="M-60 860 L80 700 L220 860 Z M980 860 L1120 690 L1260 860 Z" fill="#6f6488" {...line()} />
    <rect x="-20" y="850" width="1240" height="420" fill="#9fbf5a" />
    <path d="M520 1220 C540 1040 570 940 590 860 L610 860 C630 940 660 1040 680 1220 Z" fill="#e0c48f" {...line(5)} />
    <Rock d="M-60 1220 L-60 640 L120 600 L250 690 L300 860 L340 1220 Z" fill="#a8927a" hi="M40 640 L120 622" />
    <Rock d="M1260 1220 L1260 630 L1080 600 L950 700 L900 860 L860 1220 Z" fill="#a8927a" hi="M1160 640 L1080 622" />
    <path d="M140 800 L250 790 M120 900 L270 880 M1060 790 L950 800 M1080 900 L930 880" stroke={O} strokeWidth="5" strokeLinecap="round" />
    <Rock d="M420 860 L420 700 Q600 610 780 700 L780 860 L720 860 L720 730 Q600 670 480 730 L480 860 Z" fill="#b9a68c" hi="M450 705 Q600 635 750 705" />
    <path d="M590 640 L610 640 L612 668 L588 668 Z" fill="#fac602" {...line(4)} />
    {[
      [380, 1000],
      [830, 1040],
      [450, 1140],
      [760, 1150],
    ].map(([x, y], i) => (
      <path key={i} d={`M${x - 26} ${y} q8 -30 14 -4 q8 -34 14 0 q8 -28 14 4`} fill="#53ce17" {...line(4)} />
    ))}
  </>
);

/** Galespire Heights: floating rock spires above the clouds, wind streaks. */
const Galespire = () => (
  <>
    <Sky bands={["#17bfe0", "#3dd8f5", "#6ae5fa", "#a0f0fd", "#cdf8ff"]} to={1200} />
    <Cloud x={220} y={760} s={1.1} className="ab-drift ab-slow" />
    <Cloud x={980} y={700} s={0.9} className="ab-drift" />
    <g className="ab-float">
      <path d="M470 640 L730 640 L700 700 L640 840 L600 900 L560 830 L500 700 Z" fill="#a9b4d0" {...line()} />
      <path d="M460 646 Q600 600 740 646 L730 668 Q600 630 470 668 Z" fill="#53ce17" {...line(5)} />
      <path d="M560 640 L560 520 L640 520 L640 640" fill="#e6ebf7" {...line()} />
      <path d="M545 525 L600 460 L655 525 Z" fill="#1f86ff" {...line()} />
      <rect x="586" y="560" width="28" height="40" rx="6" fill="#fac602" {...line(4)} />
    </g>
    <g className="ab-float ab-slow">
      <path d="M150 560 L290 560 L270 600 L220 680 L180 600 Z" fill="#a9b4d0" {...line()} />
      <path d="M142 565 Q220 535 298 565 L290 582 Q220 556 150 582 Z" fill="#53ce17" {...line(5)} />
    </g>
    <g className="ab-float" style={{ animationDelay: "-2s" }}>
      <path d="M900 520 L1060 520 L1040 560 L985 650 L940 560 Z" fill="#a9b4d0" {...line()} />
      <path d="M892 525 Q980 495 1068 525 L1060 542 Q980 516 900 542 Z" fill="#53ce17" {...line(5)} />
    </g>
    <path d={wave(1000, 30, 220)} fill="#fff" {...line()} />
    <path d={waveLine(-40, 1240, 1050, 14, 180)} fill="none" stroke="#cfe6ff" strokeWidth="12" strokeLinecap="round" />
    {[
      [100, 470, 260],
      [760, 420, 300],
      [300, 900, 220],
      [820, 900, 260],
      [420, 360, 200],
    ].map(([x, y, w], i) => (
      <path key={i} className="ab-wind" style={{ animationDelay: `${i * 0.6}s` }} d={`M${x} ${y} h${w} q30 0 30 -24 q0 -20 -20 -20`} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
    ))}
  </>
);

/** Still Grove: a calm forest clearing, round trees, mushrooms, falling leaves. */
const Grove = () => (
  <>
    <Sky bands={["#bfe8ff", "#d4f0c8", "#e8f7c0", "#f4fbd0"]} to={860} />
    <circle cx="600" cy="560" r="70" fill="#fff3b8" {...line()} />
    {[
      [120, 820, 150],
      [330, 780, 130],
      [870, 790, 140],
      [1090, 820, 160],
    ].map(([x, y, r], i) => (
      <g key={i}>
        <rect x={x - 18} y={y} width="36" height="120" fill="#7a4a2a" {...line(5)} />
        <circle cx={x} cy={y - r * 0.45} r={r * 0.75} fill={i % 2 ? "#3fa80d" : "#53ce17"} {...line()} />
        <circle cx={x - r * 0.25} cy={y - r * 0.65} r={r * 0.22} fill="#fff" opacity="0.18" />
      </g>
    ))}
    <path d={wave(870, 18, 260)} fill="#6fd935" {...line()} />
    <path d={wave(1010, 14, 220, 1)} fill="#53ce17" {...line()} />
    <path d="M560 1220 C570 1080 585 960 600 880 C615 960 630 1080 640 1220 Z" fill="#c9e88c" {...line(4)} />
    {[
      [400, 980, "#ef3b4a"],
      [800, 1000, "#ff7f3a"],
      [300, 1120, "#a76bff"],
    ].map(([x, y, c], i) => (
      <g key={i}>
        <rect x={x - 9} y={y - 10} width="18" height="36" rx="6" fill="#fff3e0" {...line(4)} />
        <path d={`M${x - 36} ${y - 6} a36 30 0 0 1 72 0 Z`} fill={c} {...line(4)} />
        <circle cx={x - 12} cy={y - 18} r="5" fill="#fff" />
      </g>
    ))}
    {[
      [380, 380],
      [700, 300],
      [540, 640],
      [860, 520],
      [250, 560],
    ].map(([x, y], i) => (
      <path key={i} className="ab-leaf" style={{ animationDelay: `${i * 1.3}s` }} d={`M${x} ${y} q14 -18 28 0 q-14 18 -28 0 Z`} fill="#93e65f" {...line(3)} />
    ))}
  </>
);

/** Ley Nexus: a night stone circle where glowing ley lines meet a floating crystal. */
const Nexus = () => (
  <>
    <Sky bands={["#120a33", "#1b1250", "#241a66", "#2f2380"]} to={880} />
    <Stars points={[[380, 120], [520, 260], [700, 180, 1.3], [840, 300], [430, 470, 0.8], [780, 520], [120, 560], [1080, 540, 1.2], [960, 640, 0.8], [250, 680]]} fill="#d7bdff" />
    <rect x="-20" y="860" width="1240" height="400" fill="#2a1a5e" />
    <path d={wave(860, 16, 300)} fill="#33246e" {...line()} />
    {[
      [-60, 1180],
      [1260, 1180],
      [-60, 900],
      [1260, 900],
      [600, 1260],
    ].map(([x, y], i) => (
      <path key={i} className="ab-flow" d={`M${x} ${y} L600 960`} stroke="#3dd8f5" strokeWidth="10" strokeDasharray="30 24" strokeLinecap="round" />
    ))}
    <ellipse cx="600" cy="970" rx="190" ry="46" fill="none" stroke="#a76bff" strokeWidth="10" className="ab-pulse" />
    <ellipse cx="600" cy="970" rx="120" ry="28" fill="#3dd8f5" opacity="0.5" className="ab-pulse" />
    {[
      [330, 930, 70],
      [870, 930, 70],
      [420, 880, 90],
      [780, 880, 90],
    ].map(([x, y, h], i) => (
      <Rock key={i} d={`M${x - 26} ${y + 20} L${x - 22} ${y - h} L${x} ${y - h - 16} L${x + 24} ${y - h} L${x + 26} ${y + 20} Z`} fill="#5a5e92" hi={`M${x - 10} ${y - h + 4} V${y}`} />
    ))}
    <g className="ab-float">
      <path d="M600 640 L660 740 L600 880 L540 740 Z" fill="#a76bff" {...line()} />
      <path d="M600 640 L625 740 L600 880 L585 740 Z" fill="#d7bdff" />
      <path d="M600 640 L660 740 L600 880 L540 740 Z" fill="none" {...line()} />
    </g>
    {[
      [450, 700, 0.6],
      [760, 660, 0.7],
    ].map(([x, y, s], i) => (
      <path key={i} className="ab-float ab-slow" style={{ animationDelay: `${-i * 1.5}s` }} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -60 L40 0 L0 70 L-40 0 Z" fill="#3dd8f5" {...line(6 / s)} />
    ))}
  </>
);

/** Blood Moon: a huge red moon over jagged rocks and dead trees, red mist. */
const BloodMoon = () => (
  <>
    <Sky bands={["#1a0612", "#2a0a1e", "#3d0d28", "#561230"]} to={880} />
    <Stars points={[[350, 140], [820, 220, 1.2], [470, 330, 0.8], [130, 500], [1060, 470], [300, 620, 0.8], [930, 620]]} fill="#ffb5bb" />
    <circle cx="600" cy="600" r="190" fill="#ef3b4a" opacity="0.25" className="ab-pulse" />
    <circle cx="600" cy="600" r="150" fill="#ef3b4a" {...line(8)} />
    <circle cx="555" cy="560" r="30" fill="#cc2635" {...line(4)} />
    <circle cx="655" cy="640" r="22" fill="#cc2635" {...line(4)} />
    <circle cx="630" cy="535" r="14" fill="#cc2635" {...line(3)} />
    <path d="M490 520 a130 130 0 0 1 90 -60" fill="none" stroke="#ff8891" strokeWidth="10" strokeLinecap="round" />
    <path d="M-60 880 L140 700 L230 790 L330 660 L460 880 Z M740 880 L880 680 L980 780 L1090 650 L1260 880 Z" fill="#2a0e22" {...line()} />
    <rect x="-20" y="870" width="1240" height="400" fill="#1e0818" />
    <path d={wave(880, 12, 240)} fill="#2e0c24" {...line()} />
    <path className="ab-drift ab-slow" d={waveLine(-40, 1240, 940, 16, 200)} fill="none" stroke="#ef3b4a" strokeOpacity="0.45" strokeWidth="26" strokeLinecap="round" />
    <path className="ab-drift" d={waveLine(-40, 1240, 1080, 14, 240)} fill="none" stroke="#ef3b4a" strokeOpacity="0.3" strokeWidth="30" strokeLinecap="round" />
    {[
      [230, 900, 1],
      [960, 910, -1],
    ].map(([x, y, f], i) => (
      <path
        key={i}
        transform={`translate(${x} ${y}) scale(${f} 1)`}
        d="M-14 0 L-10 -150 L-60 -210 M-10 -150 L-4 -230 L-30 -290 M-4 -230 L30 -270 M-10 -110 L40 -160 L70 -170 M14 0"
        fill="none"
        stroke="#2a0e22"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ))}
    {[
      [430, 1050],
      [780, 1120],
    ].map(([x, y], i) => (
      <Rock key={i} d={`M${x - 70} ${y + 40} L${x - 40} ${y - 30} L${x + 10} ${y - 50} L${x + 60} ${y} L${x + 70} ${y + 40} Z`} fill="#3a1028" hi={`M${x - 36} ${y - 22} L${x + 6} ${y - 38}`} />
    ))}
  </>
);

/** Rift Scar: a glowing crack torn across a violet sky, floating debris, split ground. */
const Scar = () => (
  <>
    <Sky bands={["#170a2d", "#2a1250", "#411b7a", "#5a24a8"]} to={880} />
    <Stars points={[[200, 200], [960, 160, 1.2], [420, 420, 0.8], [1080, 420], [140, 640, 0.8], [1000, 700]]} fill="#ebdeff" />
    <g className="ab-pulse">
      <path d="M380 180 L470 330 L430 380 L560 520 L520 570 L660 720 L620 770 L760 900 L640 800 L680 750 L540 610 L580 560 L440 420 L480 370 Z" fill="#ff4d8d" {...line(8)} />
      <path d="M430 260 L470 330 L455 360 L560 520 L545 545 L660 720 L645 750 L700 820 L620 760 L650 735 L530 600 L555 565 L450 415 L470 375 Z" fill="#fff" />
    </g>
    {[
      [300, 520, 26, 0],
      [820, 460, 34, -1.5],
      [720, 300, 20, -3],
      [380, 700, 22, -2],
      [900, 680, 18, -0.6],
    ].map(([x, y, r, d], i) => (
      <path
        key={i}
        className="ab-float"
        style={{ animationDelay: `${d}s` }}
        d={`M${x - r} ${y} L${x - r / 2} ${y - r} L${x + r} ${y - r * 0.7} L${x + r * 0.8} ${y + r * 0.6} L${x - r * 0.3} ${y + r * 0.8} Z`}
        fill="#5a5e92"
        {...line(5)}
      />
    ))}
    <rect x="-20" y="870" width="1240" height="400" fill="#2a1a4a" />
    <path d={wave(870, 10, 260)} fill="#3a2a62" {...line()} />
    <path d="M600 880 L570 960 L620 1020 L560 1110 L600 1220" fill="none" stroke="#ff4d8d" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" className="ab-pulse" />
    <path d="M600 880 L570 960 L620 1020 L560 1110 L600 1220" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M250 940 L320 990 L290 1060 M930 960 L870 1010 L900 1080" fill="none" stroke="#a76bff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <Rock d="M60 1060 L130 990 L230 1000 L260 1080 Z" fill="#4a3a7a" hi="M135 1004 L215 1012" />
    <Rock d="M950 1110 L1010 1030 L1110 1040 L1150 1120 Z" fill="#4a3a7a" hi="M1015 1044 L1095 1052" />
  </>
);

/** Wellspring: a waterfall pouring from cliffs into a sparkling pool. */
const Wellspring = () => (
  <>
    <Sky bands={["#4396ff", "#74b4ff", "#a9d2ff", "#d3e9ff"]} to={880} />
    <Cloud x={260} y={520} s={0.7} className="ab-drift ab-slow" />
    <Cloud x={980} y={600} s={0.6} className="ab-drift" />
    <Rock d="M300 880 L300 560 L420 500 L520 540 L520 880 Z" fill="#6a8aa8" hi="M330 560 L410 520" />
    <Rock d="M680 880 L680 540 L780 500 L900 560 L900 880 Z" fill="#6a8aa8" hi="M720 530 L790 512" />
    <path d="M510 540 Q600 520 690 540 L690 560 Q600 545 510 560 Z" fill="#53ce17" {...line(5)} />
    <rect x="520" y="550" width="160" height="350" fill="#3dd8f5" {...line()} />
    {[545, 585, 625, 660].map((x, i) => (
      <path key={i} className="ab-fall" style={{ animationDelay: `${-i * 0.35}s` }} d={`M${x} 540 V900`} stroke="#fff" strokeWidth="9" strokeDasharray="44 46" strokeLinecap="round" />
    ))}
    <path d="M-60 880 L-60 700 L180 660 L300 760 L300 880 Z M1260 880 L1260 690 L1020 660 L900 760 L900 880 Z" fill="#53ce17" {...line()} />
    <rect x="-20" y="870" width="1240" height="400" fill="#6fd935" />
    <ellipse cx="600" cy="1010" rx="520" ry="140" fill="#1f86ff" {...line()} />
    <ellipse cx="600" cy="1000" rx="430" ry="100" fill="#3dd8f5" />
    <ellipse cx="600" cy="905" rx="110" ry="26" fill="#fff" {...line(5)} className="ab-pulse" />
    <path d={waveLine(260, 940, 1000, 8, 85)} fill="none" stroke="#cdf8ff" strokeWidth="8" strokeLinecap="round" className="ab-drift" />
    {[
      [330, 1050],
      [860, 1060],
    ].map(([x, y], i) => (
      <g key={i}>
        <path d={`M${x} ${y} m-44 0 a44 22 0 1 0 88 0 a44 22 0 1 0 -88 0 M${x} ${y} l40 -10`} fill="#53ce17" {...line(4)} />
        <circle cx={x + 8} cy={y - 10} r="10" fill="#ff8891" {...line(3)} />
      </g>
    ))}
    <Stars points={[[470, 940, 1.2], [740, 960], [560, 1080, 0.9], [680, 880, 0.8], [400, 1010, 0.8], [820, 1020, 1.1]]} />
  </>
);

/** Moonlit Shrine: a stone shrine with glowing lanterns under a big pale moon. */
const Shrine = () => (
  <>
    <Sky bands={["#0e2356", "#15306a", "#1e3d7d", "#2c4c8f"]} to={880} />
    <Stars points={[[300, 140], [880, 120, 1.3], [460, 300, 0.8], [1040, 360], [160, 480], [780, 330, 0.8], [1100, 620, 0.8], [220, 700]]} />
    <circle cx="600" cy="570" r="150" fill="#fff7d6" opacity="0.18" className="ab-pulse" />
    <circle cx="600" cy="570" r="115" fill="#fff7d6" {...line(8)} />
    <circle cx="565" cy="540" r="20" fill="#f1e6b8" />
    <circle cx="640" cy="600" r="14" fill="#f1e6b8" />
    <path d={wave(840, 22, 300)} fill="#1b4a5a" {...line()} />
    <path d={wave(930, 14, 260, 1)} fill="#23606a" {...line()} />
    <path d="M370 700 H830 L800 735 H400 Z" fill="#cfd8e6" {...line()} />
    <rect x="430" y="735" width="44" height="210" fill="#aab6cc" {...line()} />
    <rect x="726" y="735" width="44" height="210" fill="#aab6cc" {...line()} />
    <rect x="410" y="770" width="380" height="26" fill="#cfd8e6" {...line(5)} />
    <rect x="560" y="900" width="80" height="50" rx="8" fill="#8c95b5" {...line(5)} />
    {[
      [300, 930],
      [900, 930],
    ].map(([x, y], i) => (
      <g key={i}>
        <rect x={x - 8} y={y - 10} width="16" height="70" fill="#8c95b5" {...line(4)} />
        <path d={`M${x - 34} ${y - 50} H${x + 34} L${x + 22} ${y - 64} H${x - 22} Z`} fill="#aab6cc" {...line(4)} />
        <rect x={x - 24} y={y - 50} width="48" height="42" rx="6" fill="#fac602" className="ab-pulse" {...line(4)} />
      </g>
    ))}
    <rect x="-20" y="1000" width="1240" height="260" fill="#23606a" />
    <path d="M520 1220 L560 960 H640 L680 1220 Z" fill="#aab6cc" {...line(5)} />
    {[
      [380, 1040],
      [820, 1060],
      [500, 860],
      [720, 880],
      [240, 1100],
      [980, 1120],
    ].map(([x, y], i) => (
      <circle key={i} className="ab-firefly" style={{ animationDelay: `${i * 0.8}s` }} cx={x} cy={y} r="7" fill="#fff3b8" />
    ))}
  </>
);

const SCENES = {
  caldera: Caldera,
  grotto: Grotto,
  stonehold: Stonehold,
  galespire: Galespire,
  grove: Grove,
  nexus: Nexus,
  bloodmoon: BloodMoon,
  scar: Scar,
  wellspring: Wellspring,
  shrine: Shrine,
};

/** The scene alone, filling its box (cropped like the backdrop). */
export function ArenaScene({ arena, className = "h-full w-full" }) {
  const Scene = SCENES[arena];
  if (!Scene) return null;
  return (
    <svg viewBox="0 0 1200 1200" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <Scene />
    </svg>
  );
}

/** The battlefield as a full-screen backdrop behind the duel; nothing on plain ground. */
export default function ArenaBackdrop({ arena }) {
  if (!SCENES[arena]) return null;
  return (
    <div className="arena-backdrop" aria-hidden="true">
      <ArenaScene arena={arena} />
    </div>
  );
}

export const ARENA_SCENE_IDS = Object.keys(SCENES);
