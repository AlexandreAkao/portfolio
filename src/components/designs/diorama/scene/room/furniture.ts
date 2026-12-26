/** The rest of the room: bookcase, sideboard, floor lamp, pouf, chess, plants, rug, curtains and what hangs on the walls. */
import * as THREE from 'three';
import { disc, print, rug as paintRug } from './drawings';
import type { Bench } from './desk';
import { at, bend, box, curtain, cyl, dice, gridMesh, lathe, lerp, monsteraShape, ovalLeaf, pictureFrame, plate, rectangle, rod, sphere, TAU, torus, tube, type V3 } from './shapes';
import { COLOR, WINDOW, Q } from './sizes';
import { surface } from './surfaces';

/** A standing book: covers with a round spine, pages set back and the title on the spine. Origin at its foot, spine on +Z. */
function book(b: Bench, m: THREE.Matrix4, l: number, a: number, p: number, i: number) {
  const { o, I, paper } = b;
  const { r, color } = I.spines[i % I.spines.length];
  o.sub(m, () => {
    for (const s of [-1, 1]) o.put(box(0.0045, a, p, 0.0018, 1), 'paper', color, at(s * (l / 2 - 0.0022), a / 2, 0), { grainAxis: 'y' });
    o.put(bend(box(l, a, 0.008, 0.003, 2), (q) => { q.z += 0.004 * Math.cos((q.x / l) * Math.PI); }), 'paper', color, at(0, a / 2, p / 2), { grainAxis: 'y' });
    o.put(box(l - 0.007, a - 0.012, p - 0.01, 0.001, 1), 'paper', '#f3e8cd', at(0, a / 2, -0.003), { worn: 0, grainAxis: 'y' });
    if (l > 0.02) o.put(print(l * 0.9, a * 0.94, r, 4, 1).applyMatrix4(at()), paper, '#ffffff', at(0, a / 2, p / 2 + 0.0082), { worn: 0, shadowTone: false });
  });
}

export function shelf(b: Bench) {
  const { o } = b;
  const r = dice(404);
  const [x0, x1, z0, z1, tall] = [-1.67, -1.2, -1.475, -1.135, 1.44];
  const [cx, cz, l, p] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  const mad = '#c48b51';
  for (const x of [x0 + 0.014, x1 - 0.014]) o.put(box(0.028, tall, p, 0.007, 2), 'wood', mad, at(x, tall / 2, cz), { grainAxis: 'y' });
  o.put(box(l + 0.03, 0.03, p + 0.024, 0.01, 3), 'wood', '#d29f66', at(cx, tall + 0.012, cz + 0.004));
  o.put(box(l - 0.03, tall - 0.06, 0.012, 0.002, 1), 'wood', '#ad7543', at(cx, tall / 2 + 0.02, z0 + 0.012), { grainAxis: 'y' });
  o.put(box(l - 0.05, 0.07, 0.018, 0.004), 'wood', '#ad7543', at(cx, 0.035, z1 - 0.03));
  const shelves = [0.08, 0.37, 0.65, 0.92, 1.18];
  for (const y of shelves) o.put(box(l - 0.05, 0.022, p - 0.02, 0.005, 2), 'wood', '#ce945a', at(cx, y - 0.011, cz));
  let n = 0;
  const row = (y: number, from: number, until: number, max: number) => {
    let x = from;
    while (x < until - 0.02) {
      const bookW = Math.min(0.024 + r() * 0.026, until - x);
      const a = max * (0.72 + r() * 0.28);
      const pr = 0.2 + r() * 0.05;
      book(b, at(x + bookW / 2, y, z1 - 0.03 - pr / 2 - r() * 0.018), bookW - 0.0012, a, pr, n++);
      x += bookW;
    }
  };
  const [a0, a1] = [x0 + 0.032, x1 - 0.032];
  // ground floor: big books and an archive box
  row(shelves[0], a0, a0 + 0.23, 0.25);
  o.put(box(0.15, 0.2, 0.23, 0.008, 2), 'paper', '#8d9c8f', at(a1 - 0.085, shelves[0] + 0.1, cz + 0.015));
  o.put(box(0.156, 0.045, 0.236, 0.008, 2), 'paper', '#7b8a7e', at(a1 - 0.085, shelves[0] + 0.19, cz + 0.015));
  o.put(plate(rectangle(0.06, 0.03, 0.004), 0.003, 0.001), 'brass', '#ffffff', at(a1 - 0.085, shelves[0] + 0.09, cz + 0.131));
  // first: full, with one fallen over
  row(shelves[1], a0, a1 - 0.075, 0.235);
  book(b, at(a1 - 0.035, shelves[1], z1 - 0.15, 0, 0, 0.27), 0.03, 0.2, 0.2, 21);
  // second: the three degrees and the graduation cap
  o.sub(at(a0 + 0.1, shelves[2], cz + 0.03), () => {
    for (let i = 0; i < 3; i++) {
      const m = at(0.012 + [0, 0.052, 0.026][i], 0.026 + [0, 0, 0.045][i], [0.0, 0.004, 0.002][i], Math.PI / 2, 0, (i - 1) * 0.05);
      o.put(lathe([[0.012, -0.1], [0.025, -0.1, 0.002], [0.0255, 0.1, 0.002], [0.012, 0.1]], 28), 'paper', '#f6ebcf', m);
      o.put(lathe([[0.0, -0.096], [0.008, -0.096], [0.008, 0.096], [0, 0.096]], 16), 'paper', '#d9c79c', m);
      o.put(lathe([[0.0262, -0.011], [0.0272, 0, 0.002], [0.0262, 0.011]], 28), 'fabric', [COLOR.terracotta, COLOR.navy, COLOR.mustard][i], m);
    }
  });
  o.sub(at(a1 - 0.12, shelves[2], cz + 0.02, 0, 0.35), () => {
    o.put(bend(lathe([[0, 0.07], [0.062, 0.066, 0.01], [0.066, 0.0], [0.062, 0.0], [0.058, 0.06], [0, 0.064]].reverse() as [number, number][], 32), () => {}), 'fabric', '#2c3036');
    o.put(box(0.185, 0.008, 0.185, 0.003, 2), 'fabric', '#30353b', at(0, 0.076, 0, 0.03, 0.4, 0));
    o.put(cyl(0.007, 0.007, 0.006, 14), 'brass', '#ffffff', at(0, 0.083, 0));
    o.put(tube([[0, 0.084, 0], [0.05, 0.085, 0.045], [0.088, 0.08, 0.08], [0.094, 0.05, 0.086], [0.093, 0.03, 0.086]], 0.0022, 24, 6), 'fabric', COLOR.mustard);
    o.put(lathe([[0.002, 0.03], [0.007, 0.024, 0.003], [0.009, -0.008], [0, -0.008]].reverse() as [number, number][], 14), 'fabric', COLOR.mustard, at(0.093, 0.008, 0.086));
  });
  // third: books lying down, a globe
  for (let i = 0; i < 4; i++) {
    const { color } = b.I.spines[(i * 5 + 3) % 26];
    const g = (r() - 0.5) * 0.2;
    o.put(box(0.2 - i * 0.012, 0.026, 0.145, 0.003), 'paper', color, at(a0 + 0.115, shelves[3] + 0.014 + i * 0.027, cz + 0.03, 0, g));
    o.put(box(0.194 - i * 0.012, 0.018, 0.147, 0.001), 'paper', '#f3e8cd', at(a0 + 0.118, shelves[3] + 0.014 + i * 0.027, cz + 0.031, 0, g), { worn: 0 });
  }
  o.sub(at(a1 - 0.11, shelves[3], cz + 0.03), () => {
    o.put(lathe([[0, 0], [0.045, 0, 0.004], [0.04, 0.012, 0.008], [0.009, 0.02, 0.006], [0.008, 0.045], [0, 0.045]], 28), 'wood', '#8a5b3a');
    o.put(sphere(0.062, 32, 22), 'enamel', '#5f97a3', at(0, 0.115, 0));
    // continents: patches stuck to the ball
    for (let i = 0; i < 9; i++) {
      const [a, e] = [i * 2.4, Math.sin(i * 1.7) * 0.8];
      const v = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
      o.put(bend(sphere(1, 16, 10), (p) => { p.x *= 1 + 0.3 * Math.sin(p.z * 4 + i); }), 'clay', ['#d8b26a', '#86a866', '#c98a5a'][i % 3], new THREE.Matrix4().compose(v.clone().multiplyScalar(0.0575).add(new THREE.Vector3(0, 0.115, 0)), q, new THREE.Vector3(0.026 + (i % 3) * 0.006, 0.0065, 0.022)));
    }
    o.put(torus(0.071, 0.0036, 10, 40, Math.PI * 1.1), 'brass', '#ffffff', at(0, 0.115, 0, 0, 0.6, -Math.PI * 0.55 - 0.4));
  });
  // fourth: a camera and books
  row(shelves[4], a0 + 0.17, a1, 0.2);
  o.sub(at(a0 + 0.08, shelves[4], cz + 0.05, 0, 0.2), () => {
    o.put(box(0.12, 0.068, 0.045, 0.01, 3), 'leather', '#4a3429', at(0, 0.036, 0));
    o.put(box(0.122, 0.018, 0.047, 0.006, 3), 'metal', '#c9cdd0', at(0, 0.072, 0));
    o.put(lathe([[0, 0], [0.026, 0, 0.002], [0.026, 0.02, 0.003], [0.022, 0.034, 0.002], [0.018, 0.03], [0, 0.026]], 28), 'metal', '#5a6065', at(0, 0.036, 0.02, Math.PI / 2));
    o.put(new THREE.CircleGeometry(0.018, 24), 'enamel', '#27465a', at(0, 0.036, 0.0475));
    for (const [x, q] of [[-0.04, 0.009], [0.038, 0.011]]) o.put(cyl(q, q, 0.01, 18), 'metal', '#a9adb1', at(x, 0.085, 0));
  });
  // on top: a pothos that trails down the side, and a pile of boxes
  pothos(b, [cx - 0.09, tall + 0.027, cz + 0.02]);
  o.put(box(0.17, 0.09, 0.2, 0.008, 2), 'paper', '#d9b98a', at(cx + 0.13, tall + 0.073, cz, 0, -0.12));
  o.put(box(0.176, 0.026, 0.206, 0.007, 2), 'paper', '#cfae7e', at(cx + 0.13, tall + 0.113, cz, 0, -0.12));
}

