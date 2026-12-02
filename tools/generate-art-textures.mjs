// Generates the tileable texture assets the card illustrations are built
// from (src/cards/rendering/textures/*.png). Pure Node, no dependencies:
//
//   node tools/generate-art-textures.mjs
//
// Every texture is a 256×256 greyscale PNG that tiles seamlessly. The
// renderer uses them as masks (clouds, fog, water) and as blend overlays
// (grain, canvas, rock), tinting them per element — so a handful of
// generic assets combine into every scene.

import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SIZE = 256;
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "cards", "rendering", "textures");

// ---- PNG (greyscale, 8-bit) --------------------------------------------------

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(values) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // greyscale
  const raw = Buffer.alloc((SIZE + 1) * SIZE);
  for (let y = 0; y < SIZE; y++) {
    raw[y * (SIZE + 1)] = 0; // filter: none
    for (let x = 0; x < SIZE; x++) raw[y * (SIZE + 1) + 1 + x] = Math.max(0, Math.min(255, Math.round(values[y * SIZE + x])));
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

// ---- tileable gradient noise ---------------------------------------------------

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Perlin-style noise on a lattice that wraps every `px` × `py` cells, so it tiles. */
function makeNoise(seed) {
  const r = rng(seed);
  const grads = Array.from({ length: 4096 }, () => {
    const a = r() * Math.PI * 2;
    return [Math.cos(a), Math.sin(a)];
  });
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y, px, py = px) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const wrap = (i, p) => ((i % p) + p) % p;
    const g = (ix, iy) => grads[(Math.imul(wrap(ix, px), 73856093) ^ Math.imul(wrap(iy, py), 19349663)) & 4095];
    const dot = (ix, iy) => {
      const [gx, gy] = g(ix, iy);
      return gx * (x - ix) + gy * (y - iy);
    };
    const u = fade(x - x0);
    const v = fade(y - y0);
    const a = dot(x0, y0) + u * (dot(x0 + 1, y0) - dot(x0, y0));
    const b = dot(x0, y0 + 1) + u * (dot(x0 + 1, y0 + 1) - dot(x0, y0 + 1));
    return a + v * (b - a); // about −0.7…0.7
  };
}

/** Fractal noise: `octaves` layers, base lattice `freq` cells across (and an x/y stretch). */
function fbm(noise, x, y, { freq = 4, octaves = 5, gain = 0.5, stretchX = 1, stretchY = 1, ridged = false }) {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    const fx = freq * stretchX * 2 ** o;
    const fy = freq * stretchY * 2 ** o;
    let n = noise((x / SIZE) * fx, (y / SIZE) * fy, fx, fy);
    if (ridged) n = 1 - Math.abs(n) * 1.6;
    sum += n * amp;
    norm += amp;
    amp *= gain;
  }
  return sum / norm;
}

function normalise(values, lo = 0, hi = 255) {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return values.map((v) => lo + ((v - min) / (max - min || 1)) * (hi - lo));
}

const field = (fn) => Array.from({ length: SIZE * SIZE }, (_, i) => fn(i % SIZE, Math.floor(i / SIZE)));
const smooth = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// ---- the textures ----------------------------------------------------------------

const textures = {
  // Film grain: fine, even noise around mid-grey (neutral under overlay blending).
  grain: () => {
    const r = rng(11);
    return field(() => {
      const g = (r() + r() + r() + r() - 2) * 46;
      return 128 + g;
    });
  },

  // Canvas: a fine weave plus long horizontal brush drags.
  canvas: () => {
    const n = makeNoise(23);
    return normalise(
      field((x, y) => {
        const weave = Math.sin((x / SIZE) * Math.PI * 2 * 48) * Math.sin((y / SIZE) * Math.PI * 2 * 48) * 0.18;
        const brush = fbm(n, x, y, { freq: 2, octaves: 5, stretchX: 1, stretchY: 12 }) * 0.9;
        const blotch = fbm(n, x + 97, y + 31, { freq: 3, octaves: 3 }) * 0.5;
        return weave + brush + blotch;
      }),
      70,
      186
    );
  },

  // Clouds: soft billows with clear gaps (used as a mask: white = cloud).
  clouds: () => {
    const n = makeNoise(37);
    const raw = normalise(field((x, y) => fbm(n, x, y, { freq: 3, octaves: 6, gain: 0.55 })), 0, 1);
    return raw.map((v) => smooth(0.38, 0.85, v) * 255);
  },

  // Fog / smoke: wide, low-contrast horizontal wisps.
  fog: () => {
    const n = makeNoise(41);
    const raw = normalise(field((x, y) => fbm(n, x, y, { freq: 2, octaves: 5, stretchX: 1, stretchY: 3, gain: 0.6 })), 0, 1);
    return raw.map((v) => smooth(0.25, 0.9, v) * 255);
  },

  // Rock: sharp ridges and crevices with faint strata, for mountains and ground.
  rock: () => {
    const n = makeNoise(53);
    const raw = normalise(
      field((x, y) => {
        const ridges = fbm(n, x, y, { freq: 3, octaves: 6, ridged: true, gain: 0.55 });
        const cracks = Math.abs(fbm(n, x + 50, y + 90, { freq: 6, octaves: 3 }));
        const strata = Math.sin((y / SIZE) * Math.PI * 2 * 8 + fbm(n, x, y, { freq: 2, octaves: 3 }) * 8) * 0.08;
        return ridges ** 2 + strata - smooth(0, 0.05, 0.05 - cracks) * 0.5;
      }),
      0,
      1
    );
    return raw.map((v) => 20 + smooth(0.15, 0.95, v) * 225);
  },

  // Water: long, thin ripples (stretched along x) for seas and lakes.
  ripples: () => {
    const n = makeNoise(67);
    const raw = normalise(field((x, y) => fbm(n, x, y, { freq: 2, octaves: 5, stretchX: 1, stretchY: 10, ridged: true })), 0, 1);
    return raw.map((v) => smooth(0.45, 0.95, v) * 255);
  },

  // Foliage: clumpy canopy texture for forests and grass.
  foliage: () => {
    const n = makeNoise(79);
    return normalise(
      field((x, y) => {
        const clumps = fbm(n, x, y, { freq: 8, octaves: 4, gain: 0.55 });
        const leaves = fbm(n, x + 13, y + 7, { freq: 32, octaves: 2 }) * 0.35;
        return clumps + leaves;
      }),
      30,
      230
    );
  },
};

mkdirSync(OUT, { recursive: true });
for (const [name, make] of Object.entries(textures)) {
  const file = join(OUT, `${name}.png`);
  const data = png(make());
  writeFileSync(file, data);
  console.log(`${name}.png  ${(data.length / 1024).toFixed(1)} KB`);
}
