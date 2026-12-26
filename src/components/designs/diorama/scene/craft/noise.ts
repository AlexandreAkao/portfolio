/** Noises that repeat with no seam, from a fixed seed: every visit paints the same texture. */
export function seeded(n: number) {
  let s = n >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Value noise on a periodic grid: `px` x `py` cells per tile, u and v in 0..1. */
export function valueNoise(px: number, py: number, seed: number) {
  const r = seeded(seed);
  const g = new Float32Array(px * py);
  for (let i = 0; i < g.length; i++) g[i] = r();
  return (u: number, v: number) => {
    const x = u * px;
    const y = v * py;
    let i = Math.floor(x);
    let j = Math.floor(y);
    let fx = x - i;
    let fy = y - j;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    i = ((i % px) + px) % px;
    j = ((j % py) + py) % py;
    const i1 = i + 1 === px ? 0 : i + 1;
    const j1 = j + 1 === py ? 0 : j + 1;
    const a = g[j * px + i];
    const b = g[j * px + i1];
    const c = g[j1 * px + i];
    const d = g[j1 * px + i1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

/** Periodic gradient (Perlin) noise, in 0..1: round shapes, without value noise's squareness. */
export function gradientNoise(px: number, py: number, seed: number) {
  const r = seeded(seed);
  const gx = new Float32Array(px * py);
  const gy = new Float32Array(px * py);
  for (let i = 0; i < gx.length; i++) {
    const a = r() * Math.PI * 2;
    gx[i] = Math.cos(a);
    gy[i] = Math.sin(a);
  }
  return (u: number, v: number) => {
    const x = u * px;
    const y = v * py;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = x - i;
    const fy = y - j;
    const i0 = ((i % px) + px) % px;
    const j0 = ((j % py) + py) % py;
    const i1 = i0 + 1 === px ? 0 : i0 + 1;
    const j1 = j0 + 1 === py ? 0 : j0 + 1;
    const p = (a: number, b: number, dx: number, dy: number) => gx[b * px + a] * dx + gy[b * px + a] * dy;
    const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const a = p(i0, j0, fx, fy) + (p(i1, j0, fx - 1, fy) - p(i0, j0, fx, fy)) * sx;
    const b = p(i0, j1, fx, fy - 1) + (p(i1, j1, fx - 1, fy - 1) - p(i0, j1, fx, fy - 1)) * sx;
    return 0.5 + (a + (b - a) * sy) * 0.72;
  };
}

/** A sum of octaves, in 0..1. */
export function cloudNoise(px: number, py: number, octaves: number, seed: number, falloff = 0.5) {
  const n = Array.from({ length: octaves }, (_, k) => valueNoise(px << k, py << k, seed + k * 97));
  let total = 0;
  for (let k = 0, a = 1; k < octaves; k++, a *= falloff) total += a;
  return (u: number, v: number) => {
    let s = 0;
    for (let k = 0, a = 1; k < octaves; k++, a *= falloff) s += n[k](u, v) * a;
    return s / total;
  };
}

export const clamp01 = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
