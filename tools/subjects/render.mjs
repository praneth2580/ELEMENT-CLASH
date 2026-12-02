// Ray-marching renderer for card subjects. Renders a scene of SDF parts
// (see sdf.mjs, models.mjs) to two images:
//   <id>.png       RGBA colour, neutral materials, transparent background
//   <id>-glow.png  greyscale: emissive parts and rim light, which the card
//                  tints with its element colour at runtime
//
// Lighting: a warm key light (soft shadows) from the upper left, a cool
// fill, a strong rim light from behind, hemisphere ambient with ambient
// occlusion, and a simple sky gradient for metal reflections.

import { deflateSync } from "node:zlib";
import { smin, smax, clamp, fbm3 } from "./sdf.mjs";

// ---- materials (linear RGB) ------------------------------------------------
// metal: reflects the environment tinted by its colour. rough: 0 mirror – 1 chalk.
// glow: emissive (also goes to the glow pass). tint: share of the colour that
// comes from the element at runtime (cloth banners, crystals).
// vary: how much the colour varies across the surface (patina, grain, weave),
// at `grain` units per noise cell; `streak` stretches the noise along y (wood).
export const MATERIALS = {
  steel: { color: [0.42, 0.44, 0.48], metal: 1, rough: 0.32, vary: 0.22, grain: 6 },
  darksteel: { color: [0.11, 0.115, 0.13], metal: 1, rough: 0.42, vary: 0.3, grain: 5 },
  gold: { color: [0.78, 0.52, 0.2], metal: 1, rough: 0.34, vary: 0.25, grain: 5 },
  bronze: { color: [0.55, 0.32, 0.16], metal: 1, rough: 0.42, vary: 0.35, grain: 4 },
  cloth: { color: [0.02, 0.019, 0.021], metal: 0, rough: 0.92, vary: 0.5, grain: 0.9 },
  robe: { color: [0.03, 0.025, 0.024], metal: 0, rough: 0.9, vary: 0.4, grain: 0.9 },
  banner: { color: [0.38, 0.36, 0.34], metal: 0, rough: 0.85, tint: 0.55, vary: 0.35, grain: 1 },
  // dyed cloth (capes, plumes): dark, taking a little of the element's colour
  dyed: { color: [0.07, 0.03, 0.025], metal: 0, rough: 0.85, tint: 0.22, vary: 0.4, grain: 1 },
  leather: { color: [0.13, 0.075, 0.04], metal: 0, rough: 0.7, vary: 0.4, grain: 1.5 },
  wood: { color: [0.17, 0.1, 0.055], metal: 0, rough: 0.8, vary: 0.6, grain: 1.2, streak: 8 },
  bone: { color: [0.62, 0.56, 0.46], metal: 0, rough: 0.55, vary: 0.35, grain: 3 },
  horn: { color: [0.55, 0.47, 0.34], metal: 0, rough: 0.45, vary: 0.45, grain: 2, streak: 4 },
  stone: { color: [0.15, 0.145, 0.14], metal: 0, rough: 0.95, vary: 0.55, grain: 3 },
  fur: { color: [0.09, 0.08, 0.075], metal: 0, rough: 1, vary: 0.6, grain: 0.8 },
  scale: { color: [0.07, 0.075, 0.08], metal: 0.4, rough: 0.45, tint: 0.12, vary: 0.45, grain: 1.2 },
  skin: { color: [0.5, 0.36, 0.28], metal: 0, rough: 0.6 },
  glass: { color: [0.05, 0.06, 0.07], metal: 0.7, rough: 0.03, core: 0.25 },
  // core: glows from the inside (brightest facing the camera), like lit glass
  crystal: { color: [0.06, 0.07, 0.09], metal: 0.6, rough: 0.05, core: 0.85 },
  glow: { color: [1, 1, 1], metal: 0, rough: 1, glow: 1 },
  gem: { color: [0.2, 0.05, 0.04], metal: 0.6, rough: 0.05, core: 0.9 },
};

// ---- vector helpers ----------------------------------------------------------
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const KEY = norm([-0.55, 0.7, 0.6]);
const FILL = norm([0.7, 0.1, 0.55]);
const RIM = norm([0.25, 0.45, -0.85]);
const KEY_COLOR = [1.25, 1.15, 1.02];
const FILL_COLOR = [0.12, 0.14, 0.18];
// Overall exposure before tone mapping: the scenes are dusky and backlit.
const EXPOSURE = 0.75;

