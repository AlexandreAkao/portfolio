/**
 * The room's shapes: nothing comes out with a sharp edge. Every geometry is indexed, with normals, and has no more
 * faces than its size on the screen can show: the whole room is drawn twice a frame, once of them for the shadows.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type V3 = [number, number, number];
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function dice(seeded: number) {
  let s = seeded % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Phones draw the room at a third of the size: rounder things take fewer sides. Set before the pieces are made. */
let coarse = false;
export const setCoarse = (on: boolean) => {
  coarse = on;
};
/** Sides of a round thing. The ones with more than 44 carry a drawing in their outline (flutes, lobes): those keep them. */
const sidesOf = (n: number) => (coarse && n <= 44 ? Math.max(Math.min(n, 8), Math.round(n * 0.62)) : n);

/** Position, turn (Euler XYZ) and scale. */
export function at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );
}

function deGrade(pos: number[], nor: number[], ind: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(ind);
  return g;
}

/** A round-edged box, centred. `stride`: the largest size of each square on its faces, for a box that will be bent (one size, or one per axis). */
export function box(l: number, a: number, p: number, r = 0.012, seg = 2, stride: number | V3 = 0): THREE.BufferGeometry {
  const mid = [l / 2, a / 2, p / 2];
  const radius = Math.max(1e-5, Math.min(r, Math.min(l, a, p) * 0.499));
  // an edge a few pixels wide needs one facet, not three
  if (radius < (coarse ? 0.009 : 0.0036)) seg = 1;
  else if (coarse) seg = Math.min(seg, 2);
  const lines = mid.map((h, axis) => {
    const step = typeof stride === 'number' ? stride : stride[axis];
    const core = h - radius;
    const v: number[] = [];
    for (let i = 0; i <= seg; i++) v.push(-core - radius * Math.tan(((1 - i / seg) * Math.PI) / 4));
    const n = step ? Math.max(1, Math.ceil((core * 2) / step)) : 1;
    for (let i = 1; i < n; i++) v.push(-core + (core * 2 * i) / n);
    for (let i = 0; i <= seg; i++) v.push(core + radius * Math.tan(((i / seg) * Math.PI) / 4));
    return v;
  });
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const ind: number[] = [];
  const v = [0, 0, 0];
  for (let axis = 0; axis < 3; axis++) {
    const [e1, e2] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const s of [-1, 1]) {
      const base = pos.length / 3;
      const [A, B] = [lines[e1], lines[e2]];
      for (const b of B)
        for (const c of A) {
          v[axis] = s * mid[axis];
          v[e1] = c;
          v[e2] = b;
          const d = v.map((q, i) => q - clamp(q, -(mid[i] - radius), mid[i] - radius));
          const m = Math.hypot(d[0], d[1], d[2]) || 1;
          for (let i = 0; i < 3; i++) {
            pos.push(clamp(v[i], -(mid[i] - radius), mid[i] - radius) + (d[i] / m) * radius);
            nor.push(d[i] / m);
          }
          uv.push(c / (mid[e1] * 2) + 0.5, b / (mid[e2] * 2) + 0.5);
        }
      const w = A.length;
      for (let j = 0; j < B.length - 1; j++)
        for (let i = 0; i < w - 1; i++) {
          const k = base + j * w + i;
          if (s > 0) ind.push(k, k + 1, k + w + 1, k, k + w + 1, k + w);
          else ind.push(k, k + w + 1, k + 1, k, k + w, k + w + 1);
        }
    }
  }
  return deGrade(pos, nor, ind).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
}