const heart = () => ovalLeaf(0.86, 0.28, 0.015);
function pothos({ o }: Bench, [x, y, z]: V3) {
  const r = dice(12);
  o.put(lathe([[0, 0], [0.058, 0, 0.006], [0.072, 0.1, 0.004], [0.076, 0.102, 0.003], [0.076, 0.118, 0.004], [0.066, 0.118], [0.064, 0.1], [0, 0.1]], 36), 'enamel', '#f0e6cf', at(x, y, z));
  o.put(new THREE.CircleGeometry(0.065, 24), 'soil', '#3a2519', at(x, y + 0.104, z, -Math.PI / 2));
  const g = heart();
  const greens = ['#5b9a53', '#6dab5f', '#4b8a4b', '#83bb6c'];
  const branches: V3[][] = [
    [[0, 0.1, 0], [-0.06, 0.17, 0.06], [-0.115, 0.1, 0.13], [-0.13, -0.08, 0.17], [-0.15, -0.26, 0.17], [-0.135, -0.44, 0.185]],
    [[0, 0.1, 0], [0.0, 0.18, 0.09], [0.015, 0.07, 0.165], [0.03, -0.09, 0.17], [0.015, -0.21, 0.18]],
    [[0, 0.1, 0], [-0.09, 0.19, -0.02], [-0.155, 0.12, 0.0], [-0.175, -0.05, 0.03], [-0.18, -0.19, 0.03]],
    [[0, 0.1, 0], [0.05, 0.19, 0.02], [0.09, 0.2, 0.05]],
    [[0, 0.1, 0], [-0.02, 0.21, -0.05], [-0.05, 0.25, -0.06]],
  ];
  for (const pts of branches) {
    const c = new THREE.CatmullRomCurve3(pts.map(([a, b, d]) => new THREE.Vector3(x + a, y + b, z + d)));
    o.put(new THREE.TubeGeometry(c, 40, 0.0034, 6), 'leaf', '#7f9a5a');
    const n = Math.round(c.getLength() / 0.055);
    for (let i = 1; i <= n; i++) {
      const p = c.getPoint(i / n);
      const s = i % 2 ? 1 : -1;
      const t = 0.075 + r() * 0.035;
      const turn = Math.atan2(p.x - x, p.z - z) + s * (0.5 + r() * 0.5);
      o.put(g, 'leaf', greens[Math.floor(r() * 4)], at(p.x, p.y, p.z, 0.55 + r() * 0.5, turn, 0, t));
    }
  }
}

export function monstera({ o }: Bench) {
  const [x, z] = [1.33, -1.13];
  const r = dice(61);
  // a ribbed ceramic pot on wooden feet
  const pot = lathe([[0, 0.09], [0.13, 0.09, 0.02], [0.175, 0.17, 0.04], [0.19, 0.33, 0.01], [0.192, 0.35, 0.008], [0.174, 0.35, 0.004], [0.17, 0.31], [0, 0.31]], 96, 6);
  bend(pot, (p) => { const a = Math.atan2(p.z, p.x); const q = Math.hypot(p.x, p.z); if (q > 0.12 && p.y > 0.12 && p.y < 0.325) { const k = 1 + 0.02 * Math.cos(a * 32); p.x *= k; p.z *= k; } });
  o.put(pot, 'enamel', '#efe5cf', at(x, 0, z));
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5;
    o.put(rod([x + Math.cos(a) * 0.155, 0, z + Math.sin(a) * 0.155], [x + Math.cos(a) * 0.115, 0.13, z + Math.sin(a) * 0.115], 0.011, 0.016), 'wood', '#8a5b3a');
  }
  o.put(bend(new THREE.CircleGeometry(0.172, 40, 0, TAU), (p) => { p.z = 0.012 * Math.cos(p.x * 12) ; }), 'soil', '#3a2519', at(x, 0.315, z, -Math.PI / 2));
  // a coir pole
  o.put(bend(cyl(0.02, 0.024, 0.75, 20), (p) => { p.x += Math.sin(p.y * 60) * 0.001; }), 'thick', '#7a5636', at(x + 0.03, 0.68, z - 0.02));
  const greens = ['#4f9156', '#5fa05c', '#437f4c', '#6cad62'];
  // [height, angle, reach, size]
  const leaves: [number, number, number, number][] = [
    [0.62, 2.45, 0.3, 0.42], [0.55, 3.5, 0.28, 0.4], [0.58, 1.25, 0.27, 0.38], [0.86, 3.0, 0.27, 0.43], [0.92, 1.8, 0.27, 0.42],
    [0.84, 4.25, 0.2, 0.34], [1.16, 2.6, 0.22, 0.42], [1.2, 3.75, 0.15, 0.34], [1.14, 1.3, 0.17, 0.35], [1.4, 2.35, 0.1, 0.33], [1.36, 3.3, 0.1, 0.28],
  ];
  leaves.forEach(([y, a, d, t], i) => {
    // the angle is measured from +X, turning towards the room (the leaves keep off the walls)
    const [dx, dz] = [Math.cos(a), Math.sin(a)];
    const end: V3 = [x + dx * d, y, z + dz * d];
    const base: V3 = [x + 0.02 + dx * 0.02, Math.min(0.32 + i * 0.05, y - 0.16), z + dz * 0.02];
    o.put(tube([base, [lerp(base[0], end[0], 0.4), y - 0.06, lerp(base[2], end[2], 0.4)], end], 0.0075, 26, 8), 'leaf', '#6f9d58');
    o.put(monsteraShape(i + 3, i % 3 ? 6 : 5, 0.32 + r() * 0.16), 'leaf', greens[i % 4], at(end[0], end[1], end[2], 0.38 + r() * 0.3, Math.PI / 2 - a + (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, t));
  });
  // a new leaf, still rolled
  o.put(bend(cyl(0.004, 0.014, 0.22, 14), (p) => { p.x += Math.sin(p.y * 6) * 0.012; }), 'leaf', '#a7cf7e', at(x + 0.0, 1.46, z + 0.02, 0.12, 0, 0.16));
}

