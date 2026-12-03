import React, { createContext, useContext, useEffect, useId, useRef, useSyncExternalStore } from "react";
import { prefetchSnapshots, requestSnapshot, snapshotsSupported, snapshotUrl, subscribeSnapshots } from "./artSnapshots";
import { ELEMENT_THEMES } from "../themes/themes";
import { Grade, mix } from "./sceneKit";
import { buildScene } from "./scenes";
import SUBJECT_IMAGES from "./subjects.js";

// Card illustrations, layered back to front:
//   1. landscape  — the element's scene (scenes.jsx), assembled from the scene
//                   kit: sky and light, textured ridges, clouds, water, trees
//   2. feature    — Field cards get a landscape feature instead of a subject
//   3. subject    — a halo, then a pre-rendered 3D subject (tools/render-subjects.mjs)
//                   tinted by the scene's light, with its glow in the card's element
//   4. foreground — mist and particles in front of the subject
//   5. grade      — rarity sparkles, colour wash, canvas, grain and vignette
//
// Details vary per card (seeded from its art seed), so no two cards match.
// Artwork is purely visual: nothing here reads or changes gameplay data.

export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

/** A four-pointed sparkle (rarity glints). */
const Glint = ({ x, y, s = 1 }) => (
  <path className="ca-anim ca-twinkle" d={`M${x} ${y - 4 * s} L${x + 0.8 * s} ${y - 0.8 * s} L${x + 4 * s} ${y} L${x + 0.8 * s} ${y + 0.8 * s} L${x} ${y + 4 * s} L${x - 0.8 * s} ${y + 0.8 * s} L${x - 4 * s} ${y} L${x - 0.8 * s} ${y - 0.8 * s} Z`} fill="#ffffff" />
);

// Field subtypes add a landscape feature instead of a central subject.
const FIELD_FEATURES = {
  Weather: ({ c, u }) => (
    <g>
      <circle cx="100" cy="42" r="46" fill={c.halo} opacity="0.2" filter={`url(#${u.soft})`} />
      <circle cx="100" cy="42" r="22" fill="#fff6dc" filter={`url(#${u.glow})`} />
      {range(16, (i) => {
        const a = (i / 16) * Math.PI * 2;
        return <path key={i} d={`M${100 + Math.cos(a) * 28} ${42 + Math.sin(a) * 28} L${100 + Math.cos(a) * 70} ${42 + Math.sin(a) * 70}`} stroke="#fff6dc" strokeOpacity="0.16" strokeWidth={i % 2 ? 1 : 2.4} />;
      })}
      <ellipse cx="100" cy="92" rx="130" ry="14" fill="#fff6dc" opacity="0.12" filter={`url(#${u.soft})`} className="ca-anim ca-shimmer" />
    </g>
  ),
  Terrain: ({ c }) => (
    <g>
      {[
        [34, 46, 14],
        [150, 62, 12],
        [92, 84, 9],
      ].map(([x, top, w], i) => (
        <g key={i}>
          <path d={`M${x - w / 2} 132 V${top} l${w * 0.3} -4 l${w * 0.4} 6 l${w * 0.3} -3 V132 Z`} fill="#0e0f13" />
          <path d={`M${x - w / 2 - 3} ${top + 4} H${x + w / 2 + 3}`} stroke="#0e0f13" strokeWidth="3" />
          <path d={`M${x + w / 2 - 1} ${top + 2} V132`} stroke={c.accent} strokeOpacity="0.35" />
        </g>
      ))}
      <path d="M20 132 l14 -6 l12 4 l10 -3 l14 5 Z" fill="#0e0f13" />
    </g>
  ),
  "Elemental Zone": ({ c, u }) => (
    <g>
      <path d="M92 130 L96 20 L104 20 L108 130 Z" fill={c.halo} opacity="0.25" filter={`url(#${u.soft})`} />
      <path d="M99 130 V18" stroke="#ffffff" strokeWidth="1.6" opacity="0.8" filter={`url(#${u.glow})`} className="ca-anim ca-shimmer" />
      <g transform="translate(100 128) scale(1 0.28)" filter={`url(#${u.glow})`}>
        <circle r="80" fill="none" stroke={c.accent} strokeWidth="3" />
        <circle r="64" fill="none" stroke={c.accent} strokeWidth="1.6" strokeDasharray="6 7" className="ca-anim ca-swirl" />
      </g>
      {range(6, (i) => (
        <circle key={i} className="ca-anim ca-rise" cx={90 + i * 4} cy={110} r="1.4" fill={c.accent} style={{ animationDelay: `${i * 0.5}s` }} />
      ))}
    </g>
  ),
  Hazard: ({ r, c, u }) => (
    <g>
      {range(6, (i) => {
        const x = 20 + r() * 170;
        const y = 12 + r() * 60;
        return (
          <g key={i} className="ca-anim ca-shimmer" style={{ animationDelay: `${r() * 3}s` }} filter={`url(#${u.glow})`}>
            <line x1={x} y1={y} x2={x - 18} y2={y - 26} stroke={c.halo} strokeWidth="2" opacity="0.5" />
            <circle cx={x} cy={y} r="3.2" fill={c.accent} />
          </g>
        );
      })}
      <g filter={`url(#${u.soft})`} opacity="0.5">
        <rect x="0" y="110" width="200" height="30" fill="#3a3530" />
      </g>
    </g>
  ),
};