/** Bends what already exists: `f` moves each point and the normals are made again. */
export function bend(g: THREE.BufferGeometry, f: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  // keeps the old normal: on the seams between faces, vertices in one place must go on sharing one normal
  const sum = new Map<string, THREE.Vector3>();
  const key: string[] = [];
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    f(v);
    p.setXYZ(i, v.x, v.y, v.z);
    key.push(`${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const s = sum.get(key[i]) ?? new THREE.Vector3();
    sum.set(key[i], s.add(v.fromBufferAttribute(n, i)));
  }
  for (let i = 0; i < p.count; i++) {
    v.copy(sum.get(key[i])!).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

export function around(points: [number, number][], seg = 36): THREE.BufferGeometry {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(Math.max(x, 0), y)), sidesOf(seg));
}
/** A lathe profile with the corner rounded at each marked point: [radius, height, rounding]. */
export function profile(points: [number, number, number?][], strides = 4): [number, number][] {
  const s: [number, number][] = [];
  points.forEach(([x, y, r = 0], i) => {
    const a = points[i - 1];
    const b = points[i + 1];
    if (!r || !a || !b) return void s.push([x, y]);
    const A = [a[0] - x, a[1] - y];
    const B = [b[0] - x, b[1] - y];
    const la = Math.hypot(...(A as [number, number])) || 1;
    const lb = Math.hypot(...(B as [number, number])) || 1;
    const k = Math.min(r, la * 0.49, lb * 0.49);
    for (let j = 0; j <= strides; j++) {
      const t = j / strides;
      const u = (1 - t) ** 2;
      const w = t * t;
      s.push([x + (A[0] / la) * k * u + (B[0] / lb) * k * w, y + (A[1] / la) * k * u + (B[1] / lb) * k * w]);
    }
  });
  return s;
}
export const lathe = (points: [number, number, number?][], seg = 36, strides = 4) => around(profile(points, strides), seg);

export const cyl = (r0: number, r1: number, h: number, seg = 18) => {
  const c = Math.min(0.008, h * 0.3, Math.min(r0 || 1, r1 || 1) * 0.3);
  return lathe([[0, -h / 2], [r1, -h / 2, c], [r0, h / 2, c], [0, h / 2]], seg, 2);
};
export const sphere = (r: number, l = 20, a = 14) => new THREE.SphereGeometry(r, sidesOf(l), sidesOf(a));

export const torus = (r: number, thick: number, sides: number, seg: number, arc = TAU) => new THREE.TorusGeometry(r, thick, sidesOf(sides), sidesOf(seg), arc);

export function tube(points: V3[], r: number, seg = 24, sides = 8, closed = false): THREE.BufferGeometry {
  if (coarse) sides = Math.max(5, Math.round(sides * 0.62));
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.5);
  const g = new THREE.TubeGeometry(c, seg, r, sides, closed);
  if (closed) return g;
  // ends closed with half a sphere
  const ends = [0, 1].map((t) => {
    const e = new THREE.SphereGeometry(r, sides, 5);
    const q = c.getPoint(t);
    return e.translate(q.x, q.y, q.z);
  });
  return mergeGeometries([g, ...ends], false)!;
}
/** A straight rod between two points; a different `r1` makes a tapered leg. */
export function rod(a: V3, b: V3, r: number, r1 = r, sides = 12): THREE.BufferGeometry {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const g = cyl(r1, r, A.distanceTo(B), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  const m = A.add(B).multiplyScalar(0.5);
  return g.translate(m.x, m.y, m.z);
}

export function rectangle(l: number, a: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const [x, y] = [l / 2, a / 2];
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
/** An outline with thickness and bevel, centred on z = 0. */
export function plate(s: THREE.Shape, esp: number, bevel = 0.01, seg = 2, curve = 10): THREE.BufferGeometry {
  const c = Math.min(bevel, esp * 0.45);
  const g = new THREE.ExtrudeGeometry(s, { depth: esp - 2 * c, bevelEnabled: c > 0, bevelThickness: c, bevelSize: c, bevelOffset: -c, bevelSegments: seg, curveSegments: curve });
  return g.translate(0, 0, -(esp - 2 * c) / 2);
}
/** A rectangular frame of four slats facing +Z: the lying ones over the standing ones, as in joinery. */
export function pictureFrame(l: number, a: number, wide: number, esp: number, r = 0.006): { g: THREE.BufferGeometry; m: THREE.Matrix4 }[] {
  const seg = 2;
  return [
    { g: box(l, wide, esp, r, seg), m: at(0, a / 2 - wide / 2, 0) },
    { g: box(l, wide, esp, r, seg), m: at(0, -a / 2 + wide / 2, 0) },
    { g: box(wide, a - wide * 2, esp * 0.96, r, seg), m: at(-l / 2 + wide / 2, 0, 0) },
    { g: box(wide, a - wide * 2, esp * 0.96, r, seg), m: at(l / 2 - wide / 2, 0, 0) },
  ];
}

/**
 * A profile (outline in the plane: x outwards, y up) run around a round-cornered rectangle lying on the floor.
 * It is how skirting, a turned base and a brass inlay are made.
 */
export function molding(l: number, p: number, radius: number, outline: [number, number][], cornerSeg = 8): { g: THREE.BufferGeometry; grainAxis: 'x' | 'z' }[] {
  const line: { x: number; z: number; nx: number; nz: number }[] = [];
  const corners: [number, number, number][] = [[l / 2 - radius, p / 2 - radius, 0], [-l / 2 + radius, p / 2 - radius, 1], [-l / 2 + radius, -p / 2 + radius, 2], [l / 2 - radius, -p / 2 + radius, 3]];
  corners.forEach(([cx, cz, k]) => {
    for (let i = 0; i <= cornerSeg; i++) {
      const a = (k + i / cornerSeg) * (Math.PI / 2);
      line.push({ x: cx + Math.cos(a) * radius, z: cz + Math.sin(a) * radius, nx: Math.cos(a), nz: Math.sin(a) });
    }
  });
  const m = outline.length;
  line.push(line[0]);
  const pos: number[] = [];
  const ind: number[] = [];
  for (const q of line) for (const [f, y] of outline) pos.push(q.x + q.nx * f, y, q.z + q.nz * f);
  for (let i = 0; i < line.length - 1; i++)
    for (let j = 0; j < m - 1; j++) {
      const a = i * m + j;
      ind.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  // the seam: the first and the last row are the same place
  const n = g.attributes.normal;
  const end = (line.length - 1) * m;
  for (let j = 0; j < m; j++) {
    const s = new THREE.Vector3().fromBufferAttribute(n, j).add(new THREE.Vector3().fromBufferAttribute(n, end + j)).normalize();
    n.setXYZ(j, s.x, s.y, s.z);
    n.setXYZ(end + j, s.x, s.y, s.z);
  }
  // four mitred pieces, each with the grain along its own length
  const perSide = (line.length - 1) / 1;
  const cuts: number[] = [];
  line.forEach((q, i) => { if (i < perSide && Math.abs(Math.abs(q.nx) - Math.abs(q.nz)) < 0.08) cuts.push(i); });
  return cuts.map((from, k) => {
    const until = cuts[(k + 1) % 4];
    const slice: number[] = [];
    for (let i = from; i !== until; i = (i + 1) % perSide) slice.push(i);
    slice.push(until);
    const q = new THREE.BufferGeometry();
    const [P, N]: number[][] = [[], []];
    for (const i of slice) for (let j = 0; j < m; j++) {
      P.push(...pos.slice((i * m + j) * 3, (i * m + j) * 3 + 3));
      N.push(n.getX(i * m + j), n.getY(i * m + j), n.getZ(i * m + j));
    }
    const I: number[] = [];
    for (let i = 0; i < slice.length - 1; i++) for (let j = 0; j < m - 1; j++) {
      const a = i * m + j;
      I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m);
    }
    q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    q.setIndex(I);
    return { g: q, grainAxis: (k % 2 ? 'z' : 'x') as 'x' | 'z' };
  });
}

/** A cushion: a box that swells in the middle and shrinks at the corners. Sits on y = 0. */
export function cushion(l: number, a: number, p: number, puff = 0.35, r = 0.4): THREE.BufferGeometry {
  const g = box(l, a, p, a * r, 4, Math.min(l, p) / 12);
  bend(g, (v) => {
    const u = Math.abs(v.x) / (l / 2);
    const w = Math.abs(v.z) / (p / 2);
    const k = (1 - u ** 3.2) * (1 - w ** 3.2);
    v.y *= 1 - puff + puff * 1.35 * Math.sqrt(Math.max(0, k));
    const corner = u * u * w * w;
    v.x *= 1 - corner * 0.05;
    v.z *= 1 - corner * 0.05;
  });
  return g.translate(0, a / 2, 0);
}

/** A sheet from a grid (u, v) → point, with an optional colour per vertex and holes (`missing`). */
export function gridMesh(nu: number, nv: number, point: (u: number, v: number, output: THREE.Vector3) => void, o: { missing?: (u: number, v: number) => boolean; ink?: (u: number, v: number) => V3; turned?: boolean } = {}): THREE.BufferGeometry {
  const pos: number[] = [];
  const color: number[] = [];
  const uv: number[] = [];
  const ind: number[] = [];
  const p = new THREE.Vector3();
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      point(i / nu, j / nv, p);
      pos.push(p.x, p.y, p.z);
      uv.push(i / nu, j / nv);
      if (o.ink) color.push(...o.ink(i / nu, j / nv));
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      if (o.missing?.((i + 0.5) / nu, (j + 0.5) / nv)) continue;
      const a = j * (nu + 1) + i;
      const [b, c, d] = [a + 1, a + nu + 1, a + nu + 2];
      if (o.turned) ind.push(a, c, b, b, c, d);
      else ind.push(a, b, c, b, d, c);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (o.ink) g.setAttribute('ink', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}

/** A curtain: cloth with pleats that open at the hem. Hangs from y = 0 down to -a, its width on X, pleats on Z. */
export function curtain(l: number, a: number, pleats: number, back: number, seeded = 1): THREE.BufferGeometry {
  const r = dice(seeded);
  const phase = Array.from({ length: 4 }, () => r() * TAU);
  const sideFace = (d: number, turned: boolean) =>
    gridMesh(pleats * 12, 26, (u, v, p) => {
      const opens = lerp(0.62, 1, smooth(v));
      const k = u * pleats * TAU;
      const z = Math.sin(k + Math.sin(k * 0.31 + phase[0]) * 0.8 + v * 0.35) * back * opens + Math.sin(u * 5 + v * 3 + phase[1]) * back * 0.35 * v;
      p.set((u - 0.5) * l * lerp(0.94, 1.04, v) + Math.sin(v * 4 + phase[2]) * 0.008, -v * a + Math.sin(k * 0.5) * 0.004 * v, z + d);
    }, { turned });
  return mergeGeometries([sideFace(0.004, true), sideFace(-0.004, false)], false)!;
}

/**
 * A monstera leaf, 1 long on +Z, face to +Y, its stem at the origin: a midrib, fingers parted by cuts that stop
 * short of it, and the blade arched, lighter along the veins.
 */
export function monsteraShape(seeded = 1, fingers = 6, arch = 0.35): THREE.BufferGeometry {
  const r = dice(seeded);
  const cut = Array.from({ length: fingers + 1 }, () => 0.4 + r() * 0.2);
  const side = (s: 1 | -1) => {
    const nu = fingers * 9;
    return gridMesh(
      nu,
      9,
      (u, v, p) => {
        // u runs along the midrib, base to tip; v from the midrib to the edge
        const f = u * fingers;
        const i = Math.min(fingers - 1, Math.floor(f));
        const q = Math.min(1, f - i);
        const full = Math.sin(Math.PI * Math.pow(clamp(u * 0.93 + 0.075), 0.62)) ** 0.72;
        const tip = 1 - 0.3 * Math.abs(q * 2 - 1) ** 2.6 * smooth(span(v, 0.45, 1));
        const broad = 0.5 * full * tip;
        // the fingers reach forward: the edge runs ahead of the midrib
        const x = s * v * broad;
        const z = -0.1 + u * 0.98 + v * (0.15 - u * 0.17) - (1 - u) ** 3 * v * 0.2;
        const vein = Math.abs(q - 0.5) * 2;
        const y = -arch * ((z - 0.25) * Math.abs(z - 0.25) + x * x * 1.7) + 0.022 * v - 0.014 * (1 - vein) * v + 0.02 * Math.sin(u * 9 + seeded) * v;
        p.set(x, y, z);
      },
      {
        turned: s > 0,
        missing: (u, v) => {
          const f = u * fingers;
          const i = Math.round(f);
          return i > 0 && i < fingers && Math.abs(f - i) < 0.12 && v > cut[i];
        },
        ink: (u, v) => {
          const q = (u * fingers) % 1;
          const veinAt = Math.max(1 - v * 7, (1 - Math.abs(q - 0.5) * 9) * 0.7, 0);
          const k = 0.86 + v * 0.22 + (r() - 0.5) * 0.05;
          return [k + veinAt * 0.42, k + veinAt * 0.28, k + veinAt * 0.2];
        },
      },
    );
  };
  return mergeGeometries([side(1), side(-1)], false)!;
}

/** A plain oval leaf (fig tree, long succulent), turned like `monsteraShape`. */
export function ovalLeaf(wide = 0.6, arch = 0.3, ripple = 0.02): THREE.BufferGeometry {
  return gridMesh(8, 10, (u, v, p) => {
    const w = (u - 0.5) * wide * Math.sin(Math.PI * Math.pow(v, 0.8)) ** 0.75;
    p.set(w, -arch * v * v + Math.abs(w) * 0.28 + Math.sin(v * 14) * ripple * Math.abs(u - 0.5), v);
  }, {
    turned: true,
    ink: (u, v) => {
      const veinAt = Math.max(0, 1 - Math.abs(u - 0.5) * 12);
      const k = 0.9 + 0.12 * Math.sin(v * 24 + Math.abs(u - 0.5) * 14) * 0.5;
      return [k + veinAt * 0.4, k + veinAt * 0.26, k + veinAt * 0.2];
    },
  });
}
