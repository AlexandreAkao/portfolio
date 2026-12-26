/**
 * Modelling by distance field: welds volumes softly, folds and creases them, and takes out a smooth mesh (surface
 * nets). The normal comes from the field itself, so a fine fold shows in the light even where the triangle is bigger
 * than it.
 */
export type Field = (x: number, y: number, z: number) => number;
export type P3 = [number, number, number];

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** A union with a weld of radius k. */
export const weld = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
/** An intersection (a cut) with a rounded corner. */
export const carve = (a: number, b: number, k: number) => -weld(-a, -b, k);

export function ellipsoid(x: number, y: number, z: number, rx: number, ry: number, rz: number) {
  const a = x / rx;
  const b = y / ry;
  const c = z / rz;
  const k0 = Math.sqrt(a * a + b * b + c * c);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const a2 = a / rx;
  const b2 = b / ry;
  const c2 = c / rz;
  return (k0 * (k0 - 1)) / Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
}

/** A capsule of varying radius from `a` to `b`. */
export function capsule(x: number, y: number, z: number, a: P3, b: P3, ra: number, rb: number) {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const px = x - a[0];
  const py = y - a[1];
  const pz = z - a[2];
  const t = clamp01((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
  const dx = px - bx * t;
  const dy = py - by * t;
  const dz = pz - bz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
}

/** An elliptic ring lying flat (axis y), its tube tr (radius) and ty (height) in half width. */
export function ring(x: number, y: number, z: number, rx: number, rz: number, tr: number, ty: number) {
  const k0 = Math.sqrt((x / rx) ** 2 + (z / rz) ** 2) || 1e-6;
  const k1 = Math.sqrt((x / (rx * rx)) ** 2 + (z / (rz * rz)) ** 2) || 1e-6;
  const r = (k0 * (k0 - 1)) / k1;
  const a = r / tr;
  const b = y / ty;
  return (Math.sqrt(a * a + b * b) - 1) * Math.min(tr, ty);
}

/** A crease: a shallow valley along a segment, with a ridge on each side. Added to the field. */
export interface Crease {
  a: P3;
  b: P3;
  wide: number;
  back: number;
}
export function creases(list: Crease[], x: number, y: number, z: number) {
  let s = 0;
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    const bx = v.b[0] - v.a[0];
    const by = v.b[1] - v.a[1];
    const bz = v.b[2] - v.a[2];
    const px = x - v.a[0];
    const py = y - v.a[1];
    const pz = z - v.a[2];
    const t = clamp01((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
    const dx = px - bx * t;
    const dy = py - by * t;
    const dz = pz - bz * t;
    const r = Math.sqrt(dx * dx + dy * dy + dz * dz) / v.wide;
    if (r > 4) continue;
    const ends = Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp01(t, 0.02, 0.98))));
    s += v.back * ends * (Math.exp(-r * r) - 0.55 * Math.exp(-(r - 1.9) * (r - 1.9) * 1.3));
  }
  return s;
}