/** Subject ids available in the workshop (every one has a pre-rendered image). */
export const EMBLEM_IDS = [
  "warrior", "mage", "assassin", "guardian", "healer", "beast", "dragon",
  "blade", "armour", "helmet", "ring", "orb", "crystal", "sword", "chalice", "shield",
  "rally", "hex", "chains", "portal", "mirror", "spikes", "runeCircle", "roots", "dome",
];

const AUTO_EMBLEM = {
  Spell: { Attack: "sword", Healing: "chalice", Utility: "shield", Buff: "rally", Debuff: "hex", Control: "chains", Summoning: "portal", Counter: "mirror" },
  Character: { Warrior: "warrior", Mage: "mage", Assassin: "assassin", Guardian: "guardian", Healer: "healer", Beast: "beast", Dragon: "dragon" },
  Equipment: { Weapon: "blade", Armour: "armour", Helmet: "helmet", Accessory: "ring", Artifact: "orb" },
  Trap: { Damage: "spikes", Counter: "runeCircle", Immobilize: "roots", Debuff: "hex", Defensive: "dome" },
};

// Spells are the most common cards, so each subtype draws from a pool of
// fitting subjects (picked by the card's seed) instead of all sharing one.
const SPELL_POOLS = {
  Attack: ["sword", "blade", "spikes", "orb", "hex", "beast"],
  Healing: ["chalice", "crystal", "healer", "rally"],
  Utility: ["shield", "dome", "armour", "runeCircle", "helmet"],
  Buff: ["rally", "crystal", "ring"],
  Debuff: ["hex", "chains", "mirror"],
  Control: ["chains", "roots", "runeCircle"],
  Counter: ["mirror", "shield"],
};

export function autoEmblem(card) {
  if (card.family === "Field") return null;
  if (card.family === "Relic") return "crystal";
  const pool = card.family === "Spell" && SPELL_POOLS[card.subtype];
  if (pool) return pool[hashString(String(card.visual?.art?.seed ?? card.id ?? card.name ?? "")) % pool.length];
  return AUTO_EMBLEM[card.family]?.[card.subtype] ?? "crystal";
}

const rgb01 = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// Renders fill a little less of their frame than hand-drawn subjects would.
const RENDER_ZOOM = 1.28;

/**
 * A pre-rendered 3D subject: the colour image, lightly tinted by the scene's
 * light, plus its glow mask coloured with the card's element and given a
 * soft bloom. Busts (`fadeBottom`) dissolve into the foreground.
 */
