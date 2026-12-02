// Tiny signed-distance-field toolkit for modelling card subjects.
// Every shape is a function (x, y, z) → distance to its surface; shapes are
// combined with (smooth) unions and subtractions into a scene of parts.
// Units match the card artwork: the rendered frame is 140 units wide,
// y points up, and the camera looks down −z.

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
const len2 = (x, y) => Math.sqrt(x * x + y * y);
const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

/** Polynomial smooth minimum: blends two surfaces over a radius k. */
export function smin(a, b, k) {
  if (k <= 0) return Math.min(a, b);
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return mix(b, a, h) - k * h * (1 - h);
}
export const smax = (a, b, k) => -smin(-a, -b, k);

// ---- primitives -------------------------------------------------------------

export const sphere = (cx, cy, cz, r) => (x, y, z) => len3(x - cx, y - cy, z - cz) - r;

export function ellipsoid(cx, cy, cz, rx, ry, rz) {
  return (x, y, z) => {
    const px = (x - cx) / rx;
    const py = (y - cy) / ry;
    const pz = (z - cz) / rz;
    const k0 = len3(px, py, pz);
    const k1 = len3(px / rx, py / ry, pz / rz);
    return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
  };
}

/** Box with half-extents (bx, by, bz) and rounded edges r. */
export function box(cx, cy, cz, bx, by, bz, r = 0) {
  return (x, y, z) => {
    const qx = Math.abs(x - cx) - bx + r;
    const qy = Math.abs(y - cy) - by + r;
    const qz = Math.abs(z - cz) - bz + r;
    return len3(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
}

/** Capsule from a to b whose radius tapers from ra to rb. */
export function capsule(ax, ay, az, bx, by, bz, ra, rb = ra) {
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const l2 = bax * bax + bay * bay + baz * baz || 1e-9;
  return (x, y, z) => {
    const pax = x - ax;
    const pay = y - ay;
    const paz = z - az;
    const h = clamp((pax * bax + pay * bay + paz * baz) / l2, 0, 1);
    return len3(pax - bax * h, pay - bay * h, paz - baz * h) - mix(ra, rb, h);
  };
}

/** Chain of capsules through points [[x,y,z], …] with radii [r0, r1, …]. */
export function tube(points, radii, k = 0.6) {
  const segs = [];
  for (let i = 0; i < points.length - 1; i++) segs.push(capsule(...points[i], ...points[i + 1], radii[i], radii[i + 1]));
  return (x, y, z) => {
    let d = segs[0](x, y, z);
    for (let i = 1; i < segs.length; i++) d = smin(d, segs[i](x, y, z), k);
    return d;
  };
}

/** Torus around the y axis (ring radius R, tube radius r). */
export const torusY = (cx, cy, cz, R, r) => (x, y, z) => len2(len2(x - cx, z - cz) - R, y - cy) - r;
/** Torus facing the camera (around the z axis). */
export const torusZ = (cx, cy, cz, R, r) => (x, y, z) => len2(len2(x - cx, y - cy) - R, z - cz) - r;

/** Vertical capped cylinder. */
export function cylinderY(cx, cy, cz, r, h, round = 0) {
  return (x, y, z) => {
    const dx = len2(x - cx, z - cz) - r + round;
    const dy = Math.abs(y - cy) - h + round;
    return Math.min(Math.max(dx, dy), 0) + len2(Math.max(dx, 0), Math.max(dy, 0)) - round;
  };
}

/** Solid of revolution around a vertical axis from a 2D profile (r, y) → distance. */
export const lathe = (cx, cz, profile) => (x, y, z) => profile(len2(x - cx, z - cz), y);

/** Distance to a 2D segment (for lathe profiles). */
export function seg2(px, py, ax, ay, bx, by) {
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp(((px - ax) * bax + (py - ay) * bay) / (bax * bax + bay * bay || 1e-9), 0, 1);
  return len2(px - ax - bax * h, py - ay - bay * h);
}

/** Cone pointing up from a base at (cx, cy, cz) with radius r and height h. */
export function coneY(cx, cy, cz, r, h) {
  const sl = len2(r, h);
  return (x, y, z) => {
    const q = len2(x - cx, z - cz);
    const py = y - cy;
    // distance to the slanted side, capped at the base
    const side = (q * h + (py - h) * r) / sl;
    return Math.max(side, -py);
  };
}

/** Pointed spike from base (ax,ay,az) to tip (bx,by,bz). */
export const spike = (ax, ay, az, bx, by, bz, r) => capsule(ax, ay, az, bx, by, bz, r, 0.05);

// ---- transforms -----------------------------------------------------------

export const translate = (dx, dy, dz, f) => (x, y, z) => f(x - dx, y - dy, z - dz);
export function rotateZ(a, f, cx = 0, cy = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (x, y, z) => {
    const px = x - cx;
    const py = y - cy;
    return f(cx + px * c + py * s, cy - px * s + py * c, z);
  };
}
export function rotateY(a, f, cx = 0, cz = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (x, y, z) => {
    const px = x - cx;
    const pz = z - cz;
    return f(cx + px * c - pz * s, y, cz + px * s + pz * c);
  };
}
export function rotateX(a, f, cy = 0, cz = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (x, y, z) => {
    const py = y - cy;
    const pz = z - cz;
    return f(x, cy + py * c + pz * s, cz - py * s + pz * c);
  };
}
/** Mirror across x = 0 (model one side, get both). */
export const mirrorX = (f) => (x, y, z) => f(Math.abs(x), y, z);
/** Repeat around the y axis n times (angular repetition). */
export function repeatAround(n, f, cx = 0, cz = 0) {
  const step = (Math.PI * 2) / n;
  return (x, y, z) => {
    const px = x - cx;
    const pz = z - cz;
    let a = Math.atan2(pz, px);
    a = ((a % step) + step * 1.5) % step - step / 2;
    const r = len2(px, pz);
    return f(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
  };
}

// ---- noise (surface detail) ----------------------------------------------

function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth value noise in about [−1, 1]. */
export function noise3(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const xf = x - xi;
  const yf = y - yi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const w = zf * zf * (3 - 2 * zf);
  const c = (i, j, k) => hash3(xi + i, yi + j, zi + k);
  const x00 = mix(c(0, 0, 0), c(1, 0, 0), u);
  const x10 = mix(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = mix(c(0, 0, 1), c(1, 0, 1), u);
  const x11 = mix(c(0, 1, 1), c(1, 1, 1), u);
  return mix(mix(x00, x10, v), mix(x01, x11, v), w) * 2 - 1;
}
export function fbm3(x, y, z, octaves = 3) {
  let s = 0;
  let a = 0.5;
  for (let i = 0; i < octaves; i++) {
    s += noise3(x, y, z) * a;
    x *= 2.03;
    y *= 2.03;
    z *= 2.03;
    a *= 0.5;
  }
  return s;
}
/** Adds surface detail: amp × noise at `scale` (hammered metal, bark, fur…). */
export const rough = (f, amp, scale, octaves = 2) => (x, y, z) => f(x, y, z) + amp * fbm3(x / scale, y / scale, z / scale, octaves);

// ---- more shapes -----------------------------------------------------------

/** Octahedron (gem / crystal), optionally stretched: sx, sy, sz radii. */
export function octa(cx, cy, cz, sx, sy = sx, sz = sx) {
  const k = Math.min(sx, sy, sz);
  return (x, y, z) => (Math.abs(x - cx) / sx + Math.abs(y - cy) / sy + Math.abs(z - cz) / sz - 1) * k * 0.577;
}

/** Signed distance to a 2D polygon [[x, y], …] (negative inside). */
export function poly2(pts) {
  return (px, py) => {
    let d = Infinity;
    let s = 1;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[j];
      const [bx, by] = pts[i];
      const ex = bx - ax;
      const ey = by - ay;
      const wx = px - ax;
      const wy = py - ay;
      const h = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9), 0, 1);
      const dx = wx - ex * h;
      const dy = wy - ey * h;
      d = Math.min(d, dx * dx + dy * dy);
      const c1 = py >= ay;
      const c2 = py < by;
      const c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * Math.sqrt(d);
  };
}

/**
 * Extrudes a 2D shape (x, y) → d into a thin plate of half-thickness t whose
 * mid-surface sits at z = surface(x, y) (bent shields, flags, wings).
 */
export const plate = (shape2, t, surface = () => 0) => (x, y, z) => {
  const d2 = shape2(x, y);
  const dz = Math.abs(z - surface(x, y)) - t;
  return Math.min(Math.max(d2, dz), 0) + Math.hypot(Math.max(d2, 0), Math.max(dz, 0));
};

/** A chain link lying along y (length 2·le), ring radius r1, wire radius r2. */
export const link = (le, r1, r2) => (x, y, z) => {
  const qy = Math.max(Math.abs(y) - le, 0);
  return Math.hypot(Math.hypot(x, qy) - r1, z) - r2;
};
