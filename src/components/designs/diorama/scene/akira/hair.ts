/**
 * The hair: a single mass, broad locks welded to one another, parted on his right and the fringe swept to his left,
 * as in the photo. The mesh keeps per vertex how deep it lies between two locks, and the material darkens there.
 */
import { carve, clamp01, ellipsoid, meshField, mix, smooth, weld, type FieldMesh, type P3 } from '../craft/field';
import { seeded } from '../craft/noise';

const C: P3 = [0, 0.876, -0.008];
const R: P3 = [0.096, 0.099, 0.105];
const G = Math.PI / 180;

const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const add = (a: P3, b: P3, k: number): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const between = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A point on the head: azimuth (0 front, + to his left), elevation, and the height off the scalp. */
type Node = [az: number, el: number, rise: number];
function onHead([az, el, rise]: Node): { p: P3; n: P3 } {
  const d: P3 = [Math.sin(az * G) * Math.cos(el * G), Math.sin(el * G), Math.cos(az * G) * Math.cos(el * G)];
  const n = unit([d[0] / R[0], d[1] / R[1], d[2] / R[2]]);
  return { p: add([d[0] * R[0] + C[0], d[1] * R[1] + C[1], d[2] * R[2] + C[2]], n, rise), n };
}

/** A curve through the points (centripetal Catmull-Rom, so a short span never loops). */
function through(p: P3[]) {
  const last = p.length - 1;
  const at = (i: number) => (i < 0 ? add(p[0], add(p[1], p[0], -1), -1) : i > last ? add(p[last], add(p[last - 1], p[last], -1), -1) : p[i]);
  return (u: number): P3 => {
    const k = Math.min(last - 1, Math.floor(u * last));
    const t = u * last - k;
    const q = [at(k - 1), at(k), at(k + 1), at(k + 2)];
    let [d0, d1, d2] = [0, 1, 2].map((i) => Math.sqrt(between(q[i], q[i + 1])));
    if (d1 < 1e-4) d1 = 1;
    if (d0 < 1e-4) d0 = d1;
    if (d2 < 1e-4) d2 = d1;
    return [0, 1, 2].map((a) => {
      const [x0, x1, x2, x3] = [q[0][a], q[1][a], q[2][a], q[3][a]];
      const t1 = ((x1 - x0) / d0 - (x2 - x0) / (d0 + d1) + (x2 - x1) / d1) * d1;
      const t2 = ((x2 - x1) / d1 - (x3 - x1) / (d1 + d2) + (x3 - x2) / d2) * d1;
      return x1 + t1 * t + (-3 * x1 + 3 * x2 - 2 * t1 - t2) * t * t + (2 * x1 - 2 * x2 + t1 + t2) * t * t * t;
    }) as P3;
  };
}

const SEG = 10;
interface Lock {
  /** Centres. */
  c: Float32Array;
  /** The bow of each span: how far the curve leaves its chord. */
  f: Float32Array;
  /** Across the lock. */
  b: Float32Array;
  /** Away from the head. */
  n: Float32Array;
  w: Float32Array;
  h: Float32Array;
  mid: P3;
  radius: number;
  id: number;
}
function lock(nodes: Node[], wide: number, thick: number, id: number, tip = 0.12): Lock {
  const pts = nodes.map(onHead);
  const curve = through(pts.map((q) => q.p));
  const [c, b, n] = [new Float32Array((SEG + 1) * 3), new Float32Array((SEG + 1) * 3), new Float32Array((SEG + 1) * 3)];
  const [w, h] = [new Float32Array(SEG + 1), new Float32Array(SEG + 1)];
  const centres: P3[] = [];
  for (let i = 0; i <= SEG; i++) {
    const u = i / SEG;
    const p = curve(u);
    const t = unit(add(curve(Math.min(1, u + 1e-4)), curve(Math.max(0, u - 1e-4)), -1));
    const f = u * (pts.length - 1);
    const k = Math.min(pts.length - 2, Math.floor(f));
    let nn = add(pts[k].n, add(pts[k + 1].n, pts[k].n, -1), f - k);
    nn = unit(add(nn, t, -dot(nn, t)));
    centres.push(p);
    c.set(p, i * 3);
    b.set([t[1] * nn[2] - t[2] * nn[1], t[2] * nn[0] - t[0] * nn[2], t[0] * nn[1] - t[1] * nn[0]], i * 3);
    n.set(nn, i * 3);
    const profile = mix(0.62, 1, smooth(0, 0.4, u)) * mix(1, tip, Math.pow(u, 2.4));
    w[i] = wide * profile;
    h[i] = thick * Math.pow(profile, 0.7);
  }
  const f = new Float32Array(SEG * 3);
  for (let i = 0; i < SEG; i++) f.set(add(curve((i + 0.5) / SEG), add(centres[i], centres[i + 1], 1), -0.5), i * 3);
  const mid = centres.reduce<P3>((s, p) => add(s, p, 1 / centres.length), [0, 0, 0]);
  return { c, f, b, n, w, h, mid, radius: Math.max(...centres.map((p) => between(p, mid))) + wide, id };
}

