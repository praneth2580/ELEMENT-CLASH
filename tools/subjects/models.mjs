// 3D models of the card subjects, built from SDF parts (sdf.mjs).
// Each model is a function returning { parts, view?, frame? }:
//   parts: [{ d: sdf, m: material, k?: blend radius, sub?: carve, clip?: intersect }]
// The frame shows x ∈ [−70, 70] and y ∈ [cy − 70, cy + 70] (cy = −5 unless
// set); y points up and the camera looks down −z. Characters are busts that
// run off the bottom edge. Materials are defined in render.mjs.

import {
  box,
  capsule,
  coneY,
  cylinderY,
  ellipsoid,
  fbm3,
  lathe,
  link,
  mirrorX,
  octa,
  plate,
  poly2,
  repeatAround,
  rotateX,
  rotateY,
  rotateZ,
  rough,
  sphere,
  spike,
  torusY,
  torusZ,
  translate,
  tube,
} from "./sdf.mjs";

/** Applies a transform (e.g. f => rotateZ(angle, f)) to every part's shape. */
const each = (parts, wrap) => parts.map((p) => ({ ...p, d: wrap(p.d) }));
/** Squashes a shape along z (blades, flags). */
const flatZ = (f, k) => (x, y, z) => f(x, y, z * k) / k;
/** Cloth folds: vertical ripples around the y axis. */
const folds = (f, amp = 1.2, n = 9) => (x, y, z) => f(x, y, z) + Math.sin(Math.atan2(z, x) * n + y * 0.06) * amp;

// ---- shared pieces ---------------------------------------------------------

/** A closed great helm centred at (0, cy, 0), radius r, with a glowing visor. */
function greatHelm(cy, r, { crest = false } = {}) {
  return [
    { d: rough(ellipsoid(0, cy + r * 0.25, 0, r, r * 1.12, r), 0.04, 3), m: "steel" },
    { d: cylinderY(0, cy - r * 0.45, 0, r * 0.94, r * 0.62, r * 0.2), m: "steel", k: r * 0.25 },
    { d: box(0, cy + r * 0.12, r * 0.84, r * 0.95, r * 0.11, r * 0.2, r * 0.08), m: "steel", k: r * 0.08 },
    { d: box(0, cy - r * 0.32, r * 0.93, r * 0.08, r * 0.4, r * 0.1, r * 0.05), m: "steel", k: r * 0.06 },
    { d: box(0, cy - r * 0.04, r, r * 0.78, r * 0.07, r * 0.45), sub: true, k: r * 0.03 },
    { d: box(0, cy - r * 0.04, r * 0.66, r * 0.74, r * 0.06, r * 0.05), m: "glow" },
    ...(crest ? [{ d: box(0, cy + r * 0.95, -r * 0.05, r * 0.07, r * 0.42, r * 0.85, r * 0.07), m: "steel", k: r * 0.15 }] : []),
    { d: mirrorX((x, y, z) => Math.min(sphere(r * 0.6, cy - r * 0.78, r * 0.72, r * 0.055)(x, y, z), sphere(r * 0.8, cy - r * 0.38, r * 0.5, r * 0.055)(x, y, z))), m: "gold" },
  ];
}

/** Straight sword along +y from a hilt at the origin. */
function swordParts({ length = 90, width = 6, guard = 20, runes = true } = {}) {
  return [
    { d: flatZ(capsule(0, 4, 0, 0, length, 0, width, 0.4), 4.5), m: "steel" },
    { d: box(0, length * 0.42, 1.3, width * 0.17, length * 0.36, 0.35), sub: true, k: 0.3 },
    ...(runes ? [{ d: (x, y, z) => Math.max(box(0, length * 0.42, 1.0, width * 0.11, length * 0.34, 0.2)(x, y, z), -Math.sin(y * 0.8) * 0.7 - 0.15), m: "glow" }] : []),
    { d: tube([[-guard, -2.5, 0], [-guard * 0.45, 1, 0], [guard * 0.45, 1, 0], [guard, -2.5, 0]], [2.5, 3.1, 3.1, 2.5]), m: "gold", k: 0.8 },
    { d: mirrorX(sphere(guard, -3, 0, 3.4)), m: "gold", k: 0.5 },
    { d: (x, y, z) => cylinderY(0, -11, 0, 2.9, 9, 0.7)(x, y, z) + Math.sin(y * 2.2 + Math.atan2(z, x) * 2) * 0.28, m: "leather" },
    { d: sphere(0, -23, 0, 4.8), m: "gold", k: 0.6 },
    { d: sphere(0, -23, 3.8, 1.9), m: "gem" },
  ];
}