/** An armchair does not fit: a knitted pouf, in twisted lobes. */
export function pouf({ o }: Bench, x: number, z: number) {
  const [R, H, n] = [0.235, 0.24, 18];
  const g = gridMesh(n * 10, 34, (u, v, p) => {
    const a = u * TAU;
    // from the bottom's middle to the top's middle
    const t = v * Math.PI;
    const radius = R * Math.sin(t) ** 0.42;
    const y = H / 2 - (H / 2) * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.62;
    const twist = Math.sin(t) * 0.0 + (v - 0.5) * 0.9;
    const lobe = Math.abs(Math.sin(((a + twist) * n) / 2)) ** 0.55;
    const point = Math.sin(v * 74 + (Math.floor(((a + twist) * n) / TAU) % 2) * Math.PI) * 0.0045;
    const k = 1 - (1 - lobe) * 0.085 + (point * lobe) / R;
    p.set(Math.cos(a) * radius * k, y + (y > H * 0.6 ? (lobe - 1) * 0.012 : 0), Math.sin(a) * radius * k);
  }, { turned: true });
  o.put(g, 'thick', '#8fa07f', at(x, 0.0, z));
  o.put(lathe([[0, 0], [0.026, 0, 0.004], [0.02, 0.009, 0.004], [0, 0.011]], 20), 'wood', '#a97a4c', at(x, H - 0.004, z));
}

export function chessTable(b: Bench, x: number, z: number) {
  const { o, I, paper } = b;
  const H = 0.36;
  o.put(lathe([[0, 0], [0.235, 0, 0.008], [0.24, 0.026, 0.012], [0, 0.028]], 56), 'wood', '#a97a4c', at(x, H - 0.028, z), { grainAxis: 'x' });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.35;
    o.put(rod([x + Math.cos(a) * 0.2, 0, z + Math.sin(a) * 0.2], [x + Math.cos(a) * 0.12, H - 0.026, z + Math.sin(a) * 0.12], 0.0095, 0.0165, 16), 'wood', '#8a5b3a');
  }
  o.sub(at(x, H, z, 0, 0.32), () => {
    o.put(box(0.27, 0.014, 0.27, 0.004, 2), 'wood', '#5b3a28', at(0, 0.007, 0));
    o.put(print(0.262, 0.262, I.chess), paper, '#ffffff', at(0, 0.0144, 0, -Math.PI / 2), { worn: 0, shadowTone: false });
    const house = 0.2358 / 8;
    const p: Record<string, [number, number, number?][]> = {
      pawn: [[0, 0], [0.0092, 0, 0.001], [0.009, 0.003, 0.001], [0.0042, 0.007, 0.002], [0.003, 0.015], [0.0056, 0.017, 0.001], [0.0032, 0.0185], [0.0055, 0.0225, 0.004], [0.0045, 0.0275, 0.003], [0, 0.0285]],
      rook: [[0, 0], [0.0105, 0, 0.001], [0.0102, 0.004, 0.001], [0.006, 0.009, 0.002], [0.0055, 0.021], [0.0085, 0.024, 0.001], [0.0085, 0.031, 0.001], [0.006, 0.031], [0.006, 0.028], [0, 0.028]],
      bishop: [[0, 0], [0.0105, 0, 0.001], [0.0102, 0.004, 0.001], [0.0045, 0.009, 0.002], [0.0036, 0.024], [0.0066, 0.026, 0.001], [0.0036, 0.028], [0.0062, 0.034, 0.004], [0.002, 0.042, 0.003], [0.0024, 0.0445, 0.001], [0, 0.046]],
      queen: [[0, 0], [0.0118, 0, 0.001], [0.0115, 0.0045, 0.001], [0.0052, 0.01, 0.002], [0.0042, 0.03], [0.0078, 0.0325, 0.001], [0.0044, 0.035], [0.0086, 0.046, 0.001], [0.004, 0.0475], [0.0026, 0.0515, 0.002], [0, 0.0525]],
      king: [[0, 0], [0.012, 0, 0.001], [0.0117, 0.0045, 0.001], [0.0056, 0.01, 0.002], [0.0046, 0.033], [0.0084, 0.0355, 0.001], [0.0048, 0.038], [0.0078, 0.05, 0.002], [0, 0.052]],
    };
    const geo = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, lathe(v, 18, 3)]));
    const poe = (t: string, c: number, l: number, whitePiece: boolean) => {
      const m = at((c - 3.5) * house, 0.0146, (3.5 - l) * house, 0, c + l, 0, 1.12);
      const color = whitePiece ? '#f0dcb2' : '#4a2f22';
      if (t === 'knight') {
        o.put(lathe(p.rook.slice(0, 4).concat([[0.006, 0.013], [0, 0.013]]), 18, 3), 'wood', color, m);
        const s = new THREE.Shape();
        s.moveTo(-0.007, 0.012);
        s.bezierCurveTo(-0.009, 0.026, -0.004, 0.038, 0.003, 0.04);
        s.lineTo(0.005, 0.043);
        s.lineTo(0.0065, 0.038);
        s.quadraticCurveTo(0.012, 0.033, 0.0135, 0.027);
        s.quadraticCurveTo(0.01, 0.024, 0.005, 0.0275);
        s.quadraticCurveTo(0.004, 0.02, 0.008, 0.012);
        o.put(plate(s, 0.0095, 0.003, 2, 6), 'wood', color, m);
        return;
      }
      o.put(geo[t], 'wood', color, m);
      if (t === 'king') for (const [l2, a2] of [[0.0022, 0.01], [0.0075, 0.0022]]) o.put(box(l2, a2, 0.0022, 0.0006, 1), 'wood', color, m.clone().multiply(at(0, 0.0565, 0)));
    };
    // a real opening: the Italian, after 3...Bc5
    const W = 'rook,,bishop,queen,king,,,rook'.split(',');
    W.forEach((t, c) => t && poe(t, c, 0, true));
    'rook,,bishop,queen,king,,knight,rook'.split(',').forEach((t, c) => t && poe(t, c, 7, false));
    poe('knight', 1, 0, true);
    poe('knight', 5, 2, true);
    poe('bishop', 2, 3, true);
    poe('knight', 2, 5, false);
    poe('bishop', 2, 4, false);
    for (let c = 0; c < 8; c++) {
      poe('pawn', c, c === 4 ? 3 : 1, true);
      poe('pawn', c, c === 4 ? 4 : 6, false);
    }
  });
}

