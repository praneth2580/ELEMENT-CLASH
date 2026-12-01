import React from "react";
import { seededRandom } from "../scripts/cardFactory";

// Illustrated card art, drawn as SVG: an element scene (flames, waves,
// mountains, wind) with the card type's emblem (sword, shield, heart) on top.
// Small details vary per card, seeded from the card id, so no two cards look
// exactly alike.

function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const ELEMENT_THEME = {
  Fire: { sky: ["#2a0a05", "#9a3412", "#f97316"], accent: "#fbbf24", glow: "#fb923c" },
  Water: { sky: ["#03121f", "#0c4a6e", "#0ea5e9"], accent: "#7dd3fc", glow: "#38bdf8" },
  Earth: { sky: ["#0b1407", "#365314", "#a3a35a"], accent: "#bef264", glow: "#a3e635" },
  Air: { sky: ["#0b1220", "#334155", "#a5f3fc"], accent: "#e0f2fe", glow: "#99f6e4" },
};

function FireScene({ r }) {
  const flames = Array.from({ length: 5 }, (_, i) => ({
    x: 10 + i * 45 + r() * 20,
    h: 45 + r() * 45,
    w: 26 + r() * 18,
    delay: r() * 1.5,
  }));
  return (
    <g>
      <path d="M0 112 Q50 100 100 108 T200 104 V130 H0 Z" fill="#1c0603" />
      {flames.map((f, i) => (
        <g key={i} className="ca-anim ca-flicker" style={{ animationDelay: `${f.delay}s` }}>
          <path
            d={`M${f.x} 118 C${f.x - f.w / 2} ${118 - f.h * 0.4} ${f.x - f.w / 4} ${118 - f.h * 0.7} ${f.x} ${118 - f.h}
               C${f.x + f.w / 4} ${118 - f.h * 0.7} ${f.x + f.w / 2} ${118 - f.h * 0.4} ${f.x} 118 Z`}
            fill="#ea580c"
            opacity="0.85"
          />
          <path
            d={`M${f.x} 118 C${f.x - f.w / 4} ${118 - f.h * 0.3} ${f.x - f.w / 8} ${118 - f.h * 0.5} ${f.x} ${118 - f.h * 0.65}
               C${f.x + f.w / 8} ${118 - f.h * 0.5} ${f.x + f.w / 4} ${118 - f.h * 0.3} ${f.x} 118 Z`}
            fill="#fde047"
            opacity="0.9"
          />
        </g>
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <circle
          key={i}
          className="ca-anim ca-rise"
          cx={15 + r() * 170}
          cy={60 + r() * 50}
          r={0.8 + r() * 1.6}
          fill="#fed7aa"
          style={{ animationDelay: `${r() * 3}s` }}
        />
      ))}
    </g>
  );
}

function WaterScene({ r }) {
  const phase = r() * 40;
  const wave = (y, amp, color, opacity, cls) => (
    <path
      className={`ca-anim ${cls}`}
      d={`M${-60 + phase} ${y} q25 ${-amp} 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V130 H-60 Z`}
      fill={color}
      opacity={opacity}
    />
  );
  return (
    <g>
      <circle cx={40 + r() * 120} cy={22 + r() * 12} r={11 + r() * 5} fill="#e0f2fe" opacity="0.85" />
      {wave(86, 10, "#075985", 0.9, "ca-drift-slow")}
      {wave(98, 8, "#0369a1", 0.95, "ca-drift")}
      {wave(110, 7, "#0ea5e9", 0.9, "ca-drift-slow")}
      {Array.from({ length: 6 }, (_, i) => (
        <circle
          key={i}
          className="ca-anim ca-rise"
          cx={15 + r() * 170}
          cy={100 + r() * 25}
          r={1 + r() * 2}
          fill="none"
          stroke="#bae6fd"
          strokeWidth="0.8"
          style={{ animationDelay: `${r() * 3}s` }}
        />
      ))}
    </g>
  );
}