/** Builds the scene's distance and material functions from its parts. */
export function compile(scene) {
  const parts = scene.parts;
  const map = (x, y, z) => {
    let d = 1e9;
    for (const p of parts) {
      const pd = p.d(x, y, z);
      if (p.sub) d = smax(d, -pd, p.k ?? 0);
      else if (p.clip) d = smax(d, pd, p.k ?? 0);
      else d = smin(d, pd, p.k ?? 0);
    }
    return d;
  };
  const material = (x, y, z) => {
    let best = null;
    let bd = 1e9;
    for (const p of parts) {
      if (p.sub || p.clip) continue;
      const pd = p.d(x, y, z) - (p.priority ?? 0);
      if (pd < bd) {
        bd = pd;
        best = p.m;
      }
    }
    return MATERIALS[best] ?? MATERIALS.steel;
  };
  return { map, material };
}

function softShadow(map, o, dir, k = 10) {
  let res = 1;
  let t = 0.6;
  for (let i = 0; i < 40 && t < 140; i++) {
    const h = map(o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t);
    if (h < 0.02) return 0;
    res = Math.min(res, (k * h) / t);
    t += clamp(h, 0.3, 6);
  }
  return clamp(res, 0, 1);
}

function ambientOcclusion(map, p, n) {
  let occ = 0;
  let w = 1;
  for (let i = 1; i <= 5; i++) {
    const h = i * 1.6;
    const d = map(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h);
    occ += (h - d) * w;
    w *= 0.6;
  }
  return clamp(1 - occ * 0.09, 0, 1);
}

/**
 * Studio environment the metals reflect: near-black ground, a bright band
 * just above the horizon, a dim sky and a large softbox up and to the left.
 * The contrast between them is what makes metal read as metal.
 */
function environment(r) {
  const [x, y, z] = r;
  const softbox = Math.pow(Math.max(0, x * -0.5 + y * 0.75 + z * 0.43), 18) * 6;
  const rimbox = Math.pow(Math.max(0, x * 0.6 + y * 0.35 - z * 0.72), 10) * 2.5;
  if (y >= 0) {
    const band = Math.exp(-Math.pow((y - 0.08) / 0.07, 2)) * 1.4;
    const sky = 0.05 + y * 0.18;
    return [sky + band * 1.05 + softbox + rimbox, sky + band + softbox * 0.97 + rimbox, sky * 1.15 + band * 0.92 + softbox * 0.93 + rimbox * 1.05];
  }
  const g = 0.02 + Math.max(0, 0.12 + y * 0.6) * 0.5;
  return [g * 1.2 + rimbox * 0.3, g + rimbox * 0.3, g * 0.85 + rimbox * 0.3];
}

const aces = (x) => clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1);
const toSrgb = (v) => Math.round(Math.pow(aces(v), 1 / 2.2) * 255);

/**
 * Renders a scene. Returns { rgba, glow } at `size`×`size`, supersampled ss×ss.
 * Frame: x ∈ [−70, 70], y ∈ [cy − 70, cy + 70].
 */