/** A smooth table y → value (Catmull-Rom), sampled for quick reading. */
export function profile(points: [number, number][]) {
  const y0 = points[0][0];
  const y1 = points[points.length - 1][0];
  const n = 256;
  const tab = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    let k = 0;
    while (k < points.length - 2 && y > points[k + 1][0]) k++;
    const p1 = points[k];
    const p2 = points[k + 1];
    const p0 = points[Math.max(0, k - 1)];
    const p3 = points[Math.min(points.length - 1, k + 2)];
    const h = p2[0] - p1[0];
    const m1 = p2[0] === p0[0] ? 0 : ((p2[1] - p0[1]) / (p2[0] - p0[0])) * h;
    const m2 = p3[0] === p1[0] ? 0 : ((p3[1] - p1[1]) / (p3[0] - p1[0])) * h;
    const t = (y - p1[0]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    tab[i] = (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  }
  return (y: number) => {
    const f = clamp01((y - y0) / (y1 - y0)) * n;
    const i = Math.min(n - 1, f | 0);
    return tab[i] + (tab[i + 1] - tab[i]) * (f - i);
  };
}

export interface FieldMesh {
  pos: Float32Array<ArrayBuffer>;
  nor: Float32Array<ArrayBuffer>;
  idx: Uint32Array<ArrayBuffer>;
}

const BLOCK = 6;

export function meshField(field: Field, min: P3, max: P3, h: number): FieldMesh {
  const cel = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / h / BLOCK) * BLOCK);
  const [cx, cy, cz] = cel;
  const nx = cx + 1;
  const ny = cy + 1;
  const nz = cz + 1;
  const val = new Float32Array(nx * ny * nz);
  const at = (i: number, j: number, k: number) => (k * ny + j) * nx + i;
  const active: number[] = [];
  const radius = (Math.sqrt(3) * BLOCK * h) / 2;
  // blocks far from the surface take the value at their centre; the others are sampled
  for (let bk = 0; bk < cz; bk += BLOCK)
    for (let bj = 0; bj < cy; bj += BLOCK)
      for (let bi = 0; bi < cx; bi += BLOCK) {
        const d = field(min[0] + (bi + BLOCK / 2) * h, min[1] + (bj + BLOCK / 2) * h, min[2] + (bk + BLOCK / 2) * h);
        if (Math.abs(d) > radius * 1.4 + 0.006) {
          for (let k = bk; k <= bk + BLOCK; k++) for (let j = bj; j <= bj + BLOCK; j++) for (let i = bi; i <= bi + BLOCK; i++) val[at(i, j, k)] = d;
        } else active.push(bi, bj, bk);
      }
  const done = new Uint8Array(val.length);
  for (let a = 0; a < active.length; a += 3) {
    const [bi, bj, bk] = [active[a], active[a + 1], active[a + 2]];
    for (let k = bk; k <= bk + BLOCK; k++)
      for (let j = bj; j <= bj + BLOCK; j++)
        for (let i = bi; i <= bi + BLOCK; i++) {
          const e = at(i, j, k);
          if (done[e]) continue;
          done[e] = 1;
          val[e] = field(min[0] + i * h, min[1] + j * h, min[2] + k * h);
        }
  }

  const vert = new Int32Array(val.length).fill(-1);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const corners = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const edges = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  const e = h * 0.35;
  const g = [0, 0, 0];
  const grad = (x: number, y: number, z: number) => {
    const a = field(x + e, y - e, z - e);
    const b = field(x - e, y - e, z + e);
    const c = field(x - e, y + e, z - e);
    const d = field(x + e, y + e, z + e);
    g[0] = a - b - c + d;
    g[1] = -a - b + c + d;
    g[2] = -a + b - c + d;
    const n = Math.hypot(g[0], g[1], g[2]) || 1;
    g[0] /= n;
    g[1] /= n;
    g[2] /= n;
    return n / (4 * e);
  };
  for (let a = 0; a < active.length; a += 3) {
    const [bi, bj, bk] = [active[a], active[a + 1], active[a + 2]];
    for (let k = bk; k < bk + BLOCK; k++)
      for (let j = bj; j < bj + BLOCK; j++)
        for (let i = bi; i < bi + BLOCK; i++) {
          const o = at(i, j, k);
          let inside = 0;
          for (let c = 0; c < 8; c++) if (val[o + corners[c]] < 0) inside++;
          if (inside === 0 || inside === 8) continue;
          let sx = 0;
          let sy = 0;
          let sz = 0;
          let n = 0;
          for (let q = 0; q < 24; q += 2) {
            const c0 = edges[q];
            const c1 = edges[q + 1];
            const v0 = val[o + corners[c0]];
            const v1 = val[o + corners[c1]];
            if (v0 < 0 === v1 < 0) continue;
            const t = v0 / (v0 - v1);
            const x0 = c0 & 1;
            const y0 = (c0 >> 1) & 1;
            const z0 = c0 >> 2;
            sx += x0 + ((c1 & 1) - x0) * t;
            sy += y0 + (((c1 >> 1) & 1) - y0) * t;
            sz += z0 + ((c1 >> 2) - z0) * t;
            n++;
          }
          let x = min[0] + (i + sx / n) * h;
          let y = min[1] + (j + sy / n) * h;
          let z = min[2] + (k + sz / n) * h;
          // one step back to the surface, held to half a cell
          const m = grad(x, y, z);
          const d = clamp01(field(x, y, z) / Math.max(m, 0.5), -h * 0.5, h * 0.5);
          x -= g[0] * d;
          y -= g[1] * d;
          z -= g[2] * d;
          grad(x, y, z);
          vert[o] = pos.length / 3;
          pos.push(x, y, z);
          nor.push(g[0], g[1], g[2]);
        }
  }
  const quad = (a: number, b: number, c: number, d: number, turned: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (turned) idx.push(a, c, b, b, c, d);
    else idx.push(a, b, c, b, d, c);
  };
  for (let a = 0; a < active.length; a += 3) {
    const [bi, bj, bk] = [active[a], active[a + 1], active[a + 2]];
    for (let k = bk; k < bk + BLOCK; k++)
      for (let j = bj; j < bj + BLOCK; j++)
        for (let i = bi; i < bi + BLOCK; i++) {
          const o = at(i, j, k);
          const s = val[o] < 0;
          if (j > 0 && k > 0 && s !== val[o + 1] < 0) quad(vert[o - nx - nx * ny], vert[o - nx * ny], vert[o - nx], vert[o], !s);
          if (i > 0 && k > 0 && s !== val[o + nx] < 0) quad(vert[o - 1 - nx * ny], vert[o - 1], vert[o - nx * ny], vert[o], !s);
          if (i > 0 && j > 0 && s !== val[o + nx * ny] < 0) quad(vert[o - 1 - nx], vert[o - nx], vert[o - 1], vert[o], !s);
        }
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
}

/** Mirrors on x (the other arm, the other foot). */
export function mirror(m: FieldMesh): FieldMesh {
  const pos = m.pos.slice();
  const nor = m.nor.slice();
  const idx = m.idx.slice();
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = -pos[i];
    nor[i] = -nor[i];
  }
  for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  return { pos, nor, idx };
}

export function join(ms: FieldMesh[]): FieldMesh {
  const nv = ms.reduce((s, m) => s + m.pos.length, 0);
  const ni = ms.reduce((s, m) => s + m.idx.length, 0);
  const pos = new Float32Array(nv);
  const nor = new Float32Array(nv);
  const idx = new Uint32Array(ni);
  let v = 0;
  let k = 0;
  for (const m of ms) {
    pos.set(m.pos, v);
    nor.set(m.nor, v);
    for (let i = 0; i < m.idx.length; i++) idx[k + i] = m.idx[i] + v / 3;
    v += m.pos.length;
    k += m.idx.length;
  }
  return { pos, nor, idx };
}