function EarthScene({ r }) {
  const peak = () => 25 + r() * 35;
  const [a, b, c] = [peak(), peak(), peak()];
  return (
    <g>
      <polygon points={`0,110 ${30 + r() * 20},${a} 95,105`} fill="#3f6212" opacity="0.7" />
      <polygon points={`55,112 ${110 + r() * 20},${b} 170,110`} fill="#365314" opacity="0.85" />
      <polygon points={`120,115 ${165 + r() * 20},${c} 215,112`} fill="#4d7c0f" opacity="0.75" />
      <polygon points={`${30 + r() * 20},${a} ${36 + r() * 10},${a + 12} ${24 + r() * 10},${a + 10}`} fill="#ecfccb" opacity="0.6" />
      <path d="M0 108 Q60 98 120 106 T200 102 V130 H0 Z" fill="#1a2e05" />
      {Array.from({ length: 3 }, (_, i) => {
        const x = 20 + r() * 160;
        const h = 10 + r() * 12;
        return (
          <polygon
            key={i}
            className="ca-anim ca-shimmer"
            points={`${x},${118 - h} ${x + 5},${118 - h * 0.4} ${x},118 ${x - 5},${118 - h * 0.4}`}
            fill="#bef264"
            opacity="0.8"
            style={{ animationDelay: `${r() * 2}s` }}
          />
        );
      })}
    </g>
  );
}

function AirScene({ r }) {
  const cloud = (x, y, s, o) => (
    <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx="0" cy="0" r="10" fill="#f1f5f9" />
      <circle cx="12" cy="-5" r="13" fill="#f8fafc" />
      <circle cx="26" cy="0" r="10" fill="#f1f5f9" />
      <rect x="0" y="0" width="26" height="10" fill="#f1f5f9" />
    </g>
  );
  return (
    <g>
      <g className="ca-anim ca-drift-slow">
        {cloud(10 + r() * 30, 30 + r() * 15, 0.9 + r() * 0.4, 0.55)}
        {cloud(120 + r() * 40, 20 + r() * 20, 0.7 + r() * 0.4, 0.45)}
      </g>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          className="ca-anim ca-swirl"
          d={`M${-10 + r() * 20} ${70 + i * 16} C 50 ${50 + i * 16}, 90 ${100 + i * 10}, 140 ${72 + i * 14} S 200 ${60 + i * 16}, 215 ${76 + i * 12}`}
          fill="none"
          stroke="#e0f2fe"
          strokeOpacity={0.55 - i * 0.12}
          strokeWidth={2.2 - i * 0.5}
          strokeLinecap="round"
          strokeDasharray="40 18"
          style={{ animationDelay: `${i * 0.4}s` }}
        />
      ))}
      {Array.from({ length: 3 }, (_, i) => {
        const x = 30 + r() * 140;
        const y = 25 + r() * 30;
        return <path key={i} d={`M${x} ${y} q3 -3 6 0 q3 -3 6 0`} fill="none" stroke="#0f172a" strokeWidth="1" opacity="0.6" />;
      })}
      <path d="M0 116 Q70 108 130 114 T200 112 V130 H0 Z" fill="#1e293b" opacity="0.7" />
    </g>
  );
}

const SCENES = { Fire: FireScene, Water: WaterScene, Earth: EarthScene, Air: AirScene };