function dist(m: Lock, x: number, y: number, z: number) {
  let best = 1e9;
  let k = 0;
  let tk = 0;
  const { c } = m;
  for (let i = 0; i < SEG; i++) {
    const o = i * 3;
    const bx = c[o + 3] - c[o];
    const by = c[o + 4] - c[o + 1];
    const bz = c[o + 5] - c[o + 2];
    const px = x - c[o];
    const py = y - c[o + 1];
    const pz = z - c[o + 2];
    const t = clamp01((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
    const d = (px - bx * t) ** 2 + (py - by * t) ** 2 + (pz - bz * t) ** 2;
    if (d < best) {
      best = d;
      k = i;
      tk = t;
    }
  }
  const o = k * 3;
  const l = (a: Float32Array, j: number) => a[o + j] + (a[o + j + 3] - a[o + j]) * tk;
  const arch = 4 * tk * (1 - tk);
  const px = x - l(c, 0) - m.f[o] * arch;
  const py = y - l(c, 1) - m.f[o + 1] * arch;
  const pz = z - l(c, 2) - m.f[o + 2] * arch;
  const w = m.w[k] + (m.w[k + 1] - m.w[k]) * tk;
  const h = m.h[k] + (m.h[k + 1] - m.h[k]) * tk;
  const bx = px * l(m.b, 0) + py * l(m.b, 1) + pz * l(m.b, 2);
  const nx = px * l(m.n, 0) + py * l(m.n, 1) + pz * l(m.n, 2);
  const remainder = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - bx * bx - nx * nx));
  const a = bx / w;
  const e = nx / h;
  const k0 = Math.sqrt(a * a + e * e) || 1e-6;
  const k1 = Math.sqrt((a / w) ** 2 + (e / h) ** 2) || 1e-6;
  const r = (k0 * (k0 - 1)) / k1;
  let d = r > 0 ? Math.hypot(r, remainder) : Math.max(r, remainder - h);
  // broad furrows along the lock
  d += (Math.cos(a * 5.2 + m.id * 1.7) * 0.0013 + Math.cos(a * 11 + m.id) * 0.0005) * (nx > 0 ? 1 : 0.3);
  return d;
}