export function woolRug({ o }: Bench, x: number, z: number) {
  const m = surface('fabric', { worn: 0, scale: 0.9, relief: 1.3, map: paintRug(), contrast: 0.55 });
  const [l, p] = [1.78, 1.27];
  const g = gridMesh(60, 44, (u, v, q) => {
    // the edge settles, with a small fold at the corner
    const b = Math.min(u, 1 - u, v, 1 - v);
    const ripple = Math.max(0, 1 - Math.hypot(u - 0.02, v - 0.98) * 5) ** 2 * 0.035;
    q.set((u - 0.5) * l, 0.013 - (b < 0.006 ? 0.012 : 0) + ripple + Math.sin(u * 9) * Math.sin(v * 7) * 0.0012, (v - 0.5) * p);
  }, { turned: true });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  o.put(g, m, '#ffffff', at(x, 0, z, 0, 0.015));
  // fringe at both ends
  const r = dice(3);
  for (const s of [-1, 1]) for (let i = 0; i < 62; i++) {
    const pz = z - p / 2 + 0.012 + (i * (p - 0.024)) / 61;
    const d = (r() - 0.5) * 0.022;
    const f = 0.05 + r() * 0.014;
    o.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.01, 0], [f * 0.5, 0.007, d * 0.4], [f, 0.003, d]].map(([a, b, c]) => new THREE.Vector3(x + s * (l / 2 - 0.004 + a), b, pz + c + s * -0.0133))), 4, 0.0033, 5), 'thick', '#e9dcc0', undefined, { worn: 0, shadowTone: false });
  }
}

export function sideboard(b: Bench) {
  const { o, I, paper } = b;
  const [cz, l, p, y0, a] = [0.86, 0.82, 0.36, 0.13, 0.33];
  const cx = Q.x1 - 0.03 - p / 2;
  // facing -X
  o.sub(at(cx, 0, cz, 0, -Math.PI / 2), () => {
    const mad = '#8f6040';
    for (const s of [-1, 1]) {
      o.put(box(0.024, a, p, 0.008, 2), 'wood', mad, at(s * (l / 2 - 0.012), y0 + a / 2, 0), { grainAxis: 'z' });
      for (const z of [-1, 1]) o.put(rod([s * (l / 2 - 0.05), 0, z * (p / 2 - 0.04)], [s * (l / 2 - 0.08), y0 + 0.005, z * (p / 2 - 0.06)], 0.01, 0.018), 'wood', '#7a5036');
    }
    o.put(box(l + 0.006, 0.026, p + 0.008, 0.009, 3), 'wood', '#9b6a47', at(0, y0 + a, 0));
    o.put(box(l - 0.03, 0.022, p - 0.006, 0.004, 2), 'wood', mad, at(0, y0 + 0.011, 0));
    o.put(box(l - 0.03, a - 0.02, 0.01, 0.002, 1), 'wood', '#6f4830', at(0, y0 + a / 2, -p / 2 + 0.008));
    o.put(box(0.02, a - 0.03, p - 0.02, 0.003), 'wood', mad, at(-0.02, y0 + a / 2, 0), { grainAxis: 'z' });
    // a cane door
    o.sub(at(l / 4 - 0.004, y0 + a / 2 + 0.004, p / 2 - 0.012), () => {
      const [pl, pa] = [l / 2 - 0.034, a - 0.045];
      o.putMany(pictureFrame(pl, pa, 0.036, 0.02, 0.005), 'wood', '#9b6a47');
      o.put(print(pl - 0.07, pa - 0.07, [I.cane[0], I.cane[1], I.cane[2], I.cane[3] * ((pa - 0.07) / (pl - 0.07))]), paper, '#ffffff', at(0, 0, 0.001), { worn: 0 });
      o.put(lathe([[0, 0], [0.007, 0], [0.006, 0.008], [0.011, 0.014, 0.004], [0, 0.018]], 18), 'brass', '#ffffff', at(-pl / 2 + 0.018, 0, 0.01, Math.PI / 2));
    });
    // records standing in the open bay
    for (let i = 0; i < 17; i++) {
      const color = ['#c4553a', '#28476f', '#efe3c9', '#2f6a4b', '#dca03a', '#7c2f45', '#2d3136'][(i * 3) % 7];
      o.put(box(0.0125, 0.24, 0.24, 0.0015, 1), 'paper', color, at(-l / 2 + 0.045 + i * 0.0162 + (i > 11 ? 0.012 : 0), y0 + 0.144, 0.022 - ((i * 7) % 5) * 0.004, 0, 0, i > 11 ? 0.09 : 0.02));
    }
    // record player
    const ty = y0 + a + 0.013;
    o.sub(at(-0.17, ty, 0.01), () => {
      o.put(box(0.34, 0.056, 0.27, 0.012, 3), 'wood', '#bd834c', at(0, 0.036, 0));
      for (const x of [-1, 1]) for (const z of [-1, 1]) o.put(cyl(0.017, 0.013, 0.014, 18), 'rubber', '#2a2c2e', at(x * 0.13, 0.006, z * 0.1));
      o.put(plate(rectangle(0.322, 0.252, 0.01), 0.006, 0.002), 'metal', '#c4c8cb', at(0, 0.066, 0, -Math.PI / 2));
      o.put(lathe([[0.02, 0], [0.12, 0, 0.002], [0.12, 0.01, 0.002], [0.02, 0.01]], 64), 'metal', '#8f959a', at(-0.03, 0.068, 0));
      // arm
      o.put(cyl(0.019, 0.022, 0.026, 26), 'metal', '#d8dbdd', at(0.128, 0.081, -0.082));
      o.put(tube([[0.128, 0.104, -0.115], [0.128, 0.104, -0.05], [0.11, 0.101, 0.03], [0.072, 0.095, 0.066]], 0.0042, 30, 10), 'metal', '#dfe2e4');
      o.put(cyl(0.0125, 0.0125, 0.028, 20), 'metal', '#8f959a', at(0.128, 0.104, -0.118, Math.PI / 2));
      o.put(box(0.012, 0.009, 0.024, 0.002), 'plastic', '#23262b', at(0.066, 0.0935, 0.07, 0, -0.85));
      o.put(cyl(0.012, 0.012, 0.01, 22), 'brass', '#ffffff', at(0.135, 0.073, 0.095));
    });
    // a clay water filter, with its little tap
    o.sub(at(0.245, ty, 0.0), () => {
      const clay = '#c97a52';
      o.put(lathe([[0, 0], [0.084, 0, 0.004], [0.092, 0.016, 0.006], [0.098, 0.12, 0.02], [0.09, 0.145, 0.008], [0.094, 0.15, 0.004], [0.094, 0.162, 0.004], [0.088, 0.168, 0.004], [0.096, 0.19, 0.02], [0.095, 0.285, 0.02], [0.088, 0.305, 0.006], [0, 0.305]], 52, 5), 'clay', clay);
      o.put(lathe([[0, 0.3], [0.092, 0.3, 0.003], [0.093, 0.312, 0.005], [0.03, 0.328, 0.01], [0.012, 0.33, 0.004], [0.011, 0.342], [0.02, 0.352, 0.006], [0, 0.36]], 44, 5), 'clay', '#bd6f49');
      for (const y of [0.045, 0.215]) o.put(lathe([[0.094, -0.004], [0.1005, 0, 0.002], [0.094, 0.004]], 52), 'clay', '#e3b48c', at(0, y, 0));
      o.put(rod([0, 0.05, 0.088], [0, 0.05, 0.122], 0.0085), 'brass');
      o.put(rod([0, 0.05, 0.118], [0, 0.03, 0.122], 0.0062), 'brass');
      o.put(box(0.03, 0.007, 0.009, 0.003), 'enamel', '#efe5cf', at(0, 0.064, 0.112));
    });
    o.put(lathe([[0, 0.002], [0.022, 0, 0.003], [0.027, 0.06, 0.001], [0.0245, 0.06], [0.02, 0.006], [0, 0.006]], 28), 'metal', '#c4c8cb', at(0.12, ty, 0.11));
    // the record's sleeve leaning on the wall
    o.put(box(0.2, 0.2, 0.006, 0.0015, 1), 'paper', '#efe3c9', at(0.075, ty + 0.098, -p / 2 + 0.025, -0.13));
    o.put(print(0.197, 0.197, I.covers[1]), paper, '#ffffff', at(0.075, ty + 0.0985, -p / 2 + 0.0285, -0.13), { worn: 0, shadowTone: false });
  });
}
/** Where the record spins, in the room's space. */
export const DISC_AT: V3 = [Q.x1 - 0.03 - 0.18 - 0.01, 0.13 + 0.33 + 0.013 + 0.0795, 0.86 - 0.17 - 0.03];
export function vinyl({ o, I, smoothPrint }: Bench) {
  o.put(lathe([[0, 0], [0.116, 0, 0.0008], [0.116, 0.0024, 0.0008], [0, 0.0024]], 72), 'plastic', '#1b1b1e');
  o.put(disc(0.1155, I.label, 64).rotateX(-Math.PI / 2), smoothPrint, '#ffffff', at(0, 0.0026, 0), { shadowTone: false, worn: 0 });
  o.put(cyl(0.0026, 0.0026, 0.012, 10), 'metal', '#d8dbdd', at(0, 0.007, 0));
}