function Emblem({ type, element, theme }) {
  const glyph = { Fire: "🔥", Water: "💧", Earth: "🌿", Air: "🌪️" }[element];
  if (type === "Attack") {
    return (
      <g transform="translate(100 64) rotate(35)">
        <polygon points="0,-48 6,-40 6,22 -6,22 -6,-40" fill="url(#ca-blade)" stroke="#0f172a" strokeWidth="1.2" />
        <line x1="0" y1="-42" x2="0" y2="20" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1" />
        <rect x="-18" y="22" width="36" height="6" rx="3" fill={theme.accent} stroke="#0f172a" strokeWidth="1.2" />
        <rect x="-3.5" y="28" width="7" height="16" rx="2" fill="#78350f" stroke="#0f172a" strokeWidth="1" />
        <circle cx="0" cy="47" r="5" fill={theme.accent} stroke="#0f172a" strokeWidth="1.2" />
      </g>
    );
  }
  if (type === "Defend") {
    return (
      <g transform="translate(100 64)">
        <path
          d="M0 -40 L32 -30 C32 2 22 24 0 38 C-22 24 -32 2 -32 -30 Z"
          fill="url(#ca-shield)"
          stroke="#0f172a"
          strokeWidth="1.5"
        />
        <path d="M0 -32 L25 -24 C25 0 17 18 0 29 C-17 18 -25 0 -25 -24 Z" fill="none" stroke={theme.accent} strokeWidth="2" />
        <text x="0" y="8" textAnchor="middle" fontSize="22">
          {glyph}
        </text>
      </g>
    );
  }
  return (
    <g transform="translate(100 66)">
      <circle r="34" fill={theme.glow} opacity="0.25" className="ca-anim ca-pulse" />
      <path
        d="M0 26 C-30 6 -36 -14 -22 -26 C-12 -34 -2 -28 0 -20 C2 -28 12 -34 22 -26 C36 -14 30 6 0 26 Z"
        fill="url(#ca-heart)"
        stroke="#0f172a"
        strokeWidth="1.5"
      />
      <rect x="-3" y="-14" width="6" height="22" rx="2" fill="#fff" opacity="0.9" />
      <rect x="-11" y="-6" width="22" height="6" rx="2" fill="#fff" opacity="0.9" />
    </g>
  );
}

export default function CardArt({ id = "", element, type, rarity }) {
  const theme = ELEMENT_THEME[element] ?? ELEMENT_THEME.Fire;
  const r = seededRandom(hashString(id || `${element}-${type}`));
  const Scene = SCENES[element] ?? FireScene;
  const key = element.toLowerCase();
  const sparkles = rarity === "Epic" || rarity === "Legendary";

  return (
    <svg viewBox="0 0 200 130" preserveAspectRatio="xMidYMid slice" className="card-art-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`ca-sky-${key}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={theme.sky[0]} />
          <stop offset="0.6" stopColor={theme.sky[1]} />
          <stop offset="1" stopColor={theme.sky[2]} />
        </linearGradient>
        <radialGradient id={`ca-halo-${key}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={theme.glow} stopOpacity="0.55" />
          <stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ca-blade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#cbd5e1" />
          <stop offset="0.5" stopColor="#f8fafc" />
          <stop offset="1" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id="ca-shield" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#94a3b8" />
          <stop offset="1" stopColor="#334155" />
        </linearGradient>
        <linearGradient id="ca-heart" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fb7185" />
          <stop offset="1" stopColor="#be123c" />
        </linearGradient>
      </defs>
      <rect width="200" height="130" fill={`url(#ca-sky-${key})`} />
      <Scene r={r} />
      <circle cx="100" cy="64" r="52" fill={`url(#ca-halo-${key})`} />
      <Emblem type={type} element={element} theme={theme} />
      {sparkles &&
        Array.from({ length: rarity === "Legendary" ? 6 : 3 }, (_, i) => {
          const x = 15 + r() * 170;
          const y = 10 + r() * 60;
          return (
            <path
              key={i}
              className="ca-anim ca-twinkle"
              d={`M${x} ${y - 5} L${x + 1.4} ${y - 1.4} L${x + 5} ${y} L${x + 1.4} ${y + 1.4} L${x} ${y + 5} L${x - 1.4} ${y + 1.4} L${x - 5} ${y} L${x - 1.4} ${y - 1.4} Z`}
              fill="#fffbeb"
              style={{ animationDelay: `${i * 0.5}s` }}
            />
          );
        })}
    </svg>
  );
}