function comb(): Lock[] {
  const r = seeded(31);
  const j = (v: number) => (r() - 0.5) * 2 * v;
  const m: Lock[] = [];
  const put = (nodes: Node[], wide: number, thick: number, tip?: number) => m.push(lock(nodes, wide, thick, m.length, tip));

  // the back: from the crown to the nape, in two layers
  for (let i = 0; i < 9; i++) {
    const az = 180 + (i - 4) * 22;
    put([[180 + (i - 4) * 9, 74, 0.01], [az + j(2), 42, 0.017], [az + j(2), 8, 0.013], [az + j(3) - (i - 4) * 1.6, -34 + Math.abs(i - 4) * 4.5 + j(3), 0.003]], 0.025, 0.0115, 0.3);
  }
  for (let i = 0; i < 8; i++) {
    const az = 180 + (i - 3.5) * 25;
    put([[180 + (i - 3.5) * 14, 80, 0.014], [az + j(3), 58, 0.022], [az + j(3), 28, 0.018], [az + j(4), 2 + j(5), 0.007]], 0.025, 0.0115, 0.24);
  }
  // the sides: over the ear, and the sideburn
  for (const s of [-1, 1])
    for (const [a, e0, e1, l, h] of [[104, 34, -13, 0.02, 0.01], [88, 34, -6, 0.0185, 0.01], [75, 26, -26, 0.0115, 0.0055]] as const)
      put([[s * (a + 3), e0, 0.009], [s * a, mix(e0, e1, 0.45), 0.0125], [s * (a + 2), e1, 0.002]], l, h, 0.28);

  // the parting's short side (his right): rises a little and falls to the temple
  put([[-30, 64, 0.016], [-52, 54, 0.026], [-76, 32, 0.02], [-90, 5, 0.007]], 0.0245, 0.0115, 0.24);
  put([[-32, 54, 0.014], [-49, 45, 0.0225], [-66, 26, 0.017], [-77, 0, 0.005]], 0.0195, 0.01, 0.2);
  put([[-32, 48, 0.011], [-44, 38, 0.0165], [-56, 21, 0.014], [-66, -3, 0.0045]], 0.0155, 0.0085, 0.18);
  put([[-33, 43, 0.008], [-41, 32, 0.0115], [-49, 17, 0.0105], [-57, 0, 0.004]], 0.0125, 0.007, 0.16);
  put([[-60, 80, 0.018], [-90, 62, 0.0255], [-104, 35, 0.019], [-112, 6, 0.006]], 0.027, 0.0115, 0.26);

  // the top: from the parting over the head to his left
  put([[-110, 82, 0.02], [70, 80, 0.0275], [98, 52, 0.024], [112, 16, 0.009]], 0.029, 0.013, 0.24);
  put([[-46, 78, 0.019], [40, 77, 0.031], [80, 50, 0.027], [98, 12, 0.007]], 0.029, 0.0135, 0.2);
  put([[-36, 69, 0.017], [14, 70, 0.0335], [58, 48, 0.0305], [82, 10, 0.007]], 0.028, 0.0135, 0.16);
  // under the fringe, so it opens no hole
  put([[-27, 52, 0.006], [2, 44, 0.02], [32, 27, 0.0195], [62, 0, 0.004]], 0.034, 0.0085, 0.3);
  put([[-27, 46, 0.006], [-8, 38, 0.0165], [12, 26, 0.0155], [34, 11, 0.006]], 0.024, 0.0075, 0.2);
  // the fringe: waves that leave the parting, rise and fall on the forehead, each a little shorter
  put([[-32, 61, 0.015], [0, 60, 0.034], [38, 41, 0.031], [67, 1, 0.007]], 0.027, 0.013, 0.07);
  put([[-31, 54, 0.014], [-5, 51, 0.032], [23, 34, 0.0295], [50, -2, 0.009]], 0.025, 0.0125, 0.06);
  put([[-30, 48, 0.012], [-9, 43.5, 0.0285], [11, 28, 0.0265], [34, -1, 0.011]], 0.023, 0.0115, 0.06);
  put([[-30, 43, 0.01], [-14, 37.5, 0.023], [1, 24.5, 0.021], [19, 3, 0.011]], 0.019, 0.01, 0.06);
  put([[-31, 39, 0.008], [-20, 33, 0.016], [-8, 23, 0.0145], [4, 9, 0.0095]], 0.0135, 0.0075, 0.06);
  return m;
}

/** A scalp with volume: covers what would show between the locks and closes the forehead, the nape and around the ear. */
export function scalpCap(xs: number, y: number, z: number) {
  const x = Math.abs(xs);
  let d = ellipsoid(x, y - 0.88, z + 0.01, 0.1045, 0.1085, 0.1145);
  d = carve(d, -ellipsoid(x, y - 0.815, z - 0.1, 0.087, 0.107, 0.09), 0.012);
  d = carve(d, -ellipsoid(x - 0.1, y - 0.822, z - 0.004, 0.026, 0.036, 0.028), 0.008);
  return carve(d, 0.786 + smooth(-0.04, 0.05, z) * 0.026 - y, 0.014);
}

export function hair(step: number): FieldMesh & { valley: Float32Array<ArrayBuffer> } {
  const locks = comb();
  const field = (x: number, y: number, z: number) => {
    let d = scalpCap(x, y, z);
    for (const m of locks) {
      // a lock whose sphere is further than what is already near cannot weld to it
      const [dx, dy, dz] = [x - m.mid[0], y - m.mid[1], z - m.mid[2]];
      const reach = d + 0.008 + m.radius;
      if (reach < 0 || dx * dx + dy * dy + dz * dz > reach * reach) continue;
      d = weld(d, dist(m, x, y, z), 0.0068);
    }
    return d;
  };
  const g = meshField(field, [-0.145, 0.735, -0.155], [0.145, 1.035, 0.145], step);
  const n = g.pos.length / 3;
  const valley = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 3;
    let occluded = 0;
    for (const h of [0.0045, 0.012]) occluded += clamp01((h - field(g.pos[o] + g.nor[o] * h, g.pos[o + 1] + g.nor[o + 1] * h, g.pos[o + 2] + g.nor[o + 2] * h)) / h, 0, 1.2);
    valley[i] = clamp01(occluded * 1.1);
  }
  return { ...g, valley };
}