export const FLOOR_LAMP: V3 = [1.43, 1.13, 1.33];
export function floorLamp({ o, ember, shade }: Bench) {
  const [x, , z] = FLOOR_LAMP;
  const top = 0.98;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.2;
    o.put(rod([x + Math.cos(a) * 0.155, 0, z + Math.sin(a) * 0.125], [x - Math.cos(a) * 0.012, top, z - Math.sin(a) * 0.012], 0.0105, 0.0145, 16), 'wood', '#a97a4c');
  }
  o.put(lathe([[0, -0.02], [0.028, -0.02, 0.004], [0.028, 0.012, 0.006], [0.01, 0.02], [0.009, 0.075], [0, 0.075]], 26), 'brass', '#ffffff', at(x, top - 0.02, z));
  // a linen shade with its binding
  o.put(lathe([[0.176, -0.12], [0.128, 0.115]], 56), shade, '#f7ead0', at(x, 1.13, z), { shadowTone: false });
  for (const [r, y] of [[0.1765, -0.12], [0.1285, 0.115]]) o.put(torus(r, 0.0042, 8, 56), 'fabric', '#c9a878', at(x, 1.13 + y, z, Math.PI / 2), { shadowTone: false });
  for (let i = 0; i < 3; i++) o.put(rod([x, 1.225, z], [x + Math.cos(i * 2.094) * 0.127, 1.238, z + Math.sin(i * 2.094) * 0.127], 0.002), 'brass');
  o.put(sphere(0.036, 20, 14), ember, '#ffffff', at(x, 1.1, z), { shadowTone: false });
}

export function figTree({ o }: Bench, x: number, z: number) {
  const r = dice(23);
  // a woven basket
  const basket = gridMesh(112, 24, (u, v, p) => {
    const a = u * TAU;
    const row = Math.floor(v * 24 * 0.5);
    const radius = 0.112 + 0.02 * Math.sin(v * Math.PI * 0.85) + 0.0042 * Math.sin(a * 28 + (row % 2) * Math.PI) + 0.003 * Math.abs(Math.sin(v * 12 * Math.PI));
    p.set(Math.cos(a) * radius, v * 0.19, Math.sin(a) * radius);
  }, { turned: true });
  o.put(basket, 'thick', '#c99f66', at(x, 0, z));
  o.put(torus(0.119, 0.0095, 10, 56), 'thick', '#a97a48', at(x, 0.19, z, Math.PI / 2));
  for (const s of [-1, 1]) o.put(torus(0.036, 0.007, 8, 20, Math.PI), 'thick', '#a97a48', at(x + s * 0.119, 0.19, z, 0, Math.PI / 2, 0));
  o.put(new THREE.CircleGeometry(0.113, 32), 'soil', '#3a2519', at(x, 0.174, z, -Math.PI / 2));
  const g = ovalLeaf(0.62, 0.22, 0.03);
  const stem: V3[] = [[x, 0.17, z], [x + 0.012, 0.32, z - 0.01], [x - 0.006, 0.46, z + 0.005], [x + 0.008, 0.6, z]];
  o.put(tube(stem, 0.0078, 30, 10), 'wood', '#8a6a4c');
  const c = new THREE.CatmullRomCurve3(stem.map((q) => new THREE.Vector3(...q)));
  for (let i = 0; i < 15; i++) {
    const p = c.getPoint(0.22 + (i / 14) * 0.78);
    const k = i / 14;
    const a = i * 2.39996;
    o.put(g, 'leaf', ['#3f7f4f', '#4f9158', '#5ba05f', '#377247'][i % 4], at(p.x, p.y, p.z, -0.25 - k * 0.55 + r() * 0.2, a, 0, 0.19 - k * 0.05));
  }
}

export function windowsill({ o }: Bench) {
  const y = WINDOW.y0 + 0.004;
  const x = Q.x1 - 0.075;
  // a cactus in a striped pot
  o.sub(at(x, y, WINDOW.z1 - 0.02), () => {
    o.put(lathe([[0, 0], [0.032, 0, 0.004], [0.043, 0.058, 0.003], [0.036, 0.058], [0.035, 0.05], [0, 0.05]], 32), 'clay', '#cf7f5c');
    o.put(lathe([[0.0365, 0], [0.0395, 0.013]], 32), 'paintwork', '#f0e6cf', at(0, 0.022, 0));
    const lobes = (radius: number, elev: number, m: THREE.Matrix4) => o.put(bend(lathe([[0, 0], [radius, 0.01, 0.01], [radius * 1.04, elev * 0.6, 0.02], [radius * 0.8, elev * 0.93, 0.012], [0, elev]], 60, 5), (p) => { const a = Math.atan2(p.z, p.x); const k = 1 + 0.09 * Math.cos(a * 10); p.x *= k; p.z *= k; }), 'leaf', '#5f9a63', m);
    lobes(0.025, 0.115, at(0, 0.048, 0));
    lobes(0.0125, 0.045, at(0.025, 0.1, 0.004, 0, 0, -0.45));
    o.put(sphere(0.009, 14, 10), 'enamel', '#e0607a', at(0, 0.166, 0));
  });
  // three succulents in a planter
  o.sub(at(x, y, WINDOW.z0 + 0.13), () => {
    o.put(box(0.075, 0.05, 0.2, 0.01, 3), 'enamel', '#e9e0cc', at(0, 0.026, 0));
    o.put(box(0.06, 0.004, 0.185, 0.001), 'soil', '#3a2519', at(0, 0.0515, 0));
    [[-0.06, '#8fbf8a'], [0.0, '#b7a5c9'], [0.062, '#7fae6b']].forEach(([z, color], k) => {
      for (let i = 0; i < 18; i++) {
        const q = Math.sqrt((i + 1) / 18);
        o.put(sphere(1, 10, 8), 'leaf', color as string, at(0, 0.052, z as number, 0, i * 2.39996 + k, 0).multiply(at(0, 0.028 * (1 - q) + 0.004, 0.026 * q, -1.2 + q * 0.85, 0, 0, 0.008, 0.0042, 0.016)));
      }
    });
  });
}