export function render(scene, { size = 320, ss = 2 } = {}) {
  const { map, material } = compile(scene);
  const view = scene.view ?? {};
  const pitch = view.pitch ?? -0.14; // look slightly down
  const yaw = view.yaw ?? 0.18; // three-quarter turn
  const cy = scene.frame?.cy ?? -5;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cyw = Math.cos(yaw);
  const syw = Math.sin(yaw);
  // camera → world
  const toWorld = (x, y, z) => {
    const y1 = y * cp - z * sp;
    const z1 = y * sp + z * cp;
    return [x * cyw + z1 * syw, y1, -x * syw + z1 * cyw];
  };
  const dir = norm(toWorld(0, 0, -1));
  const V = [-dir[0], -dir[1], -dir[2]];

  const N = size * ss;
  const acc = new Float32Array(size * size * 4); // premultiplied rgb + alpha
  const glowAcc = new Float32Array(size * size);

  for (let py = 0; py < N; py++) {
    for (let px = 0; px < N; px++) {
      const sx = ((px + 0.5) / N - 0.5) * 140;
      const sy = (0.5 - (py + 0.5) / N) * 140 + cy;
      const o = toWorld(sx, sy, 160);
      let t = 0;
      let hit = false;
      for (let i = 0; i < 180; i++) {
        const d = map(o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t);
        if (d < 0.03) {
          hit = true;
          break;
        }
        t += d * 0.85;
        if (t > 340) break;
      }
      if (!hit) continue;

      const p = [o[0] + dir[0] * t, o[1] + dir[1] * t, o[2] + dir[2] * t];
      const e = 0.05;
      const n = norm([
        map(p[0] + e, p[1], p[2]) - map(p[0] - e, p[1], p[2]),
        map(p[0], p[1] + e, p[2]) - map(p[0], p[1] - e, p[2]),
        map(p[0], p[1], p[2] + e) - map(p[0], p[1], p[2] - e),
      ]);
      const mat = material(...p);
      const lift = [p[0] + n[0] * 0.15, p[1] + n[1] * 0.15, p[2] + n[2] * 0.15];
      const ao = ambientOcclusion(map, p, n);
      const nk = Math.max(0, dot(n, KEY));
      const shadow = nk > 0 ? softShadow(map, lift, KEY) : 0;
      const nf = Math.max(0, dot(n, FILL));
      const nv = Math.max(0, dot(n, V));
      const fres = Math.pow(1 - nv, 5);
      const hemi = n[1] * 0.5 + 0.5;
      const amb = [0.03 + hemi * 0.1, 0.03 + hemi * 0.105, 0.035 + hemi * 0.125];

      // reflection and highlight
      const rdir = [dir[0] - 2 * dot(dir, n) * n[0], dir[1] - 2 * dot(dir, n) * n[1], dir[2] - 2 * dot(dir, n) * n[2]];
      const env = environment(rdir);
      const half = norm([KEY[0] + V[0], KEY[1] + V[1], KEY[2] + V[2]]);
      const shininess = 4 + (1 - mat.rough) * (1 - mat.rough) * 400;
      const spec = Math.pow(Math.max(0, dot(n, half)), shininess) * (shininess / 40) * shadow;

      // surface colour variation: patina on metal, weave on cloth, grain in wood
      let c = mat.color;
      if (mat.vary) {
        const g = mat.grain ?? 3;
        const v = fbm3(p[0] / g, p[1] / (g * (mat.streak ?? 1)), p[2] / g, 3);
        const f = 1 + v * mat.vary * 1.6;
        c = [c[0] * f, c[1] * f, c[2] * f];
      }
      const out = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const diffuse = c[k] * (KEY_COLOR[k] * nk * shadow + FILL_COLOR[k] * nf + amb[k] * ao) * (1 - mat.metal);
        const f0 = mat.metal ? c[k] : 0.04;
        const refl = env[k] * (f0 + (1 - f0) * fres) * ao * (1 - mat.rough * 0.85) * (mat.metal ? 1 : 0.5);
        const metalDiffuse = mat.metal ? c[k] * amb[k] * ao * 0.5 + c[k] * KEY_COLOR[k] * nk * shadow * 0.25 : 0;
        out[k] = diffuse + metalDiffuse + refl + spec * (mat.metal ? c[k] : 1) * 0.9;
      }

      // rim light from behind: mostly into the glow pass, a little white here
      const rim = Math.pow(1 - nv, 2.2) * clamp(dot(n, RIM) + 0.45, 0, 1);
      for (let k = 0; k < 3; k++) out[k] = out[k] * EXPOSURE + rim * 0.22;
      const glowAmount = Math.min(1, (mat.glow ?? 0) + (mat.core ?? 0) * Math.pow(nv, 1.6));
      // Emissive parts are mid-grey here: the glow pass gives them their colour at runtime.
      if (glowAmount) for (let k = 0; k < 3; k++) out[k] = out[k] * (1 - glowAmount) + glowAmount * (0.22 + 0.18 * nv);
      const glow = clamp(glowAmount + rim * 1.1 * (1 - glowAmount) + (mat.tint ?? 0) * (0.35 + nk * 0.5), 0, 1);

      const i = Math.floor(py / ss) * size + Math.floor(px / ss);
      acc[i * 4] += toSrgb(out[0]);
      acc[i * 4 + 1] += toSrgb(out[1]);
      acc[i * 4 + 2] += toSrgb(out[2]);
      acc[i * 4 + 3] += 255;
      glowAcc[i] += glow * 255;
    }
  }

  const samples = ss * ss;
  const rgba = new Uint8Array(size * size * 4);
  const glow = new Uint8Array(size * size);
  for (let i = 0; i < size * size; i++) {
    const a = acc[i * 4 + 3];
    if (a > 0) {
      rgba[i * 4] = Math.round(acc[i * 4] / (a / 255));
      rgba[i * 4 + 1] = Math.round(acc[i * 4 + 1] / (a / 255));
      rgba[i * 4 + 2] = Math.round(acc[i * 4 + 2] / (a / 255));
      rgba[i * 4 + 3] = Math.round(a / samples);
    }
    glow[i] = Math.round(glowAcc[i] / samples);
  }
  return { rgba, glow, size };
}

// ---- PNG ----------------------------------------------------------------------

const CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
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
/** PNG from raw pixels: channels 4 = RGBA, 1 = greyscale. Uses the "sub" filter for smaller files. */
export function encodePng(pixels, size, channels) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = channels === 4 ? 6 : 0;
  const stride = size * channels;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 1; // sub filter
    for (let x = 0; x < stride; x++) {
      const cur = pixels[y * stride + x];
      const left = x >= channels ? pixels[y * stride + x - channels] : 0;
      raw[y * (stride + 1) + 1 + x] = (cur - left) & 0xff;
    }
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
