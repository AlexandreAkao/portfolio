/**
 * The tiles every surface is painted with: colour, relief and roughness, worked out texel by texel. Plain numbers and
 * no three.js, so the worker (bake.worker.ts) paints them while the page goes on.
 */
import { clamp01, cloudNoise, gradientNoise, smoothstep, valueNoise } from './noise';

export type TileName = 'wood' | 'brass' | 'fabric' | 'plaster' | 'paper' | 'plastic' | 'metal' | 'rubber' | 'knit' | 'twill';
/** A painted tile, `size` texels square: RGB colour factor, and in the relief RG = normal, B = roughness. */
export interface Pixels {
  size: number;
  color: Uint8Array<ArrayBuffer>;
  relief: Uint8Array<ArrayBuffer>;
}
/** Per texel: [height, r, g, b, roughness], all in 0..1. */
type Texel = (u: number, v: number, output: Float32Array) => void;
type Recipe = [size: number, height: number, texel: Texel];

const paints: Record<TileName, () => Recipe> = {
  wood: () => {
    const ripple = cloudNoise(2, 5, 3, 11);
    const tone = cloudNoise(1, 6, 3, 23);
    const fiber = cloudNoise(6, 128, 2, 37);
    const fineGrain = valueNoise(24, 512, 41);
    const pore = valueNoise(46, 256, 53);
    return [1024, 0.0016, (u, v, s) => {
      const w = ripple(u, v);
      const ring = v * 9 + w * 3.4;
      const f = ring - Math.floor(ring);
      // summer wood closes dark on one side of the ring and opens slowly on the other
      const grainAxis = smoothstep(0, 0.72, f) * (1 - smoothstep(0.9, 1, f));
      const fb = fiber(u, v);
      const p = smoothstep(0.8, 0.93, pore(u, v)) * (0.35 + 0.65 * grainAxis);
      const k = clamp01(0.78 + tone(u, v) * 0.26 - grainAxis * 0.3 - (fb - 0.5) * 0.34 - (fineGrain(u, v) - 0.5) * 0.1 - p * 0.34, 0.12, 1);
      s[0] = 0.6 - grainAxis * 0.18 + (fb - 0.5) * 0.5 - p * 0.9;
      s[1] = k;
      s[2] = Math.pow(k, 1.12);
      s[3] = Math.pow(k, 1.26);
      s[4] = 0.5 + (fb - 0.5) * 0.4 + p * 0.3 - grainAxis * 0.08;
    }];
  },
  brass: () => {
    const scratch = cloudNoise(3, 160, 2, 61);
    const stain = cloudNoise(3, 3, 4, 67);
    const point = valueNoise(180, 180, 71);
    return [512, 0.0006, (u, v, s) => {
      const r = scratch(u, v);
      const m = stain(u, v);
      const p = smoothstep(0.93, 0.99, point(u, v));
      const k = 0.93 + (r - 0.5) * 0.14 - smoothstep(0.52, 0.8, m) * 0.2 - p * 0.18;
      s[0] = r * 0.8 - p;
      s[1] = k;
      s[2] = k * (0.98 - smoothstep(0.55, 0.8, m) * 0.05);
      s[3] = k * (0.97 - smoothstep(0.55, 0.8, m) * 0.12);
      s[4] = 0.42 + m * 0.3 + (r - 0.5) * 0.3 + p * 0.3;
    }];
  },
  fabric: () => {
    const N = 48;
    const thick = valueNoise(6, N, 83);
    const thickV = valueNoise(N, 6, 89);
    const fuzz = cloudNoise(96, 96, 2, 97);
    const tone = cloudNoise(3, 3, 3, 101);
    return [1024, 0.0044, (u, v, s) => {
      const x = u * N + (fuzz(u, v) - 0.5) * 0.35;
      const y = v * N + (fuzz(v, u) - 0.5) * 0.35;
      const i = Math.floor(x);
      const j = Math.floor(y);
      const fx = x - i - 0.5;
      const fy = y - j - 0.5;
      const up = (i + j) & 1;
      const ga = 0.36 + thick(u, (j + 0.5) / N) * 0.15;
      const gb = 0.36 + thickV((i + 0.5) / N, v) * 0.15;
      // weft and warp, each passing over the other at every cell
      const hx = Math.sqrt(Math.max(0, 1 - (fy / ga) ** 2)) * (0.55 + 0.45 * (up ? Math.cos(fx * Math.PI) : -Math.cos(fx * Math.PI)));
      const hy = Math.sqrt(Math.max(0, 1 - (fx / gb) ** 2)) * (0.55 + 0.45 * (up ? -Math.cos(fy * Math.PI) : Math.cos(fy * Math.PI)));
      const h = Math.max(hx, hy, 0);
      const side = hx > hy ? 0.03 : -0.02;
      const k = clamp01(0.56 + h * 0.4 + side + (fuzz(u, v) - 0.5) * 0.22 + (tone(u, v) - 0.5) * 0.12, 0.1, 1);
      s[0] = h + (fuzz(u, v) - 0.5) * 0.3;
      s[1] = s[2] = s[3] = k;
      s[4] = 0.5 + (0.5 - h) * 0.2;
    }];
  },
  plaster: () => {
    // roller paint on plaster: a fine round grain, broad unevenness, few flaws
    const c1 = gradientNoise(52, 52, 103);
    const c2 = gradientNoise(97, 97, 104);
    const broadNoise = gradientNoise(5, 5, 107);
    const broadNoise2 = gradientNoise(11, 11, 108);
    return [1024, 0.0046, (u, v, s) => {
      const c = smoothstep(0.3, 0.72, c1(u, v) * 0.68 + c2(u, v) * 0.32);
      const g = broadNoise(u, v) * 0.65 + broadNoise2(u, v) * 0.35;
      const k = clamp01(0.92 + c * 0.05 + (g - 0.5) * 0.12, 0.2, 1);
      s[0] = c * 0.6 + g * 0.8;
      s[1] = s[2] = s[3] = k;
      s[4] = 0.5 + (0.5 - c) * 0.16;
    }];
  },
  paper: () => {
    const fiber = cloudNoise(20, 90, 2, 113);
    const fiber2 = cloudNoise(90, 20, 2, 127);
    const cloud = cloudNoise(4, 4, 4, 131);
    const speck = valueNoise(120, 120, 137);
    return [512, 0.0011, (u, v, s) => {
      const f = Math.max(fiber(u, v), fiber2(u, v));
      const c = smoothstep(0.965, 1, speck(u, v));
      const k = 0.93 + (cloud(u, v) - 0.5) * 0.12 + (f - 0.6) * 0.08 - c * 0.14;
      s[0] = f + (cloud(u, v) - 0.5) * 0.4;
      s[1] = k;
      s[2] = k * 0.997;
      s[3] = k * 0.985;
      s[4] = 0.5 + (f - 0.6) * 0.2;
    }];
  },
  plastic: () => {
    const grain = cloudNoise(70, 70, 2, 139);
    const digit = cloudNoise(4, 4, 4, 149);
    return [512, 0.0009, (u, v, s) => {
      const c = grain(u, v);
      const d = smoothstep(0.5, 0.75, digit(u, v));
      const k = 0.97 + (c - 0.5) * 0.04 - d * 0.03;
      s[0] = c;
      s[1] = s[2] = s[3] = k;
      s[4] = 0.46 + d * 0.22;
    }];
  },
  metal: () => {
    const scratch = cloudNoise(2, 256, 2, 151);
    const stain = cloudNoise(3, 3, 4, 157);
    const dent = valueNoise(90, 90, 163);
    return [1024, 0.0007, (u, v, s) => {
      const r = scratch(u, v);
      const m = stain(u, v);
      const b = smoothstep(0.95, 1, dent(u, v));
      const k = 0.92 + (r - 0.5) * 0.16 + (m - 0.5) * 0.12 - b * 0.15;
      s[0] = r - b * 0.8;
      s[1] = s[2] = s[3] = k;
      s[4] = 0.4 + m * 0.26 + (r - 0.5) * 0.4;
    }];
  },
  rubber: () => {
    const grainNoise = cloudNoise(110, 110, 2, 167);
    const po = cloudNoise(4, 4, 4, 173);
    return [512, 0.0018, (u, v, s) => {
      const g = grainNoise(u, v);
      const k = 0.88 + (g - 0.5) * 0.14 + smoothstep(0.55, 0.8, po(u, v)) * 0.12;
      s[0] = g;
      s[1] = s[2] = s[3] = k;
      s[4] = 0.5 + (po(u, v) - 0.5) * 0.2;
    }];
  },
  /** His cloths: the hoodie's cotton knit and the trousers' twill, in fine tiles. */
  knit: () => {
    const N = 28;
    const fuzz = cloudNoise(80, 80, 2, 301);
    const tone = cloudNoise(3, 3, 3, 307);
    return [512, 0.005, (u, v, s) => {
      // a knit stitch: columns of nested Vs
      const x = u * N;
      const cx = x - Math.floor(x) - 0.5;
      const side = Math.abs(cx);
      const y = v * N * 1.15 * (28 / 32.2) + side * 0.9;
      const fy = y - Math.floor(y) - 0.5;
      const leg = Math.sqrt(Math.max(0, 1 - ((side - 0.25) / 0.24) ** 2)) * Math.sqrt(Math.max(0, 1 - (fy / 0.56) ** 2));
      const k = clamp01(0.66 + leg * 0.34 + (fuzz(u, v) - 0.5) * 0.18 + (tone(u, v) - 0.5) * 0.12, 0.2, 1);
      s[0] = leg + (fuzz(u, v) - 0.5) * 0.35;
      s[1] = s[2] = s[3] = k;
      s[4] = 0.5;
    }];
  },
  twill: () => {
    const N = 40;
    const thick = valueNoise(N, 5, 311);
    const fuzz = cloudNoise(90, 90, 2, 313);
    const cloud = cloudNoise(3, 4, 4, 317);
    return [512, 0.0038, (u, v, s) => {
      const d = (u + v) * N;
      const f = d - Math.floor(d);
      const line = Math.sin(f * Math.PI);
      const g = thick(u, v) - 0.5;
      const p = fuzz(u, v) - 0.5;
      // the weave's white shows between the diagonals
      const white = smoothstep(0.62, 0.15, line) * 0.42 + Math.max(0, p) * 0.34;
      const k = 0.7 + line * 0.16 + g * 0.2 + (cloud(u, v) - 0.5) * 0.26;
      s[0] = line * 0.8 + g * 0.5 + p * 0.4;
      s[1] = clamp01(k + white * 0.6, 0.1, 1);
      s[2] = clamp01(k + white * 0.46, 0.1, 1);
      s[3] = clamp01(k + white * 0.26, 0.1, 1);
      s[4] = 0.5;
    }];
  },
};