function RenderedSubject({ img, id, glow, light, fadeBottom }) {
  const [gr, gg, gb] = rgb01(glow);
  const [lr, lg, lb] = rgb01(light).map((v) => 0.8 + v * 0.25);
  const size = 140 * RENDER_ZOOM;
  const frame = { x: -size / 2, y: -(img.cy + 70) * RENDER_ZOOM, width: size, height: size };
  return (
    <g mask={fadeBottom ? `url(#${id}-fade)` : undefined}>
      <defs>
        {/* busts dissolve into the foreground instead of ending in a straight cut */}
        {fadeBottom && (
          <>
            <linearGradient id={`${id}-fadeg`} x1="0" y1={frame.y} x2="0" y2={frame.y + size} gradientUnits="userSpaceOnUse">
              <stop offset="0.72" stopColor="#fff" />
              <stop offset="0.97" stopColor="#000" />
            </linearGradient>
            <mask id={`${id}-fade`} maskUnits="userSpaceOnUse" x={frame.x} y={frame.y} width={size} height={size}>
              <rect {...frame} fill={`url(#${id}-fadeg)`} />
            </mask>
          </>
        )}
        <filter id={`${id}-light`} filterUnits="userSpaceOnUse" {...frame} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={`${lr} 0 0 0 0  0 ${lg} 0 0 0  0 0 ${lb} 0 0  0 0 0 1 0`} />
        </filter>
        <filter id={`${id}-glow`} filterUnits="userSpaceOnUse" x={frame.x - 20} y={frame.y - 20} width={frame.width + 40} height={frame.height + 40} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={`0 0 0 0 ${gr}  0 0 0 0 ${gg}  0 0 0 0 ${gb}  0.4 0.4 0.4 0 0`} result="tinted" />
          <feGaussianBlur in="tinted" stdDeviation="2.4" result="bloom" />
          <feMerge>
            <feMergeNode in="bloom" />
            <feMergeNode in="tinted" />
          </feMerge>
        </filter>
      </defs>
      <image href={img.colour} {...frame} filter={`url(#${id}-light)`} />
      <image href={img.glow} {...frame} filter={`url(#${id}-glow)`} style={{ mixBlendMode: "screen" }} />
    </g>
  );
}

// Where the subject sits per family (y offset, scale). Characters are framed
// as busts that run off the bottom edge; objects float in the middle.
const PLACEMENT = {
  Character: { y: 86, s: 1.02 },
  Spell: { y: 74, s: 0.92 },
  Equipment: { y: 74, s: 0.9 },
  Relic: { y: 72, s: 0.95 },
  Trap: { y: 80, s: 0.92 },
};

/**
 * <CardArtwork card={def} />
 * Reads card.element / family / subtype / id / rarity and card.visual
 * (art.scene, art.emblem, art.seed, artPosition).
 *
 * Inside <ArtAsPicture> (long card grids) the art is shown as a cached picture
 * of itself — one image instead of ~250 SVG elements (see artSnapshots.js).
 */
export default function CardArtwork(props) {
  const asPicture = useContext(PictureContext);
  return asPicture && snapshotsSupported ? <ArtPicture {...props} /> : <LiveArtwork {...props} />;
}

const PictureContext = createContext(false);

/** Card art inside is drawn as cached pictures: for grids of many cards. */
export const ArtAsPicture = ({ children }) => <PictureContext.Provider value={true}>{children}</PictureContext.Provider>;

/** Everything the illustration depends on. */
const artKey = (card) =>
  JSON.stringify([card.id, card.name, card.element, card.family, card.subtype, card.rarity, card.visual?.art, card.visual?.artPosition, card.visual?.variant]);

const isTall = (card) => card.visual?.variant === "full-art";

/** Makes pictures of these cards' art in idle time, ready for when a grid scrolls to them. */
export function usePrefetchArt(cards) {
  useEffect(() => {
    prefetchSnapshots(cards.map((card) => ({ key: artKey(card), render: () => <LiveArtwork card={card} />, tall: isTall(card) })));
  }, [cards]);
}

