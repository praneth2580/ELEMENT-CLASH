import React, { createContext, useContext, useEffect, useId, useRef, useSyncExternalStore } from "react";
import { prefetchSnapshots, requestSnapshot, snapshotsSupported, snapshotUrl, subscribeSnapshots } from "./artSnapshots";
import { ELEMENT_THEMES } from "../themes/themes";
import { GRAPHITE, PAPER, PosterField, Star, mix, posterTones } from "./poster";
import SUBJECT_IMAGES from "./subjects.js";

// Card illustrations as flat posters, layered back to front:
//   1. field    — the element's colour and motif (poster.jsx)
//   2. feature  — Field cards get a bold landscape feature instead of a subject
//   3. subject  — a disc of light, then the pre-rendered 3D subject
//                 (tools/render-subjects.mjs) posterized into three flat
//                 graphite tones, its glowing parts picked out in a light tone
//   4. marks    — rarer cards carry a few stars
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

// Field subtypes draw a landscape feature instead of a central subject.
const FIELD_FEATURES = {
  Weather: ({ c }) => (
    <g>
      <g stroke={c.light} strokeWidth="3" strokeLinecap="round">
        {range(12, (i) => {
          const a = (i / 12) * Math.PI * 2;
          return <path key={i} d={`M${100 + Math.cos(a) * 40} ${50 + Math.sin(a) * 40} L${100 + Math.cos(a) * 56} ${50 + Math.sin(a) * 56}`} />;
        })}
      </g>
      <circle cx="100" cy="50" r="30" fill={c.light} />
    </g>
  ),
  Terrain: ({ c }) => (
    <g fill={GRAPHITE}>
      <rect x="28" y="58" width="22" height="100" />
      <rect x="88" y="34" width="26" height="120" />
      <rect x="150" y="72" width="20" height="90" />
      <rect x="88" y="34" width="26" height="8" fill={c.light} />
    </g>
  ),
  "Elemental Zone": ({ c }) => (
    <g fill="none">
      <rect x="94" y="0" width="12" height="128" fill={c.light} />
      {[78, 56, 34].map((rx, i) => (
        <ellipse key={i} cx="100" cy="128" rx={rx} ry={rx * 0.26} stroke={i ? c.deep : GRAPHITE} strokeWidth={i ? 3 : 5} />
      ))}
    </g>
  ),
  Hazard: ({ r, c }) => (
    <g>
      {range(4, (i) => {
        const x = 20 + i * 50 + (r() - 0.5) * 20;
        return <path key={i} d={`M${x} 12 l-12 30 h9 l-8 26 l20 -34 h-9 l9 -22 Z`} fill={i % 2 ? GRAPHITE : c.light} />;
      })}
      <rect x="-10" y="112" width="220" height="50" fill={GRAPHITE} />
      <path d="M-10 112 H210" stroke={c.light} strokeWidth="3" strokeDasharray="10 8" />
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
const table = (...hexes) => (ch) => hexes.map((h) => rgb01(h)[ch].toFixed(3)).join(" ");

// Renders fill a little less of their frame than hand-drawn subjects would.
const RENDER_ZOOM = 1.28;

/**
 * A pre-rendered 3D subject, posterized: its brightness stepped into three
 * flat tones (graphite shadow, a lighter graphite, a hint of the element in
 * the highlights) with crisp edges, and its glow mask laid on top as flat
 * light-tone shapes.
 */
function PosterSubject({ img, id, tones }) {
  const size = 140 * RENDER_ZOOM;
  const frame = { x: -size / 2, y: -(img.cy + 70) * RENDER_ZOOM, width: size, height: size };
  const steps = table(GRAPHITE, GRAPHITE, GRAPHITE, "#2b2f36", "#2b2f36", mix("#454a53", tones.base, 0.3));
  const [lr, lg, lb] = rgb01(tones.glowColor);
  return (
    <g>
      <defs>
        <filter id={`${id}-post`} filterUnits="userSpaceOnUse" {...frame} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0.3 0.59 0.11 0 0  0 0 0 1 0" />
          {/* smoothed first, so the tone steps come out as clean shapes, not speckle */}
          <feGaussianBlur stdDeviation="1.1" />
          <feComponentTransfer>
            <feFuncR type="discrete" tableValues={steps(0)} />
            <feFuncG type="discrete" tableValues={steps(1)} />
            <feFuncB type="discrete" tableValues={steps(2)} />
            <feFuncA type="discrete" tableValues="0 1 1 1 1 1 1 1" />
          </feComponentTransfer>
        </filter>
        <filter id={`${id}-lit`} filterUnits="userSpaceOnUse" {...frame} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values={`0 0 0 0 ${lr}  0 0 0 0 ${lg}  0 0 0 0 ${lb}  1 0 0 0 0`} />
          <feGaussianBlur stdDeviation="0.8" />
          <feComponentTransfer>
            <feFuncA type="discrete" tableValues="0 0 1 1" />
          </feComponentTransfer>
        </filter>
      </defs>
      <image href={img.colour} {...frame} filter={`url(#${id}-post)`} />
      <image href={img.glow} {...frame} filter={`url(#${id}-lit)`} />
    </g>
  );
}

// Where the subject sits per family (y offset, scale). Characters are framed
// as busts that run off the bottom edge; objects stand in the middle.
const PLACEMENT = {
  Character: { y: 88, s: 1.04 },
  Spell: { y: 74, s: 0.92 },
  Equipment: { y: 74, s: 0.9 },
  Relic: { y: 72, s: 0.95 },
  Trap: { y: 78, s: 0.92 },
};

const STARS = { Epic: 2, Legendary: 3, Mythic: 4, Ascendant: 4 };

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
        style={{ background: theme.accent }}
        aria-hidden="true"
      />
    );
  return <img src={url} alt="" className={`card-art-svg card-art-img ${arrived.current ? "card-art-fade" : ""} ${className}`} decoding="async" draggable={false} />;
}