/** Paints one tile. `lite` halves its side: phones, where the finest grain is under a pixel. */
export function paintTile(name: TileName, lite = false): Pixels {
  const [full, height, f] = paints[name]();
  const size = lite ? full / 2 : full;
  const h = new Float32Array(size * size);
  const color = new Uint8Array(size * size * 4);
  const relief = new Uint8Array(size * size * 4);
  const s = new Float32Array(5);
  for (let j = 0, k = 0; j < size; j++) {
    for (let i = 0; i < size; i++, k++) {
      f((i + 0.5) / size, (j + 0.5) / size, s);
      h[k] = s[0];
      color[k * 4] = Math.max(0, Math.min(255, s[1] * 255));
      color[k * 4 + 1] = Math.max(0, Math.min(255, s[2] * 255));
      color[k * 4 + 2] = Math.max(0, Math.min(255, s[3] * 255));
      color[k * 4 + 3] = 255;
      relief[k * 4 + 2] = Math.max(0, Math.min(255, s[4] * 255));
      relief[k * 4 + 3] = 255;
    }
  }
  const at = (i: number, j: number) => h[((j + size) % size) * size + ((i + size) % size)];
  const gain = height * size * 0.5;
  for (let j = 0, k = 0; j < size; j++) {
    for (let i = 0; i < size; i++, k++) {
      const dx = (at(i - 1, j) - at(i + 1, j)) * gain;
      const dy = (at(i, j - 1) - at(i, j + 1)) * gain;
      const n = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      relief[k * 4] = (dx * n * 0.5 + 0.5) * 255;
      relief[k * 4 + 1] = (dy * n * 0.5 + 0.5) * 255;
    }
  }
  return { size, color, relief };
}