export function curtains({ o }: Bench) {
  const x = Q.x1 - 0.085;
  const y = 1.9;
  const [a, b] = [WINDOW.z0 - 0.27, WINDOW.z1 + 0.27];
  o.put(rod([x, y, a - 0.02], [x, y, b + 0.02], 0.0105), 'brass');
  for (const [z, s] of [[a - 0.02, -1], [b + 0.02, 1]]) o.put(lathe([[0, 0], [0.013, 0, 0.002], [0.013, 0.01, 0.002], [0.009, 0.014], [0.019, 0.032, 0.012], [0, 0.05]], 24), 'brass', '#ffffff', at(x, y, z, s * Math.PI / 2, 0, 0));
  for (const z of [a + 0.05, b - 0.05, (a + b) / 2]) o.put(tube([[Q.x1, y - 0.02, z], [Q.x1 - 0.05, y - 0.03, z], [x, y - 0.012, z]], 0.006, 16, 8), 'brass');
  const cloth = '#f0e5cc';
  const poe = (z: number, l: number, s: number) => {
    const elev = 1.72;
    o.put(curtain(l, elev, 7, 0.026, s), 'cloth', cloth, at(x, y - 0.018, z, 0, -Math.PI / 2));
    for (let i = 0; i < 7; i++) o.put(torus(0.0165, 0.0026, 8, 22), 'brass', '#ffffff', at(x, y - 0.006, z - l * 0.46 + (i * l * 0.92) / 6, 0, 0.2, 0));
  };
  poe(a + 0.13, 0.3, 4);
  poe(b - 0.115, 0.27, 9);
}

/* ------------------------------------------------------------ walls */

const Z = Q.z0;
export function wall(b: Bench) {
  const { o, I, paper } = b;
  // the clock: a turned wooden case (the hands are live, in Room.tsx)
  o.sub(at(WALL_CLOCK[0], WALL_CLOCK[1], Z), () => {
    o.put(lathe([[0, 0], [0.135, 0, 0.004], [0.148, 0.018, 0.01], [0.148, 0.03, 0.008], [0.132, 0.038, 0.004], [0.128, 0.026], [0, 0.026]], 56, 5), 'wood', '#a97a4c', at(0, 0, 0, Math.PI / 2));
    o.put(disc(0.129, I.clockText, 56), paper, '#ffffff', at(0, 0, 0.027), { worn: 0, shadowTone: false });
  });
  // the pink leaf print
  const frame = (m: THREE.Matrix4, l: number, a: number, r: [number, number, number, number], color: string) => {
    o.sub(m, () => {
      o.putMany(pictureFrame(l, a, 0.02, 0.024, 0.005), 'wood', color, at(0, 0, 0.012));
      o.put(box(l - 0.02, a - 0.02, 0.006, 0.001), 'paper', '#f8f1e0', at(0, 0, 0.006), { worn: 0 });
      o.put(print(l - 0.09, a - 0.09, r), paper, '#ffffff', at(0, 0, 0.0095), { worn: 0, shadowTone: false });
      for (const [w, h, x, y] of [[l - 0.04, 0.0035, 0, (a - 0.09) / 2 + 0.002], [l - 0.04, 0.0035, 0, -(a - 0.09) / 2 - 0.002]]) o.put(box((l - 0.09) * (w / w), h, 0.003, 0.001), 'paper', '#e4d8bf', at(x, y, 0.0095), { shadowTone: false, worn: 0 });
    });
  };
  frame(at(0.5, 1.47, Z), 0.33, 0.43, I.monstera, '#c79a66');
  // on the window's wall, over the sideboard
  frame(at(Q.x1, 1.36, 0.93, 0, -Math.PI / 2, 0.012), 0.3, 0.39, I.diagram, '#5f4130');
  frame(at(Q.x1, 1.44, 1.29, 0, -Math.PI / 2, -0.008), 0.25, 0.32, I.shapes, '#c79a66');

  // a string of photos and bulbs (the bulbs come on at night)
  const pts: V3[] = [];
  const [xa, xb, ya, yb] = [-1.2, -0.44, 1.83, 1.92];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push([lerp(xa, xb, t), lerp(ya, yb, t) - Math.sin(t * Math.PI) * 0.12, Z + 0.022]);
  }
  o.put(tube(pts, 0.0032, 90, 6), 'rubber', '#3a3f43');
  for (const q of [pts[0], pts[24]]) o.put(cyl(0.0075, 0.0075, 0.024, 14), 'brass', '#ffffff', at(q[0], q[1], Z + 0.012, Math.PI / 2));
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  for (let i = 0; i < 9; i++) {
    const p = c.getPoint((i + 0.5) / 9);
    o.put(cyl(0.0062, 0.0062, 0.014, 12), 'rubber', '#33383c', at(p.x, p.y - 0.008, p.z));
    o.put(lathe([[0, -0.03], [0.0095, -0.021, 0.007], [0.0055, -0.002], [0, 0]], 16), b.ember, '#ffffff', at(p.x, p.y - 0.013, p.z), { shadowTone: false });
  }
  for (let i = 0; i < 5; i++) {
    const p = c.getPoint((i + 1) / 6 + (i % 2) * 0.006);
    const g = [0.05, -0.07, 0.03, -0.04, 0.08][i];
    o.sub(at(p.x, p.y, Z + 0.024, 0.04, 0, g), () => {
      const f = bend(box(0.084, 0.1, 0.0022, 0.0006, 1, 0.02), (q) => { q.z += (q.y / 0.05) ** 2 * 0.004; });
      o.put(f, 'paper', '#f8f1e0', at(0, -0.052, 0), { worn: 0 });
      o.put(bend(print(0.083, 0.099, I.photos[i], 1, 6), (q) => { q.z = (q.y / 0.05) ** 2 * 0.004; }), paper, '#ffffff', at(0, -0.052, 0.0014), { worn: 0, shadowTone: false });
      o.put(box(0.0075, 0.026, 0.009, 0.002), 'wood', '#d9b27a', at(0, -0.002, 0.003));
    });
  }

  // a floating shelf with small things
  const [px, py] = [-0.83, 1.29];
  o.put(box(0.44, 0.024, 0.13, 0.007, 3), 'wood', '#d29f66', at(px, py, Z + 0.065));
  for (const s of [-1, 1]) o.put(tube([[px + s * 0.15, py - 0.075, Z + 0.004], [px + s * 0.15, py - 0.016, Z + 0.006], [px + s * 0.15, py - 0.016, Z + 0.1]], 0.0055, 20, 8), 'brass');
  o.sub(at(px, py + 0.012, Z + 0.066), () => {
    // a tin rocket
    o.sub(at(-0.15, 0, 0, 0, 0.3), () => {
      o.put(lathe([[0, 0.025], [0.016, 0.026, 0.002], [0.026, 0.07, 0.02], [0.021, 0.12, 0.02], [0.006, 0.155], [0, 0.162]], 32, 6), 'enamel', '#efe5cf');
      o.put(lathe([[0.0222, 0.112], [0.0165, 0.133], [0.0065, 0.1555], [0, 0.164]], 32), 'enamel', COLOR.terracotta, at(0, 0.001, 0, 0, 0, 0, 1.04, 1, 1.04));
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Shape();
        s.moveTo(0.015, 0.06);
        s.quadraticCurveTo(0.046, 0.045, 0.044, 0);
        s.lineTo(0.036, 0);
        s.quadraticCurveTo(0.034, 0.024, 0.014, 0.032);
        o.put(plate(s, 0.006, 0.0022), 'enamel', COLOR.terracotta, at(0, 0, 0, 0, i * 2.094 + 0.5));
      }
      o.put(lathe([[0, 0], [0.0095, 0, 0.002], [0.0095, 0.003], [0, 0.004]], 20), 'enamel', '#5f97a3', at(0, 0.092, 0.0235, Math.PI / 2 - 0.1));
    });
    // a succulent and a half-solved cube
    o.put(lathe([[0, 0], [0.024, 0, 0.004], [0.032, 0.045, 0.003], [0.027, 0.045], [0.026, 0.04], [0, 0.04]], 28), 'enamel', '#5f97a3', at(-0.045, 0, 0));
    for (let i = 0; i < 9; i++) o.put(ovalLeaf(0.22, 0.5, 0), 'leaf', i % 2 ? '#6aa564' : '#86b970', at(-0.045, 0.04, 0, -0.9 + (i % 3) * 0.28, i * 2.4, 0, 0.075 + (i % 3) * 0.012));
    const cub = ['#c4553a', '#dca03a', '#efe3c9', '#2f6a4b', '#28476f', '#d98a4a'];
    const r = dice(8);
    o.sub(at(0.055, 0.0285, 0.004, 0, 0.5), () => {
      o.put(box(0.055, 0.055, 0.055, 0.005, 2), 'plastic', '#1f2225');
      const f: [number, number, number][] = [[0, 0, 0], [0, -Math.PI / 2, 0], [0, Math.PI / 2, 0], [-Math.PI / 2, 0, 0]];
      for (const g of f) for (let i = 0; i < 9; i++) o.put(plate(rectangle(0.0162, 0.0162, 0.0025), 0.0016, 0.0006, 1, 3), 'enamel', cub[Math.floor(r() * 6)], at(0, 0, 0, ...g).multiply(at(((i % 3) - 1) * 0.0178, (Math.floor(i / 3) - 1) * 0.0178, 0.0278)));
    });
    // a roll of tape and a deck of cards
    o.put(torus(0.02, 0.0085, 12, 30), 'paper', '#d9b27a', at(0.13, 0.009, 0.012, Math.PI / 2));
    o.put(box(0.05, 0.03, 0.036, 0.004, 2), 'paper', COLOR.wine, at(0.172, 0.015, -0.012, 0, -0.3));
  });

  pegboard(b);
}
export const WALL_CLOCK: V3 = [-1.43, 1.79, Z];