/** Heater shield outline (2D), width w, flat top at `top`, point at `bottom`. */
function heater(w, top, bottom) {
  const midY = top - (top - bottom) * 0.38;
  const R = (top - bottom) * 0.9;
  return (x, y) => {
    const ax = Math.abs(x);
    const side = ax - w;
    const topEdge = y - top;
    // lower half: two arcs meeting at the point
    const arc = y < midY ? Math.hypot(ax + R - w, y - midY) - R : -1e9;
    return Math.max(side, topEdge, arc, bottom - y);
  };
}

/** A hooded, robed figure (mage / healer / assassin base). */
function hoodedFigure({ m = "robe", width = 40, hoodY = 8, peak = true, arms = true } = {}) {
  const w = width / 40;
  return [
    // torso: chest narrowing to the waist, then the robe flaring out below
    { d: folds(capsule(0, -100, -2, 0, -40, 0, 34 * w, 22 * w), 1.2, 11), m },
    { d: ellipsoid(0, -38, 2, 25 * w, 19, 15), m, k: 8 },
    // broad shoulders and a mantle draped from the hood
    { d: ellipsoid(0, -22, -2, 31 * w, 10, 16), m, k: 9 },
    { d: folds(capsule(0, hoodY, -6, 0, -24, -6, 15, 24 * w), 0.9, 7), m, k: 6 },
    // sleeved arms hanging at the sides, widening at the cuffs
    ...(arms ? [{ d: mirrorX(tube([[26 * w, -24, 0], [31 * w, -44, 5], [32 * w, -64, 11]], [8, 8.5, 11.5], 2)), m, k: 4 }] : []),
    // the hood
    { d: rough(ellipsoid(0, hoodY, 0, 18, 22, 19), 0.35, 3), m, k: 5 },
    ...(peak ? [{ d: capsule(0, hoodY + 14, -5, 0, hoodY + 25, -15, 7, 1), m, k: 5 }] : []),
    // the face opening: a deep hollow, lit only by the eyes inside it
    { d: ellipsoid(0, hoodY - 5, 15, 11.5, 14.5, 15), sub: true, k: 2.5 },
    { d: ellipsoid(0, hoodY - 6, -4, 9, 11, 6), m: "cloth" },
  ];
}

// ---- models -------------------------------------------------------------------