function ArtPicture({ card, className = "" }) {
  const key = artKey(card);
  const url = useSyncExternalStore(subscribeSnapshots, () => snapshotUrl(key));
  const arrived = useRef(url === undefined); // fade in only a picture that arrives while shown
  useEffect(() => {
    if (url === undefined) requestSnapshot(key, () => <LiveArtwork card={card} />, { tall: isTall(card) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, url]);
  if (url === null) return <LiveArtwork card={card} className={className} />; // couldn't be drawn: show it live
  const theme = ELEMENT_THEMES[card.element] ?? ELEMENT_THEMES.Neutral;
  if (!url)
    return (
      <span
        className={`card-art-svg card-art-pending ${className}`}
        style={{ background: `radial-gradient(circle at 50% 55%, ${theme.art.halo}55, transparent 70%), #0b0d12` }}
        aria-hidden="true"
      />
    );
  return <img src={url} alt="" className={`card-art-svg card-art-img ${arrived.current ? "card-art-fade" : ""} ${className}`} decoding="async" draggable={false} />;
}

function LiveArtwork({ card, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const visual = card.visual ?? {};
  const sceneId = visual.art?.scene ?? card.element ?? "Neutral";
  const theme = ELEMENT_THEMES[card.element] ?? ELEMENT_THEMES.Neutral;
  const r = seededRandom(hashString(String(visual.art?.seed ?? card.id ?? card.name ?? "card")));

  // The card element's light and accent; filter / gradient ids unique to this card.
  const c = { halo: theme.art.halo, accent: theme.accent, glow: theme.glow };
  const u = { halo: `${uid}-halo`, glow: `${uid}-glow`, soft: `${uid}-soft` };

  const scene = buildScene(sceneId, r, `${uid}-sc`);
  const emblemId = visual.art?.emblem && visual.art.emblem !== "auto" ? visual.art.emblem : autoEmblem(card);
  const subject = emblemId ? SUBJECT_IMAGES[emblemId] ?? SUBJECT_IMAGES.crystal : null;
  const Feature = card.family === "Field" ? FIELD_FEATURES[card.subtype] : null;
  const place = PLACEMENT[card.family] ?? PLACEMENT.Spell;
  const pos = visual.artPosition ?? { x: 0, y: 0, scale: 1 };
  const sparkles = ["Epic", "Legendary", "Mythic"].includes(card.rarity);
  // Small seeded shifts so subjects don't sit in exactly the same spot on every card.
  const jitter = { x: (r() - 0.5) * 16, y: (r() - 0.5) * 4, s: 0.94 + r() * 0.1 };

  return (
    <svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" className={`card-art-svg ${className}`} aria-hidden="true">
      <defs>
        <radialGradient id={u.halo} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={c.halo} stopOpacity="0.75" />
          <stop offset="0.45" stopColor={c.halo} stopOpacity="0.25" />
          <stop offset="1" stopColor={c.halo} stopOpacity="0" />
        </radialGradient>
        {/* Fixed user-space regions: a bounding-box region collapses to nothing on
            perfectly straight lines (the Field features' beams and rays). The region
            covers the picture both in its own space (0–200 × 0–150) and in the subject's
            (centred, about ±115 × ±90) — and no more, since a blur's cost grows with it. */}
        <filter id={u.glow} filterUnits="userSpaceOnUse" x="-120" y="-95" width="340" height="260">
          <feGaussianBlur stdDeviation="1.8" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={u.soft} filterUnits="userSpaceOnUse" x="-120" y="-95" width="340" height="260">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>

      {/* 1–2: the landscape, and a Field card's feature */}
      {scene.back}
      {Feature && <Feature r={r} c={c} u={u} />}

      {/* 3: light behind the subject, its shadow, then the subject, slightly off-centre */}
      {subject && (
        <g transform={`translate(${100 + jitter.x + pos.x} ${place.y + jitter.y + pos.y}) scale(${place.s * jitter.s * pos.scale})`}>
          <circle r="70" fill={`url(#${u.halo})`} opacity="0.75" />
          {card.family !== "Character" && <ellipse cy="44" rx="34" ry="5" fill="#000000" opacity="0.35" filter={`url(#${u.soft})`} />}
          <RenderedSubject img={subject} id={`${uid}-rs`} glow={mix(c.accent, "#ffffff", 0.2)} light={scene.pal.light} fadeBottom={card.family === "Character"} />
        </g>
      )}

      {/* 4: foreground mist and particles pass in front of the subject */}
      {scene.front}

      {/* 5: rarity sparkles, then colour wash, canvas, grain and vignette */}
      {sparkles &&
        range(card.rarity === "Epic" ? 3 : 6, (i) => {
          const x = 12 + r() * 176;
          const y = 8 + r() * 70;
          return <Glint key={i} x={x} y={y} s={0.9} />;
        })}
      <Grade id={`${uid}-gr`} pal={scene.pal} r={r} />
    </svg>
  );
}