/** A real pegboard: every hole is a small dark hole; the tools of someone who codes and mends things. */
export const PEGBOARD: V3 = [0.98, 1.36, Z];
function pegboard({ o }: Bench) {
  const [l, a] = [0.5, 0.56];
  const am = '#d8a24a';
  o.sub(at(PEGBOARD[0], PEGBOARD[1], Z), () => {
    o.put(box(l, a, 0.014, 0.005, 2), 'paintwork', am, at(0, 0, 0.021), { worn: 0.6 });
    o.putMany(pictureFrame(l + 0.022, a + 0.022, 0.018, 0.026, 0.005), 'wood', '#a97a4c', at(0, 0, 0.017));
    const hole = new THREE.CircleGeometry(0.0042, 9);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 16; j++) o.put(hole, 'rubber', '#4a3216', at(-0.2275 + i * 0.035, -0.2625 + j * 0.035, 0.0284), { shadowTone: false, worn: 0 });
    const hook = (x: number, y: number) => o.put(tube([[x, y, 0.026], [x, y - 0.002, 0.046], [x, y + 0.012, 0.05]], 0.0024, 10, 6), 'metal', '#c4c8cb');
    // screwdrivers, from the longest to the shortest
    [COLOR.terracotta, '#2f6a4b', '#28476f'].forEach((color, i) => {
      const [x, y, k] = [-0.19 + i * 0.044, 0.2, 1 - i * 0.12];
      hook(x, y + 0.004);
      o.put(lathe([[0, 0.0], [0.0085, 0.002, 0.003], [0.0105, 0.03, 0.01], [0.008, 0.058, 0.004], [0.0095, 0.066, 0.003], [0, 0.068]], 22), 'enamel', color, at(x, y - 0.068 * k + 0.012, 0.043, 0, 0, 0, k));
      o.put(rod([x, y - 0.066 * k + 0.012, 0.043], [x, y - 0.15 * k + 0.012, 0.043], 0.003), 'metal', '#c4c8cb');
    });
    // pliers
    hook(0.0, 0.2);
    for (const s of [-1, 1]) {
      o.put(tube([[s * 0.003, 0.2, 0.042], [s * 0.017, 0.16, 0.043], [s * 0.012, 0.115, 0.043], [s * 0.002, 0.095, 0.043]], 0.0062, 20, 10), 'rubber', COLOR.terracotta);
      o.put(bend(box(0.0115, 0.044, 0.009, 0.003, 2), (p) => { p.x *= 1 - (0.022 - p.y) * 9; }), 'metal', '#9aa0a4', at(s * -0.0045, 0.072, 0.043));
    }
    o.put(cyl(0.0075, 0.0075, 0.012, 18), 'metal', '#c4c8cb', at(0, 0.093, 0.043, Math.PI / 2));
    // hanging rolls of cable
    [['#2f6a4b', 0.1, 0.17], ['#c4553a', 0.185, 0.165]].forEach(([color, x, y], k) => {
      hook(x as number, (y as number) + 0.034);
      for (let i = 0; i < 4; i++) o.put(torus(0.031 + (i % 2) * 0.003, 0.0038, 8, 32), 'rubber', color as string, at((x as number) + i * 0.0014, (y as number) + i * 0.001, 0.034 + i * 0.0056, 0.03 * i, k * 0.1, i));
      o.put(box(0.012, 0.015, 0.026, 0.003), 'paper', '#efe3c9', at(x as number, (y as number) - 0.032, 0.042));
    });
    // a small shelf with jars of parts
    o.put(box(0.4, 0.012, 0.075, 0.004, 2), 'wood', '#a97a4c', at(-0.02, -0.075, 0.066));
    o.put(box(0.4, 0.024, 0.006, 0.002), 'wood', '#a97a4c', at(-0.02, -0.063, 0.101));
    [['#e9a9ae', 0], ['#7fb0a8', 1], ['#dca03a', 2], ['#9db36f', 3]].forEach(([color, i]) => {
      const x = -0.17 + (i as number) * 0.075;
      o.put(lathe([[0, 0], [0.026, 0, 0.003], [0.026, 0.044, 0.004], [0.02, 0.05], [0, 0.05]], 26), 'enamel', '#efe9dc', at(x, -0.069, 0.066));
      o.put(lathe([[0.0268, 0.006], [0.0268, 0.03]], 26), 'paper', color as string, at(x, -0.069, 0.066));
      o.put(lathe([[0, 0], [0.0235, 0, 0.002], [0.0235, 0.012, 0.003], [0, 0.012]], 26), 'brass', '#ffffff', at(x, -0.019, 0.066));
    });
    // a circuit board, and the soldering iron under it
    o.put(plate(rectangle(0.105, 0.07, 0.004), 0.005, 0.001), 'enamel', '#2f7a55', at(-0.145, -0.165, 0.032, 0, 0, 0.03));
    for (const [x, y, w, h, c] of [[-0.165, -0.155, 0.03, 0.03, '#23262b'], [-0.12, -0.18, 0.018, 0.012, '#23262b'], [-0.115, -0.145, 0.012, 0.02, '#c4c8cb'], [-0.17, -0.186, 0.04, 0.007, '#dca03a']] as [number, number, number, number, string][]) o.put(box(w, h, 0.006, 0.0015), 'plastic', c, at(x, y, 0.0375, 0, 0, 0.03));
    hook(0.02, -0.12);
    o.put(rod([0.02, -0.125, 0.044], [0.02, -0.195, 0.044], 0.0085, 0.0068), 'enamel', COLOR.mustard);
    o.put(rod([0.02, -0.195, 0.044], [0.02, -0.238, 0.044], 0.0034, 0.0014), 'metal', '#c4c8cb');
    // scissors
    hook(0.12, -0.125);
    for (const s of [-1, 1]) {
      o.put(torus(0.0145, 0.0042, 9, 22), 'enamel', COLOR.navy, at(0.12 + s * 0.0165, -0.143, 0.041, 0, 0, 0, 0.85, 1.1, 1));
      o.put(bend(box(0.009, 0.085, 0.0026, 0.0008, 1, 0.02), (p) => { p.x *= 0.35 + (p.y + 0.0425) * 7.6; }), 'metal', '#d2d6d8', at(0.12 - s * 0.003, -0.197, 0.04 + s * 0.0014, 0, 0, s * 0.13));
    }
    // tape
    hook(0.2, -0.13);
    o.put(torus(0.026, 0.0085, 12, 34), 'paper', '#e4d6b4', at(0.2, -0.16, 0.04));
  });
}