export const MODELS = {
  // ---------------------------------------------------------------- characters
  warrior: () => ({
    parts: [
      // broad chest tapering to the waist, with a centre ridge
      { d: rough(ellipsoid(0, -56, 2, 34, 28, 20), 0.04, 3), m: "steel" },
      { d: ellipsoid(0, -84, 0, 30, 20, 18), m: "darksteel", k: 6 },
      { d: box(0, -54, 21, 1.4, 20, 2, 1.2), m: "steel", k: 3 },
      { d: mirrorX(ellipsoid(14, -52, 15, 13, 14, 6)), m: "steel", k: 5 },
      // pauldrons: a sloped shoulder plate with two lames tucked beneath
      { d: mirrorX(rotateZ(-0.5, ellipsoid(37, -34, -2, 15, 9, 15), 37, -34)), m: "steel", k: 4 },
      { d: mirrorX(rotateZ(-0.5, ellipsoid(40, -41, -1, 12.5, 5, 13), 40, -41)), m: "steel", k: 0.6 },
      { d: mirrorX(rotateZ(-0.5, ellipsoid(42, -47, 0, 10.5, 4.4, 11), 42, -47)), m: "darksteel", k: 0.6 },
      { d: mirrorX(sphere(36, -28, 11, 1.6)), m: "gold" },
      // upper arms
      { d: mirrorX(capsule(44, -48, -2, 48, -82, 2, 10, 9)), m: "darksteel", k: 4 },
      // gorget and a smaller helm
      { d: cylinderY(0, -27, 0, 11, 6, 3), m: "darksteel", k: 3 },
      ...greatHelm(-3, 16, { crest: true }),
      { d: rough(tube([[0, 16, -3], [-3, 26, -10], [-11, 32, -20], [-22, 30, -28], [-31, 22, -30]], [3, 5, 5.5, 4, 1.4], 2.5), 0.6, 1.6), m: "dyed" },
      // cape hanging behind the shoulders
      { d: folds(rough(capsule(0, -42, -24, 0, -100, -28, 26, 40), 0.4, 3), 1.6, 8), m: "dyed", k: 3 },
      // heater shield on the left arm
      { d: translate(-30, -56, 26, rotateY(0.45, plate(heater(18, 22, -30), 1.6, (x) => -(x * x) * 0.012))), m: "darksteel" },
      { d: translate(-30, -56, 26, rotateY(0.45, plate((x, y) => Math.max(heater(18, 22, -30)(x, y), -heater(18, 22, -30)(x, y) - 2.6), 2.2, (x) => -(x * x) * 0.012))), m: "steel" },
      { d: translate(-30, -56, 28, rotateY(0.45, torusZ(0, 2, 0, 7, 1.3))), m: "glow" },
      { d: translate(-30, -56, 28, rotateY(0.45, sphere(0, 2, 0, 3.4))), m: "gold" },
      // sword hilt over the right shoulder
      { d: capsule(26, -26, -14, 36, 10, -20, 2.3), m: "leather" },
      { d: capsule(28, -5, -18, 43, 1, -22, 2, 1.6), m: "gold" },
      { d: sphere(24, -30, -13, 3.2), m: "gold" },
    ],
    frame: { cy: -5 },
  }),

  mage: () => ({
    parts: [
      ...hoodedFigure({ m: "robe" }),
      { d: mirrorX(ellipsoid(4.2, 2.5, 3, 2.1, 1, 1.2)), m: "glow" },
      { d: capsule(0, -95, 25, 0, -24, 17, 1.1), m: "gold", k: 1 },
      // staff with a crystal head
      { d: rough(capsule(36, -80, 8, 42, 40, 2, 2.4, 1.9), 0.3, 2), m: "wood" },
      { d: ellipsoid(35, -18, 10, 8, 10, 8), m: "robe", k: 5 },
      { d: octa(42, 50, 2, 6, 11, 6), m: "crystal" },
      { d: repeatAround(3, tube([[3, 38, 0], [7, 44, 0], [6.5, 52, 0], [3, 57, 0]], [1.4, 1.2, 0.9, 0.4]), 42, 2), m: "gold" },
    ],
    view: { yaw: 0.22 },
  }),

  assassin: () => ({
    parts: [
      ...hoodedFigure({ m: "cloth", width: 32, hoodY: 6, peak: false }),
      { d: ellipsoid(0, -1, 11, 11, 7, 7), m: "darksteel" },
      { d: mirrorX(capsule(2.5, 6, 13, 8, 7.5, 11.5, 0.8)), m: "glow" },
      { d: rough(tube([[6, -20, 10], [20, -17, 4], [34, -16, -6], [50, -22, -12]], [4, 4, 3, 1]), 0.6, 2), m: "banner" },
      // crossed daggers
      ...each(
        [
          { d: flatZ(capsule(0, 2, 0, 0, 34, 0, 3.4, 0.3), 4), m: "steel" },
          { d: capsule(-7, 0, 0, 7, 0, 0, 1.5), m: "gold" },
          { d: capsule(0, 0, 0, 0, -9, 0, 1.8), m: "leather" },
        ],
        (f) => translate(-8, -48, 24, rotateZ(-0.75, f))
      ),
      ...each(
        [
          { d: flatZ(capsule(0, 2, 0, 0, 34, 0, 3.4, 0.3), 4), m: "steel" },
          { d: capsule(-7, 0, 0, 7, 0, 0, 1.5), m: "gold" },
          { d: capsule(0, 0, 0, 0, -9, 0, 1.8), m: "leather" },
        ],
        (f) => translate(8, -48, 26, rotateZ(0.75, f))
      ),
    ],
  }),

  guardian: () => ({
    parts: [
      { d: mirrorX(ellipsoid(30, 2, -10, 15, 10, 13)), m: "steel", k: 3 },
      ...greatHelm(36, 15),
      { d: mirrorX(tube([[12, 48, 0], [22, 55, 2], [27, 66, 2]], [4.5, 3, 0.4], 1)), m: "horn" },
      { d: rough(capsule(38, -78, -8, 40, 62, -10, 2, 1.8), 0.25, 2), m: "wood" },
      { d: flatZ(capsule(40, 60, -10, 41, 80, -10, 4.2, 0.3), 3.5), m: "steel" },
      // tower shield
      { d: translate(0, -14, 20, plate(heater(28, 34, -64), 2.6, (x) => -(x * x) * 0.009)), m: "darksteel" },
      { d: translate(0, -14, 21.5, plate((x, y) => Math.max(heater(28, 34, -64)(x, y), -heater(28, 34, -64)(x, y) - 3.2), 2.8, (x) => -(x * x) * 0.009)), m: "steel" },
      { d: translate(0, -10, 24, torusZ(0, 0, 0, 13, 1.4)), m: "glow" },
      { d: translate(0, -10, 23, sphere(0, 0, 0, 6)), m: "gold" },
      { d: translate(0, -14, 23, mirrorX((x, y, z) => Math.min(sphere(22, 26, 0, 1.6)(x, y, z), sphere(14, -42, 0, 1.6)(x, y, z)))), m: "gold" },
    ],
    view: { yaw: 0.12 },
  }),

  healer: () => ({
    parts: [
      ...hoodedFigure({ m: "robe", hoodY: 4, peak: false, arms: false }),
      { d: mirrorX(ellipsoid(4.2, -1.5, 3, 2, 0.9, 1.2)), m: "glow" },
      { d: capsule(0, -95, 25, 0, -26, 17, 1.2), m: "gold", k: 1 },
      { d: mirrorX(tube([[20, -24, 2], [32, -10, 5], [40, 8, 7], [42, 20, 7]], [8, 7, 5.5, 4.8], 2)), m: "robe", k: 5 },
      { d: mirrorX(sphere(42, 23, 7, 3.6)), m: "skin", k: 1 },
      { d: mirrorX(sphere(43, 31, 7, 5.5)), m: "glow" },
      { d: rotateX(0.35, torusY(0, 36, 0, 13, 1.1), 36), m: "glow" },
    ],
  }),

  beast: () => ({
    parts: [
      // chest and shoulders, cropped by the frame
      { d: rough(ellipsoid(0, -58, -14, 40, 34, 26), 1, 2.2), m: "fur" },
      { d: rough(capsule(0, -36, -10, 0, -4, -4, 17, 14), 0.9, 2.2), m: "fur", k: 10 },
      { d: rough(ellipsoid(0, 8, 0, 19, 17, 21), 0.6, 2), m: "fur", k: 8 },
      { d: rough(capsule(0, 3, 10, 0, -3, 40, 11, 6), 0.4, 1.8), m: "fur", k: 6 },
      { d: rough(capsule(0, -8, 8, 0, -13, 33, 8.5, 4), 0.4, 1.8), m: "fur", k: 3 },
      { d: box(0, -6.5, 30, 6, 2, 12, 1.5), sub: true, k: 1.5 },
      { d: sphere(0, -1, 42, 3.6), m: "cloth" },
      { d: mirrorX((x, y, z) => Math.min(spike(4.5, -5, 34, 4.2, -10, 35, 1.4)(x, y, z), spike(4.8, -6, 26, 4.5, -11, 27, 1.2)(x, y, z), spike(5, -9, 30, 5, -4, 31, 1.1)(x, y, z))), m: "bone" },
      { d: mirrorX(rough(tube([[9, 18, -4], [14, 30, -6], [17, 42, -8]], [7, 4, 0.6]), 0.3, 1.5)), m: "fur", k: 3 },
      { d: mirrorX(ellipsoid(9, 14, 16, 5, 2.2, 3)), m: "fur", k: 2 },
      { d: mirrorX(sphere(8.5, 11.5, 17, 2.1)), m: "glow" },
    ],
    view: { yaw: 0.65, pitch: -0.08 },
  }),

  dragon: () => {
    const wingShape = poly2([[8, -14], [30, 8], [52, 30], [62, 54], [68, 20], [72, -4], [60, -12], [52, -28], [38, -26], [26, -34]]);
    return {
      parts: [
        { d: rough(ellipsoid(0, -66, -14, 28, 26, 20), 0.5, 2), m: "scale" },
        { d: rough(tube([[0, -70, -10], [0, -44, -4], [1, -18, 2], [2, 2, 6]], [17, 14, 12, 11], 3), 0.4, 1.6), m: "scale", k: 4 },
        { d: rough(ellipsoid(2, 12, 8, 15, 13, 17), 0.3, 1.6), m: "scale", k: 6 },
        { d: mirrorX(ellipsoid(8, 18, 14, 6, 3.5, 9)), m: "scale", k: 3 },
        { d: capsule(2, 11, 16, 2, 6, 42, 10, 6), m: "scale", k: 5 },
        { d: capsule(2, 1, 12, 2, -4, 38, 7.5, 4), m: "scale", k: 3 },
        { d: box(2, 1.5, 34, 6, 1.4, 12, 1), sub: true, k: 1 },
        { d: mirrorX((x, y, z) => Math.min(spike(6, 4, 39, 5.8, -1, 39, 1.2)(x, y, z), spike(6.5, 4, 32, 6.2, -1.5, 32, 1.2)(x, y, z), spike(6.5, -2, 30, 6.2, 3, 30, 1)(x, y, z))), m: "bone" },
        { d: mirrorX(sphere(4.5, 8, 44, 1.4)), sub: true, k: 0.5 },
        { d: mirrorX(tube([[8, 20, 2], [16, 30, -6], [21, 42, -14], [22, 52, -22]], [4.4, 3.2, 2, 0.3])), m: "horn" },
        { d: mirrorX(tube([[13, 10, 0], [22, 12, -6], [28, 10, -12]], [2.4, 1.6, 0.3])), m: "horn" },
        { d: mirrorX(ellipsoid(9.5, 15, 20, 2.6, 1.6, 2)), m: "glow" },
        // spine ridge
        { d: (x, y, z) => Math.min(...[-56, -42, -28, -14, 0].map((yy, i) => spike(0, yy, -12 + i * 2, 0, yy + 3, -20 + i * 2, 2.4)(x, y, z))), m: "horn", k: 1 },
        // wings: bones and membrane
        { d: mirrorX(tube([[8, -14, -10], [30, 8, -16], [52, 30, -14], [62, 54, -10]], [5, 3.6, 2.4, 0.8])), m: "scale" },
        { d: mirrorX((x, y, z) => Math.min(capsule(52, 30, -14, 70, 20, -12, 1.8, 0.5)(x, y, z), capsule(52, 30, -14, 72, -4, -12, 1.6, 0.5)(x, y, z), capsule(52, 30, -14, 54, -28, -12, 1.4, 0.4)(x, y, z))), m: "scale" },
        { d: mirrorX(plate(wingShape, 0.7, (x, y) => -14 + Math.sin(x * 0.12) * 3 - Math.max(0, 20 - y) * 0.05)), m: "scale" },
      ],
      view: { yaw: 0.12, pitch: -0.05 },
    };
  },

  // ---------------------------------------------------------------- weapons & armour
  blade: () => ({
    parts: each(swordParts({ length: 80, width: 8, guard: 17, runes: false }), (f) => translate(-6, -28, 0, rotateZ(0.42, f))),
    view: { yaw: -0.35, pitch: -0.12 },
  }),

  sword: () => ({
    parts: each(swordParts({ length: 96 }), (f) => translate(4, -34, 0, rotateZ(-0.5, f))),
    view: { yaw: 0.35, pitch: -0.1 },
  }),

  armour: () => ({
    parts: [
      { d: rough(ellipsoid(0, -2, 0, 31, 40, 20), 0.04, 3), m: "steel" },
      { d: cylinderY(0, 40, 0, 12, 12, 2), sub: true, k: 3 },
      { d: mirrorX(ellipsoid(30, 16, 0, 9, 14, 16)), sub: true, k: 3 },
      { d: box(0, 2, 19, 1.2, 30, 2, 1), m: "steel", k: 2 },
      // overlapping waist lames that follow the oval torso
      { d: (x, y, z) => ellipsoid(0, -37, 0, 30, 5, 20.5)(x, y, z), m: "steel", k: 1.2 },
      { d: (x, y, z) => ellipsoid(0, -45, 0, 28.5, 5, 19.5)(x, y, z), m: "steel", k: 1 },
      { d: (x, y, z) => ellipsoid(0, -53, 0, 27, 5, 18.5)(x, y, z), m: "darksteel", k: 1 },
      { d: mirrorX(ellipsoid(31, 28, 0, 15, 10, 14)), m: "steel", k: 3 },
      { d: mirrorX(ellipsoid(34, 21, 1, 13, 5, 12)), m: "steel", k: 1 },
      { d: torusY(0, 31, 0, 13, 2.2), m: "gold" },
      { d: sphere(0, 12, 19, 3.4), m: "gem" },
      { d: torusZ(0, 12, 19, 4.4, 1), m: "gold" },
      { d: mirrorX((x, y, z) => Math.min(...[-20, -6, 8, 22].map((yy) => sphere(20, yy, 13, 1.4)(x, y, z)))), m: "gold" },
      { d: capsule(0, -56, -4, 0, -78, -4, 3), m: "wood" },
    ],
  }),

  helmet: () => ({
    parts: [
      ...greatHelm(4, 30, { crest: true }),
      { d: torusY(0, -30, 0, 26, 6), m: "darksteel", k: 3 },
      { d: mirrorX(tube([[23, 20, 0], [38, 30, 3], [50, 46, 5], [53, 62, 2], [48, 70, 0]], [8, 6.5, 4.5, 2.4, 0.4], 1)), m: "horn" },
    ],
    frame: { cy: 0 },
  }),

  shield: () => ({
    parts: [
      { d: plate(heater(36, 46, -62), 3, (x) => -(x * x) * 0.008), m: "darksteel" },
      { d: plate((x, y) => Math.max(heater(36, 46, -62)(x, y), -heater(36, 46, -62)(x, y) - 4), 3.6, (x) => -(x * x) * 0.008), m: "steel" },
      // emblem: a raised boss in a glowing ring, and studs
      { d: translate(0, 4, 3, torusZ(0, 0, 0, 16, 1.6)), m: "glow" },
      { d: rough(sphere(0, 4, -3, 11), 0.05, 2), m: "gold", k: 2 },
      { d: mirrorX((x, y, z) => Math.min(...[[30, 38], [33, 10], [26, -22], [14, -46]].map(([sx, sy]) => sphere(sx, sy, 2 - sx * sx * 0.008, 1.9)(x, y, z)))), m: "gold" },
    ],
    view: { yaw: 0.25 },
  }),

  ring: () => ({
    parts: each(
      [
        { d: torusZ(0, 0, 0, 26, 5.5), m: "gold" },
        { d: torusZ(0, 0, 0, 26, 4.6), sub: true, clip: false, k: 0 },
        { d: box(0, 30, 0, 9, 5, 7, 2), m: "gold", k: 3 },
        { d: octa(0, 39, 0, 9.5, 10, 9.5), m: "gem" },
        { d: repeatAround(4, capsule(7, 32, 0, 6, 42, 0, 1.3, 0.6), 0, 0), m: "gold" },
      ].filter((p) => !p.sub),
      (f) => translate(0, -6, 0, rotateX(0.45, f))
    ),
  }),

  orb: () => ({
    parts: [
      { d: sphere(0, 12, 0, 28), m: "crystal" },
      { d: rotateX(1.1, torusY(0, 0, 0, 28.3, 0.6), 12), m: "glow" },
      { d: rotateZ(0.6, rotateX(0.3, torusY(0, 0, 0, 28.3, 0.5), 12)), m: "glow" },
      { d: repeatAround(4, tube([[5, -26, 0], [15, -19, 0], [24, -7, 0], [24, 5, 0], [18, 14, 0]], [3.6, 3.1, 2.5, 1.8, 0.6])), m: "gold", k: 1 },
      { d: cylinderY(0, -29, 0, 13, 4, 1.8), m: "gold", k: 2 },
      { d: cylinderY(0, -37, 0, 19, 3.5, 1.8), m: "darksteel", k: 1 },
    ],
  }),

  crystal: () => ({
    parts: [
      { d: rotateZ(0.08, octa(0, 8, 0, 13, 46, 13)), m: "crystal" },
      { d: rotateZ(0.55, octa(-18, -22, 4, 8, 26, 8), -18, -22), m: "crystal" },
      { d: rotateZ(-0.6, octa(19, -24, 2, 7, 22, 7), 19, -24), m: "crystal" },
      { d: rotateZ(-0.2, octa(8, -32, 10, 5, 14, 5), 8, -32), m: "crystal" },
      { d: rough(ellipsoid(0, -44, 0, 34, 12, 24), 1.4, 3), m: "stone", k: 3 },
    ],
  }),

  chalice: () => ({
    parts: [
      { d: cylinderY(0, -46, 0, 19, 2.2, 1.1), m: "gold" },
      { d: lathe(0, 0, (r, y) => Math.max(r - (17 - (y + 44) * 0.75), y + 44, -(y + 44) - 0.1 - 0) ), m: "gold", k: 1.5 },
      { d: lathe(0, 0, (r, y) => Math.max(r - Math.max(3.4, 15 - (y + 44) * 1.1), y + 30, -(y + 44))), m: "gold", k: 2 },
      { d: capsule(0, -42, 0, 0, -6, 0, 4, 3), m: "gold", k: 3 },
      { d: sphere(0, -22, 0, 5.6), m: "gold", k: 1.5 },
      // the bowl: a hemispherical shell open at the top
      { d: (x, y, z) => Math.max(Math.abs(Math.hypot(x, (y - 16) * 1.05, z) - 24) - 1.8, y - 16), m: "gold", k: 2 },
      { d: torusY(0, 16, 0, 24, 2.2), m: "gold" },
      { d: cylinderY(0, 12, 0, 22.6, 0.6), m: "glow" },
      { d: repeatAround(4, sphere(22.5, 2, 0, 2.6)), m: "gem" },
    ],
    view: { pitch: -0.3 },
  }),

  rally: () => {
    const flag = poly2([[-24, 46], [30, 46], [30, -12], [3, 4], [-24, -12]]);
    return {
      parts: [
        { d: rough(capsule(-26, -80, 0, -26, 54, 0, 2.4, 2), 0.2, 2), m: "wood" },
        { d: flatZ(capsule(-26, 54, 0, -26, 70, 0, 4.4, 0.3), 3), m: "steel" },
        { d: capsule(-30, 48, 0, 34, 48, 0, 1.8), m: "wood" },
        { d: mirrorX(sphere(34, 48, 0, 2.6), ), m: "gold" },
        { d: (x, y, z) => plate(flag, 0.9, (fx, fy) => Math.sin(fx * 0.16 + fy * 0.04) * 4 + (46 - fy) * 0.05)(x, y, z) * 0.8, m: "banner" },
        { d: (x, y, z) => Math.max(Math.hypot(x - 3, y - 22) - 9, Math.abs(z - Math.sin(3 * 0.16 + y * 0.04) * 4 - (46 - y) * 0.05) - 1.2), m: "glow" },
      ],
      view: { yaw: 0.3 },
    };
  },

  hex: () => ({
    parts: [
      { d: rough(ellipsoid(0, 14, -2, 21, 20, 21), 0.25, 2), m: "bone" },
      { d: mirrorX(ellipsoid(10, 0, 12, 7, 6, 7)), m: "bone", k: 5 },
      { d: rough(capsule(0, -8, 4, 0, -10, 14, 11, 9), 0.2, 2), m: "bone", k: 5 },
      { d: mirrorX(sphere(7.5, 6, 18, 5.6)), sub: true, k: 2 },
      { d: (x, y, z) => ellipsoid(0, -2, 20, 2.4, 3.6, 4)(x, y, z), sub: true, k: 1 },
      { d: mirrorX(sphere(7.5, 6, 13.5, 3.2)), m: "glow" },
      { d: (x, y, z) => Math.min(...[-6, -2, 2, 6].map((tx) => box(tx, -14, 19 - Math.abs(tx) * 0.25, 1.4, 2.6, 1.4, 0.5)(x, y, z))), m: "bone" },
      { d: box(0, -12.5, 20, 9, 0.8, 3), sub: true },
      { d: mirrorX(tube([[17, 20, -4], [30, 26, -8], [38, 16, -6], [36, 4, 0], [28, 2, 4]], [6, 5, 4, 2.6, 0.6], 2)), m: "horn" },
      { d: rotateX(0.15, torusZ(0, 8, -24, 40, 0.9)), m: "glow" },
    ],
    frame: { cy: 0 },
  }),

  chains: () => {
    const chain = (angle, offset) =>
      each(
        Array.from({ length: 7 }, (_, i) => ({
          d: (x, y, z) => {
            const ly = y - (i - 3) * 15;
            // alternate links turn 90° around the chain's axis
            return i % 2 ? link(5, 5.5, 1.7)(z, ly, x) : link(5, 5.5, 1.7)(x, ly, z);
          },
          m: "darksteel",
        })),
        (f) => translate(0, offset, 0, rotateZ(angle, f))
      );
    return {
      parts: [
        ...chain(0.78, 0),
        ...chain(-0.78, 0),
        { d: box(0, -4, 8, 12, 11, 5, 2.5), m: "steel" },
        { d: torusZ(0, 7, 8, 7.5, 2), m: "steel" },
        { d: box(0, 3.5, 8, 7.5, 3.5, 6), sub: true },
        { d: ellipsoid(0, -4, 13, 1.8, 3.2, 2), m: "glow" },
      ],
    };
  },

  portal: () => ({
    parts: [
      { d: rough(torusZ(0, 6, 0, 38, 8), 1.2, 3), m: "stone" },
      { d: (x, y, z) => Math.max(Math.hypot(x, y - 6) - 33, Math.abs(z + 1) - 0.6), m: "glow" },
      { d: (x, y, z) => Math.min(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return box(Math.cos(a) * 38, 6 + Math.sin(a) * 38, 6.5, 2.4, 2.4, 1.2, 0.6)(x, y, z);
      })), m: "glow" },
      { d: rough(box(0, -44, 0, 44, 6, 14, 3), 1, 3), m: "stone", k: 4 },
      { d: mirrorX(rough(box(34, -32, 0, 9, 10, 12, 3), 0.8, 3)), m: "stone", k: 3 },
    ],
    view: { yaw: 0.25 },
    frame: { cy: 0 },
  }),

  mirror: () => ({
    parts: [
      { d: (x, y, z) => torusZ(0, 0, 0, 26, 4)(x, y * 0.75 - 8 * 0.75, z), m: "gold" },
      { d: (x, y, z) => Math.max(Math.hypot(x, (y - 8) * 0.75) - 26, Math.abs(z + 0.5) - 1.2), m: "glass" },
      { d: tube([[0, 44, 0], [0, 52, 0], [0, 58, 0]], [5, 3, 0.6]), m: "gold" },
      { d: mirrorX(tube([[6, 46, 0], [14, 50, 0], [18, 46, 0], [15, 42, 0]], [2, 1.8, 1.4, 0.6])), m: "gold" },
      { d: tube([[0, -27, 0], [0, -36, 0], [0, -44, 0]], [5, 3.4, 4]), m: "gold", k: 2 },
      { d: mirrorX(tube([[2, -44, 0], [14, -48, 4], [22, -52, 6]], [3, 2.2, 1.4])), m: "gold", k: 2 },
      { d: sphere(0, 46, 3, 3), m: "gem" },
    ],
    view: { yaw: 0.35 },
  }),

  // ---------------------------------------------------------------- traps & magic
  spikes: () => ({
    parts: [
      { d: rough(cylinderY(0, -40, 0, 46, 6, 4), 1.2, 3), m: "stone" },
      { d: cylinderY(0, -34, 0, 38, 2, 1), sub: true, k: 2 },
      { d: (x, y, z) => Math.min(...[[0, 0, 62], [-18, 6, 46], [18, -4, 50], [-30, -10, 34], [30, 8, 36], [-8, -16, 40], [10, 16, 42], [-22, 18, 30], [24, -18, 30]].map(([sx, sz, h]) => capsule(sx, -36, sz, sx * 1.06, -36 + h, sz, 3.6 + h * 0.03, 0.15)(x, y, z))), m: "steel" },
      { d: (x, y, z) => Math.max(cylinderY(0, -36, 0, 36, 0.8)(x, y, z), -0.1), m: "glow" },
    ],
    view: { pitch: -0.32 },
    frame: { cy: 0 },
  }),

  runeCircle: () => ({
    parts: [
      { d: rough(cylinderY(0, -30, 0, 46, 3.5, 2), 0.8, 3), m: "stone" },
      { d: torusY(0, -26.5, 0, 34, 1.8), sub: true, k: 0.5 },
      { d: torusY(0, -27.5, 0, 34, 1.3), m: "glow" },
      { d: torusY(0, -27.5, 0, 22, 0.8), m: "glow" },
      { d: repeatAround(6, rough(box(40, -18, 0, 3.6, 9, 3, 1.2), 0.5, 2)), m: "stone" },
      { d: repeatAround(6, box(40, -16, 3.2, 1.2, 3.5, 0.4)), m: "glow" },
      { d: rotateZ(0.12, octa(0, 18, 0, 8, 24, 8)), m: "crystal" },
    ],
    view: { pitch: -0.35 },
    frame: { cy: 0 },
  }),

  roots: () => ({
    parts: [
      { d: rough(ellipsoid(0, -48, 0, 46, 12, 30), 1.5, 3), m: "stone" },
      { d: rough(tube([[-8, -44, 0], [-14, -18, 4], [-6, 8, 0], [-18, 30, -4], [-12, 52, -2]], [9, 7, 5.5, 3.6, 0.6], 3), 0.9, 2), m: "wood", k: 4 },
      { d: rough(tube([[10, -44, 4], [20, -20, 8], [12, 0, 4], [26, 22, 2], [22, 40, 0]], [8, 6.5, 5, 3, 0.5], 3), 0.9, 2), m: "wood", k: 4 },
      { d: rough(tube([[0, -44, -8], [2, -24, -10], [-4, -8, -12], [6, 10, -14]], [6, 4.5, 3, 0.5], 2), 0.7, 2), m: "wood", k: 3 },
      { d: rough(tube([[-28, -46, 6], [-40, -38, 12], [-50, -42, 16]], [5, 3, 0.6]), 0.5, 2), m: "wood", k: 3 },
      { d: rough(tube([[28, -46, 4], [42, -40, 8], [52, -46, 12]], [5, 3, 0.6]), 0.5, 2), m: "wood", k: 3 },
      { d: (x, y, z) => Math.min(sphere(-12, 34, 6, 2)(x, y, z), sphere(18, 26, 8, 1.6)(x, y, z), sphere(2, 46, 4, 1.4)(x, y, z), sphere(-24, 12, 8, 1.4)(x, y, z)), m: "glow" },
    ],
  }),

  dome: () => ({
    parts: [
      { d: rough(cylinderY(0, -40, 0, 40, 6, 3), 0.6, 3), m: "stone" },
      { d: cylinderY(0, -32, 0, 34, 2.5, 1), m: "gold", k: 1 },
      { d: (x, y, z) => Math.max(Math.abs(Math.hypot(x, y + 30, z) - 32) - 0.8, -(y + 30)), m: "glass" },
      { d: (x, y, z) => Math.max(Math.abs(Math.hypot(x, y + 30, z) - 32) - 1.2, -(y + 30), Math.abs(Math.sin(Math.atan2(z, x) * 6)) * 32 - 1.2), m: "gold" },
      { d: octa(0, -8, 0, 7, 16, 7), m: "crystal" },
      { d: cylinderY(0, -27, 0, 8, 2, 1), m: "gold" },
    ],
    view: { pitch: -0.18 },
  }),
};

export const MODEL_IDS = Object.keys(MODELS);