function LiveArtwork({ card, className = "" }) {
  const uid = useId().replace(/:/g, "");
  const visual = card.visual ?? {};
  const element = ELEMENT_THEMES[visual.art?.scene] ? visual.art.scene : ELEMENT_THEMES[card.element] ? card.element : "Neutral";
  const r = seededRandom(hashString(String(visual.art?.seed ?? card.id ?? card.name ?? "card")));
  const tones = posterTones(element);

  const emblemId = visual.art?.emblem && visual.art.emblem !== "auto" ? visual.art.emblem : autoEmblem(card);
  const subject = emblemId ? SUBJECT_IMAGES[emblemId] ?? SUBJECT_IMAGES.crystal : null;
  const Feature = card.family === "Field" ? FIELD_FEATURES[card.subtype] : null;
  const place = PLACEMENT[card.family] ?? PLACEMENT.Spell;
  const pos = visual.artPosition ?? { x: 0, y: 0, scale: 1 };
  const stars = STARS[card.rarity] ?? 0;
  // Small seeded shifts so subjects don't sit in exactly the same spot on every card.
  const jitter = { x: (r() - 0.5) * 16, y: (r() - 0.5) * 4, s: 0.94 + r() * 0.1 };
  // The disc of light sits behind a subject's head or centre.
  const discY = card.family === "Character" ? -46 : -6;

  return (
    <svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" className={`card-art-svg ${className}`} aria-hidden="true">
      <PosterField element={element} r={r} disc={!subject && !Feature} />
      {Feature && <Feature r={r} c={tones} />}
      {subject && (
        <g transform={`translate(${100 + jitter.x + pos.x} ${place.y + jitter.y + pos.y}) scale(${place.s * jitter.s * pos.scale})`}>
          <circle cy={discY} r="52" fill={tones.light} />
          <PosterSubject img={subject} id={`${uid}-ps`} tones={{ ...tones, glowColor: element === "Air" || element === "Neutral" ? PAPER : tones.light }} />
        </g>
      )}
      {range(stars, (i) => (
        <Star key={i} x={14 + r() * 172} y={10 + r() * 40} s={0.8 + r() * 0.5} fill={PAPER} />
      ))}
    </svg>
  );
}