export function bin({ o }: Bench, x: number, z: number) {
  const g = gridMesh(72, 18, (u, v, p) => {
    const a = u * TAU;
    const r = lerp(0.075, 0.098, v);
    p.set(Math.cos(a) * r, v * 0.2, Math.sin(a) * r);
  }, { missing: (u, v) => v > 0.1 && v < 0.92 && (Math.floor(u * 72) + Math.floor(v * 18)) % 2 === 0, turned: true });
  const m = surface('metal', { worn: 0.5, metal: 0.4, roughness: 0.55, twoSided: true });
  o.put(g, m, '#5d6a6c', at(x, 0, z));
  o.put(torus(0.098, 0.005, 10, 48), 'metal', '#8a9496', at(x, 0.2, z, Math.PI / 2));
  o.put(cyl(0.076, 0.076, 0.006, 36), 'iron', '#4d5759', at(x, 0.004, z));
  const r = dice(66);
  for (let i = 0; i < 7; i++) {
    const s = i + 2;
    const ball = bend(new THREE.IcosahedronGeometry(0.034, 4), (p) => {
      const k = 1 + 0.13 * Math.sin(p.x * 160 + s) * Math.sin(p.y * 140 + s * 2) + 0.1 * Math.sin(p.z * 190 + s);
      p.multiplyScalar(k);
    });
    const outside = i === 6;
    o.put(ball, 'paper', i % 3 ? '#f8f1e0' : '#f0dfae', outside ? at(x - 0.16, 0.032, z + 0.13) : at(x + Math.cos(i * 1.9) * 0.042, 0.06 + i * 0.027, z + Math.sin(i * 1.9) * 0.042, r(), r(), r()), { worn: 0.3 });
  }
}

/** Slippers left there, one of them crooked. */
export function slippers({ o }: Bench, x: number, z: number) {
  const sole = () => {
    const s = new THREE.Shape();
    s.moveTo(-0.028, -0.075);
    s.bezierCurveTo(-0.03, -0.105, 0.03, -0.105, 0.03, -0.075);
    s.bezierCurveTo(0.03, -0.03, 0.044, 0.02, 0.04, 0.06);
    s.bezierCurveTo(0.034, 0.105, -0.026, 0.108, -0.036, 0.062);
    s.bezierCurveTo(-0.043, 0.02, -0.026, -0.03, -0.028, -0.075);
    return s;
  };
  [[0, 0, 0.5, 1], [0.115, 0.045, 0.95, -1]].forEach(([dx, dz, g, s]) => {
    o.sub(at(x + dx, 0, z + dz, 0, g, 0, s * 0.92, 0.92, 0.92), () => {
      o.put(plate(sole(), 0.013, 0.004), 'rubber', '#28476f', at(0, 0.0065, 0, -Math.PI / 2));
      o.put(plate(sole(), 0.006, 0.0025), 'rubber', '#f0e9da', at(0, 0.0155, 0, -Math.PI / 2, 0, 0, 0.965));
      for (const q of [-1, 1]) o.put(tube([[0.002, 0.018, -0.052], [q * 0.012, 0.034, -0.036], [q * 0.033, 0.03, 0.0], [q * 0.031, 0.016, 0.024]], 0.0046, 22, 8), 'rubber', '#28476f');
      o.put(sphere(0.0056, 12, 8), 'rubber', '#28476f', at(0.002, 0.02, -0.052));
    });
  });
}

/** A backpack leaning on the drawers. */
export function backpack({ o }: Bench, m: THREE.Matrix4) {
  o.sub(m, () => {
    const color = '#5d6f58';
    o.put(bend(box(0.25, 0.34, 0.14, 0.055, 5, 0.03), (p) => { p.y += p.y > 0 ? -((p.x / 0.125) ** 2) * 0.03 : 0; p.z *= 1 - 0.14 * Math.max(0, p.y / 0.17); p.x *= 1 + 0.05 * Math.sin(p.y * 14); }), 'fabric', color, at(0, 0.172, 0));
    o.put(bend(box(0.19, 0.15, 0.06, 0.028, 5, 0.03), (p) => { p.z += Math.cos(p.x * 14) * 0.004; }), 'fabric', '#6b7e64', at(0, 0.11, 0.078));
    o.put(bend(box(0.25, 0.12, 0.155, 0.045, 4, 0.03), (p) => { p.y -= (p.x / 0.125) ** 2 * 0.03; }), 'leather', '#8a5a3c', at(0, 0.292, 0.006));
    for (const s of [-1, 1]) {
      o.put(box(0.02, 0.13, 0.006, 0.002), 'leather', '#6b4329', at(s * 0.056, 0.2, 0.0935, -0.18));
      o.put(plate(rectangle(0.028, 0.02, 0.004), 0.005, 0.0015), 'brass', '#ffffff', at(s * 0.056, 0.182, 0.101, -0.05));
    }
    o.put(tube([[-0.03, 0.335, -0.02], [-0.026, 0.372, -0.024], [0.026, 0.372, -0.024], [0.03, 0.335, -0.02]], 0.0075, 26, 10), 'leather', '#6b4329');
  });
}
