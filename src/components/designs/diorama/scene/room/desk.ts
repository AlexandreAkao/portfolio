/** The desk and everything that lives on it, plus the chair and the computer on the floor. */
import * as THREE from 'three';
import { print, KEYCAPS, type Prints } from './drawings';
import { at, bend, box, cushion, cyl, dice, lathe, lerp, plate, rectangle, rod, sphere, TAU, torus, tube, type V3 } from './shapes';
import { COLOR, DESK } from './sizes';
import type { Assembly } from './assembly';

export interface Bench {
  o: Assembly;
  I: Prints;
  /** The printed paper (every drawing on one sheet). */
  paper: THREE.Material;
  /** The same print, smooth, for plastic and metal. */
  smoothPrint: THREE.Material;
  /** Bulbs: they come on with the hour. */
  ember: THREE.MeshBasicMaterial;
  shade: THREE.Material;
  ledStrip: THREE.MeshBasicMaterial;
}

const Y = DESK.y;
const [CX, CZ] = [(DESK.x0 + DESK.x1) / 2, (DESK.z0 + DESK.z1) / 2];
const L = DESK.x1 - DESK.x0;
const P = DESK.z1 - DESK.z0;
/** The middle of the monitor and the keyboard: where he sits. */
export const CENTER_X = -0.1;
export const KEYBOARD_Z = -1.0;
export const RISER = Y + 0.115;

export function desk({ o }: Bench) {
  const r = dice(5);
  // the top: glued staves, both ends held by a crosswise piece
  const slats = 5;
  const tones = ['#cd955b', '#c48a52', '#d6a067', '#ca9057', '#d29b62'];
  for (let i = 0; i < slats; i++) o.put(box(L - 0.16, 0.05, P / slats - 0.0015, 0.004, 2), 'wood', tones[i], at(CX, Y - 0.025, DESK.z0 + ((i + 0.5) * P) / slats));
  for (const s of [-1, 1]) o.put(box(0.08, 0.051, P, 0.011, 3), 'wood', '#bd834c', at(CX + s * (L / 2 - 0.04), Y - 0.025, CZ));
  // apron
  o.put(box(L - 0.12, 0.055, 0.022, 0.004), 'wood', '#b67c46', at(CX, Y - 0.077, DESK.z1 - 0.05));
  // the right legs: turned, splayed, with brass shoes, and the stretcher
  const px = DESK.x1 - 0.1;
  for (const z of [DESK.z0 + 0.08, DESK.z1 - 0.08]) {
    const s = z > CZ ? 1 : -1;
    o.put(rod([px + 0.03, 0.07, z + s * 0.02], [px - 0.01, Y - 0.05, z - s * 0.005], 0.019, 0.032, 18), 'wood', '#b67c46');
    o.put(rod([px + 0.036, 0, z + s * 0.024], [px + 0.029, 0.075, z + s * 0.0195], 0.015, 0.0195, 18), 'brass');
  }
  o.put(rod([px + 0.018, 0.17, DESK.z0 + 0.07], [px + 0.018, 0.17, DESK.z1 - 0.07], 0.012), 'wood', '#b67c46');
  // the drawers on the left, painted cream, with cup pulls
  const [gx, gl, ga, gp] = [DESK.x0 + 0.25, 0.42, 0.385, P - 0.07];
  o.put(box(gl, ga, gp, 0.012, 3), 'paintwork', COLOR.cream, at(gx, 0.06 + ga / 2, CZ));
  for (const x of [-1, 1]) for (const z of [-1, 1]) o.put(rod([gx + x * 0.17, 0, CZ + z * 0.22], [gx + x * 0.16, 0.065, CZ + z * 0.21], 0.013, 0.02), 'wood', '#8a5b3a');
  [0.115, 0.115, 0.115].forEach((a, i) => {
    const y = 0.06 + 0.012 + a / 2 + i * (a + 0.0085);
    o.put(box(gl - 0.03, a, 0.022, 0.01, 3), 'paintwork', '#f4ead2', at(gx, y, DESK.z1 - 0.025));
    const shell = lathe([[0.0, 0.0], [0.03, 0.0], [0.034, 0.006, 0.003], [0.031, 0.014], [0.016, 0.024, 0.008], [0, 0.026]], 24);
    o.put(shell, 'brass', '#ffffff', at(gx, y + 0.012, DESK.z1 - 0.013, Math.PI / 2, 0, 0, 1.25, 1, 0.7));
    o.put(plate(rectangle(0.075, 0.03, 0.004), 0.004, 0.0015), 'brass', '#ffffff', at(gx, y + 0.013, DESK.z1 - 0.013));
  });
  // a drawer left ajar, with paper sticking out
  o.put(box(0.16, 0.002, 0.03, 0.0005), 'paper', '#fbf5e6', at(gx + 0.06, 0.06 + 0.012 + 0.115 * 2 + 0.017 + 0.108, DESK.z1 - 0.004, 0.25, 0.08));

  // the monitor's shelf, with dividers and what is kept under it
  const rl = 1.12;
  o.put(box(rl, 0.024, 0.24, 0.008, 3), 'wood', '#d29f66', at(CENTER_X, RISER - 0.012, -1.345));
  for (const x of [-0.53, -0.2, 0.2, 0.53]) o.put(box(0.02, 0.092, 0.22, 0.004), 'wood', '#bd834c', at(CENTER_X + x, Y + 0.046, -1.348), { grainAxis: 'z' });
  // a strip of light under the shelf
  const colors = [COLOR.terracotta, COLOR.navy, COLOR.mustard, COLOR.green];
  for (let i = 0; i < 4; i++) o.put(box(0.24 - r() * 0.03, 0.016, 0.17, 0.003), 'paper', colors[i], at(CENTER_X - 0.365 + (r() - 0.5) * 0.02, Y + 0.009 + i * 0.0168, -1.34, 0, (r() - 0.5) * 0.12));
  // a router with its little lights
  o.put(box(0.2, 0.034, 0.12, 0.01, 3), 'plastic', '#2f3438', at(CENTER_X + 0.365, Y + 0.02, -1.33));
}

/** The lit strip under the monitor's shelf. */
export function ledStripUnderRiser({ o, ledStrip }: Bench) {
  o.put(box(1.04, 0.006, 0.008, 0.002), ledStrip, '#ffffff', at(CENTER_X, RISER - 0.028, -1.236), { shadowTone: false });
}

function lid(o: Assembly, l: number, a: number, esp: number, m: THREE.Matrix4) {
  o.sub(m, () => {
    o.put(plate(rectangle(l + 0.03, a + 0.036, 0.016), esp, 0.006, 3), 'plastic', '#2b2f34');
    o.put(plate(rectangle(l + 0.006, a + 0.006, 0.006), 0.004, 0.001), 'rubber', '#101214', at(0, 0.003, esp / 2 - 0.0005));
    o.put(bend(box(l * 0.72, a * 0.6, 0.04, 0.016, 3, 0.05), (p) => { if (p.z < 0) p.z *= 1 - 0.5 * Math.max(Math.abs(p.x) / (l * 0.36), Math.abs(p.y) / (a * 0.3)) ** 3; }), 'plastic', '#25292d', at(0, 0, -esp / 2 - 0.012));
  });
}
/** Size and pose of the screens; Room.tsx lays the live picture over them. */
export const SCREENS = {
  main: { l: 0.8, a: 0.45, m: at(CENTER_X, RISER + 0.33, -1.345, -0.05) },
  upper: { l: 0.66, a: 0.371, m: at(CENTER_X, 1.5, -1.42, 0.13) },
  tablet: { l: 0.25, a: 0.178, m: at(0.47, Y + 0.115, -1.12, -0.32, -0.34) },
};
export const FRONT = { main: 0.0148, upper: 0.0148, tablet: 0.0068 };

export function screens({ o, ledStrip }: Bench) {
  const M = SCREENS.main;
  lid(o, M.l, M.a, 0.026, M.m);
  // the monitor's foot: an oval base, a column with a cable pass
  o.put(lathe([[0, 0], [0.13, 0, 0.004], [0.13, 0.008, 0.004], [0.05, 0.014], [0, 0.014]], 40), 'metal', '#8f959a', at(CENTER_X, RISER, -1.355, 0, 0, 0, 1.2, 1, 0.72));
  o.put(box(0.055, 0.21, 0.02, 0.008, 3), 'metal', '#8f959a', at(CENTER_X, RISER + 0.11, -1.392, -0.08));
  o.put(cyl(0.006, 0.006, 0.003, 10), ledStrip, '#ffffff', M.m.clone().multiply(at(0.38, -0.236, 0.0135, Math.PI / 2, 0, 0, 0.5)), { shadowTone: false });
  const U = SCREENS.upper;
  lid(o, U.l, U.a, 0.024, U.m);
  // the wall arm
  o.put(box(0.12, 0.16, 0.014, 0.005), 'iron', COLOR.iron, at(CENTER_X, 1.5, -1.49));
  o.put(rod([CENTER_X, 1.52, -1.485], [CENTER_X, 1.5, -1.445], 0.014), 'iron', COLOR.iron);
  // the upper screen's cable down to the desk, held to the wall
  o.put(tube([[CENTER_X + 0.12, 1.34, -1.485], [CENTER_X + 0.2, 1.24, -1.49], [CENTER_X + 0.17, 1.05, -1.492], [CENTER_X + 0.24, 0.8, -1.49], [CENTER_X + 0.2, Y + 0.02, -1.485]], 0.0055, 40), 'rubber', '#26282b');

  // a tablet on a wooden stand
  const T = SCREENS.tablet;
  o.sub(T.m, () => {
    o.put(plate(rectangle(T.l + 0.024, T.a + 0.024, 0.014), 0.011, 0.004, 3), 'metal', '#6f757a');
    o.put(plate(rectangle(T.l + 0.016, T.a + 0.016, 0.01), 0.002, 0.0005), 'rubber', '#101214', at(0, 0, 0.0056));
  });
  o.put(box(0.2, 0.022, 0.09, 0.007, 3), 'wood', '#a97a4c', at(0.468, Y + 0.011, -1.115, 0, -0.34));
}

export function speakers({ o }: Bench) {
  for (const s of [-1, 1]) {
    o.sub(at(CENTER_X + s * 0.68, Y, -1.33, 0, -s * 0.2), () => {
      const [l, a, p] = [0.15, 0.27, 0.17];
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) o.put(cyl(0.011, 0.013, 0.014, 12), 'rubber', '#1e2022', at(x * 0.055, 0.007, z * 0.06));
      o.put(box(l, a, p, 0.012, 3), 'wood', '#9c6a42', at(0, 0.012 + a / 2, 0), { grainAxis: 'y' });
      o.put(plate(rectangle(l - 0.018, a - 0.018, 0.008), 0.008, 0.003), 'paintwork', '#2b2f33', at(0, 0.012 + a / 2, p / 2), { worn: 0.5 });
      const cone = (y: number, r: number) => {
        o.put(lathe([[r * 1.16, 0], [r * 1.2, 0.006, 0.002], [r * 1.04, 0.009, 0.002], [r, 0.003]], 36), 'metal', '#9aa0a4', at(0, y, p / 2 + 0.003, Math.PI / 2));
        o.put(lathe([[r * 1.02, 0.004], [r * 0.93, 0.011, 0.006], [r * 0.82, 0.004, 0.002], [r * 0.36, -0.012], [0, -0.012]], 36), 'rubber', '#33373a', at(0, y, p / 2 + 0.003, Math.PI / 2));
        o.put(lathe([[r * 0.36, -0.012], [r * 0.3, -0.002, 0.006], [0, 0.004]], 28), 'brass', '#ffffff', at(0, y, p / 2 + 0.003, Math.PI / 2));
      };
      cone(0.092, 0.05);
      cone(0.21, 0.026);
    });
  }
}

/** A mechanical keyboard, key by key. The space bar is the wide key of the last row. */
export function keyboard({ o, I, smoothPrint }: Bench) {
  o.sub(at(CENTER_X, Y + 0.008, KEYBOARD_Z, 0.05), () => {
    const u = 0.0272;
    const rows: [string, number][][] = [];
    let k = 0;
    const wide = [
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
      [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
      [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
      [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75],
      [1.5, 1.25, 1.25, 5.5, 1.25, 1.25, 1, 1, 1],
    ];
    for (const f of wide) rows.push(f.map((w) => [KEYCAPS[k++] ?? '', w]));
    const l = 15 * u + 0.022;
    o.put(box(l, 0.024, 5 * u + 0.022, 0.008, 3), 'enamel', '#efe5cf', at(0, 0.004, 0));
    o.put(box(l - 0.016, 0.004, 5 * u + 0.006, 0.001), 'paintwork', '#3a4043', at(0, 0.0155, 0));
    let n = 0;
    rows.forEach((f, j) => {
      let x = -7.5 * u;
      for (const [lettering, w] of f) {
        const special = w > 1 && lettering !== ' ';
        const color = lettering === 'Esc' ? COLOR.terracotta : lettering === '↵' ? COLOR.mustard : lettering === ' ' ? '#e8ddc4' : special || j === 4 ? '#7f9a90' : '#f6eeda';
        const cx = x + (w * u) / 2;
        const cz = (j - 2) * u;
        const tall = 0.0165 + Math.abs(j - 2) * 0.0009;
        const g = bend(box(w * u - 0.0024, tall, u - 0.0024, 0.0042, 2), (p) => {
          // a key narrows upwards and is dished on top
          if (p.y > 0) { p.x -= Math.sign(p.x) * 0.0026; p.z = p.z * 0.84 - 0.0008; }
        });
        o.put(g, 'plastic', color, at(cx, 0.0165 + tall / 2, cz, (j - 2) * -0.05), { worn: 0.6 });
        if (lettering.trim() && I.keycaps[n]) o.put(print(u * 0.62, u * 0.62, I.keycaps[n]), smoothPrint, color, at(cx - (w > 1 ? (w * u) / 2 - u / 2 : 0), 0.0167 + tall, cz - 0.0008, -Math.PI / 2 + (j - 2) * -0.05), { worn: 0, shadowTone: false });
        n++;
        x += w * u;
      }
    });
  });
  // a coiled cable to the shelf
  const pts: V3[] = [];
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    const a = t * TAU * 13;
    pts.push([CENTER_X - 0.12 + Math.sin(t * 2) * 0.03 + Math.cos(a) * 0.008, Y + 0.013 + Math.sin(a) * 0.008, lerp(-1.09, -1.215, t)]);
  }
  o.put(tube(pts, 0.0028, 420, 6), 'rubber', COLOR.terracotta);
}

export function deskThings({ o, I, paper, smoothPrint }: Bench) {
  const r = dice(88);
  // a felt desk mat, stitched
  o.put(box(0.92, 0.005, 0.36, 0.002, 1), 'thick', '#3d5a52', at(CENTER_X + 0.08, Y + 0.0025, -1.03));
  for (const z of [-1, 1]) for (let i = 0; i < 44; i++) o.put(box(0.012, 0.002, 0.0024, 0.0008, 1), 'paper', '#e4d6b4', at(CENTER_X + 0.08 - 0.44 + i * 0.0205, Y + 0.0056, -1.03 + z * 0.168), { worn: 0, shadowTone: false });
  // mouse
  o.put(bend(sphere(1, 26, 18), (p) => { p.y = Math.max(p.y, -0.12); p.x *= 1 - 0.14 * p.z; }), 'enamel', '#f3ead6', at(0.225, Y + 0.0085, -0.99, 0, 0.12, 0, 0.034, 0.03, 0.054));
  o.put(cyl(0.007, 0.007, 0.006, 14), 'rubber', '#33373a', at(0.222, Y + 0.036, -1.016, 0, 0.12, Math.PI / 2));
  // a ceramic mug with a bare-clay line, and the coffee
  o.sub(at(-0.55, Y, -0.985, 0, 0.5), () => {
    o.put(lathe([[0, 0.002], [0.04, 0.002], [0.045, 0.012, 0.006], [0.049, 0.09, 0.002], [0.047, 0.094, 0.002], [0.043, 0.09, 0.002], [0.041, 0.02, 0.006], [0, 0.014]], 40), 'enamel', COLOR.terracotta);
    o.put(lathe([[0.0445, 0.0], [0.0462, 0.004, 0.002], [0.0468, 0.024], [0.0455, 0.026]], 40), 'clay', '#d8bd97');
    o.put(new THREE.CircleGeometry(0.0425, 32), 'enamel', '#3b1d10', at(0, 0.08, 0, -Math.PI / 2), { worn: 0 });
    o.put(tube([[0.044, 0.078, 0], [0.072, 0.074, 0], [0.08, 0.05, 0], [0.066, 0.026, 0], [0.044, 0.024, 0]], 0.0072, 30, 12), 'enamel', COLOR.terracotta);
  });
  o.put(lathe([[0, 0], [0.062, 0, 0.002], [0.062, 0.006, 0.002], [0, 0.006]], 36), 'wood', '#a97a4c', at(-0.55, Y - 0.0005, -0.985));
  // a rubber duck
  o.sub(at(0.2, RISER, -1.31, 0, -0.55, 0, 0.88), () => {
    const am = '#f0bd3c';
    o.put(bend(sphere(1, 28, 20), (p) => { p.y = Math.max(p.y, -0.62); if (p.z < -0.3) p.y += (-p.z - 0.3) * 0.75; }), 'enamel', am, at(0, 0.028, 0, 0, 0, 0, 0.037, 0.034, 0.05));
    o.put(sphere(0.029, 26, 18), 'enamel', am, at(0, 0.078, 0.02));
    o.put(bend(sphere(1, 18, 12), (p) => { p.y *= 1 - 0.3 * Math.max(0, p.z); }), 'enamel', '#e0702c', at(0, 0.074, 0.05, 0.1, 0, 0, 0.015, 0.0065, 0.014));
    for (const s of [-1, 1]) {
      o.put(sphere(0.0052, 12, 10), 'enamel', '#1c1a18', at(s * 0.013, 0.086, 0.044));
      o.put(bend(sphere(1, 18, 12), (p) => { if (p.z < 0) p.y -= p.z * 0.5; }), 'enamel', '#e6b033', at(s * 0.036, 0.036, -0.006, 0, s * 0.15, 0, 0.008, 0.017, 0.028));
    }
  });
  // headphones on their stand
  o.sub(at(-0.945, Y, -1.08, 0, 0.75), () => {
    o.put(lathe([[0, 0], [0.062, 0, 0.004], [0.062, 0.012, 0.005], [0, 0.014]], 36), 'wood', '#8a5b3a');
    o.put(rod([0, 0.01, 0], [0, 0.245, 0], 0.008, 0.007), 'brass');
    o.put(plate(rectangle(0.03, 0.055, 0.012), 0.02, 0.006), 'wood', '#8a5b3a', at(0, 0.247, 0, 0, Math.PI / 2, Math.PI / 2));
    const arch: V3[] = Array.from({ length: 15 }, (_, i) => {
      const a = Math.PI * (i / 14);
      return [Math.cos(a) * 0.078, 0.18 + Math.sin(a) * 0.088, 0];
    });
    o.put(bend(tube(arch, 0.0095, 40, 12), (p) => { p.z *= 1.9; }), 'leather', '#4b5257');
    o.put(bend(tube(arch.slice(3, 12).map(([x, y, z]) => [x * 0.88, y - 0.008, z] as V3), 0.009, 30, 12), (p) => { p.z *= 1.8; }), 'fabric', '#e4d6b4');
    for (const s of [-1, 1]) {
      o.put(lathe([[0, 0], [0.036, 0, 0.006], [0.042, 0.014, 0.008], [0.036, 0.026, 0.004], [0, 0.026]], 32), 'enamel', COLOR.terracotta, at(s * 0.086, 0.158, 0, 0, 0, s * -Math.PI / 2 + s * 0.12));
      o.put(torus(0.028, 0.0125, 14, 30), 'leather', '#33383c', at(s * 0.074, 0.159, 0, 0, Math.PI / 2, 0));
    }
  });
  // a pen pot
  o.sub(at(0.665, Y, -1.0), () => {
    o.put(lathe([[0, 0], [0.036, 0, 0.004], [0.038, 0.088, 0.002], [0.034, 0.088, 0.002], [0.032, 0.008], [0, 0.008]], 32), 'clay', '#7f9a90');
    ['#c4553a', '#dca03a', '#28476f', '#2f6a4b', '#e9a9ae', '#23262b'].forEach((c, i) => {
      const a = i * 1.05;
      const b: V3 = [Math.cos(a) * 0.014, 0.012, Math.sin(a) * 0.014];
      const t: V3 = [Math.cos(a) * (0.034 + r() * 0.012), 0.135 + r() * 0.035, Math.sin(a) * (0.034 + r() * 0.012)];
      o.put(rod(b, t, 0.0048, 0.0048, 6), 'paintwork', c);
      const d = new THREE.Vector3(...t).sub(new THREE.Vector3(...b)).normalize();
      const p2: V3 = [t[0] + d.x * 0.013, t[1] + d.y * 0.013, t[2] + d.z * 0.013];
      o.put(rod(t, p2, 0.0047, 0.0012, 10), 'wood', '#e3c08d');
    });
  });
  // a dotted notebook with the pen on it
  o.sub(at(-0.79, Y, -0.99, 0, 0.24), () => {
    for (const s of [-1, 1]) o.put(bend(box(0.104, 0.012, 0.15, 0.003, 2, 0.02), (p) => { p.y += p.y > 0 ? 0.004 * Math.cos((p.x * s + 0.052) * 24) : 0; }), 'paper', '#f6eeda', at(s * 0.0525, 0.0085, 0));
    o.put(box(0.218, 0.004, 0.158, 0.0015), 'paper', '#23262b', at(0, 0.002, 0));
    o.put(print(0.2, 0.144, I.notebook, 10, 1).applyMatrix4(at(0, 0, 0, -Math.PI / 2)), paper, '#ffffff', at(0, 0.0196, 0), { shadowTone: false, worn: 0 });
    o.put(rod([0.02, 0.026, 0.055], [0.08, 0.026, -0.045], 0.0042, 0.0042, 14), 'enamel', '#28476f');
    o.put(rod([0.08, 0.026, -0.045], [0.0852, 0.0255, -0.0538], 0.0035, 0.001, 12), 'brass');
  });
  // notes on the screen's edge and on the desk
  o.put(print(0.066, 0.066, I.notes[0], 1, 4).applyMatrix4(at()), paper, '#ffffff', SCREENS.main.m.clone().multiply(at(-0.39, -0.165, 0.0162, 0.06, 0, 0.07)), { worn: 0 });
  o.put(box(0.07, 0.016, 0.07, 0.001), 'paper', '#a9cfa0', at(0.39, Y + 0.008, -0.93, 0, 0.3));
  o.put(print(0.069, 0.069, I.notes[2]), paper, '#ffffff', at(0.39, Y + 0.0168, -0.93, -Math.PI / 2, 0, 0.3), { worn: 0, shadowTone: false });
  // a succulent on the shelf
  o.sub(at(-0.565, RISER, -1.33), () => {
    o.put(lathe([[0, 0], [0.032, 0, 0.004], [0.042, 0.055, 0.002], [0.045, 0.056, 0.003], [0.045, 0.07, 0.003], [0.038, 0.07], [0.036, 0.058], [0, 0.058]], 32), 'clay', '#cf7f5c');
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996;
      const k = Math.sqrt((i + 1) / 26);
      o.put(bend(sphere(1, 12, 8), (p) => { p.x *= 1 - 0.4 * p.z; }), 'leaf', i < 8 ? '#a9c98d' : i < 18 ? '#86b07b' : '#74a06f', at(0, 0.064, 0, 0, a, 0).multiply(at(0, 0.03 * (1 - k) + 0.006, 0.034 * k, -1.25 + k * 0.95, 0, 0, 0.0105, 0.0048, 0.019)));
    }
  });
}

/** A jointed desk lamp, with its spring and counterweight. */
export const SPOT = { from: [0.62, 1.07, -1.17] as V3, to: [0.36, Y, -1.0] as V3 };
export function deskLamp({ o, ember }: Bench) {
  const color = COLOR.mustard;
  const foot: V3 = [0.69, Y, -1.36];
  const a: V3 = [0.69, Y + 0.05, -1.36];
  const b: V3 = [0.79, Y + 0.33, -1.385];
  const c: V3 = [0.655, Y + 0.58, -1.23];
  o.put(lathe([[0, 0], [0.075, 0, 0.004], [0.077, 0.016, 0.01], [0.024, 0.03, 0.01], [0.02, 0.05], [0, 0.05]], 40), 'enamel', color, at(...foot));
  const arm = (p: V3, q: V3) => {
    for (const s of [-0.012, 0.012]) o.put(rod([p[0] + s * 0.4, p[1], p[2] + s], [q[0] + s * 0.4, q[1], q[2] + s], 0.0052, 0.0052, 10), 'enamel', color);
    for (const q2 of [p, q]) o.put(cyl(0.013, 0.013, 0.036, 20), 'brass', '#ffffff', at(q2[0], q2[1], q2[2], Math.PI / 2, 0, 0));
  };
  arm(a, b);
  arm(b, c);
  // spring
  const spring: V3[] = Array.from({ length: 80 }, (_, i) => {
    const t = i / 79;
    const g = t * TAU * 10;
    return [lerp(a[0] + 0.012, b[0] - 0.03, t) + Math.cos(g) * 0.006, lerp(a[1] + 0.03, b[1] - 0.09, t), lerp(a[2], b[2], t) + Math.sin(g) * 0.006];
  });
  o.put(tube(spring, 0.0016, 220, 5), 'metal', '#c4c8cb');
  // the shade, turned to the desk
  const axis = new THREE.Vector3(...SPOT.from).sub(new THREE.Vector3(...SPOT.to)).normalize();
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...SPOT.from), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis), new THREE.Vector3(1, 1, 1));
  o.put(lathe([[0.092, -0.035], [0.094, -0.033, 0.001], [0.07, 0.022, 0.03], [0.034, 0.05, 0.015], [0.026, 0.085, 0.006], [0, 0.09]], 44, 6), 'enamel', color, m);
  o.put(lathe([[0.024, 0.048], [0.03, 0.044, 0.01], [0.066, 0.018, 0.03], [0.09, -0.034]].reverse() as [number, number, number?][], 44, 6), 'enamel', '#fff4dc', m, { shadowTone: false });
  o.put(sphere(0.028, 22, 16), ember, '#ffffff', m.clone().multiply(at(0, 0.004, 0)), { shadowTone: false });
}

/** The computer under the desk, with a glass side and its fans. */
export function tower({ o, ledStrip }: Bench) {
  o.sub(at(0.44, 0, -1.2, 0, -0.06), () => {
    const [l, a, p] = [0.17, 0.35, 0.36];
    o.put(box(l, a, p, 0.014, 3), 'paintwork', '#33383c', at(0, 0.025 + a / 2, 0), { worn: 0.5 });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) o.put(box(0.03, 0.026, 0.05, 0.006), 'rubber', '#1d1f21', at(x * 0.06, 0.013, z * 0.13));
    o.put(plate(rectangle(l - 0.024, a - 0.03, 0.012), 0.008, 0.003), 'paintwork', '#25292c', at(0, 0.025 + a / 2, p / 2), { worn: 0.4 });
    for (const y of [0.115, 0.27]) {
      o.put(torus(0.056, 0.0042, 10, 44), ledStrip, '#8fe0c8', at(0, y, p / 2 + 0.006), { shadowTone: false });
      for (let i = 0; i < 9; i++) o.put(bend(box(0.04, 0.018, 0.002, 0.0008, 1, 0.01), (q) => { q.z += q.y * 0.35; }), 'plastic', '#4a5054', at(0, y, p / 2 + 0.005, 0, 0, (i / 9) * TAU).multiply(at(0.03, 0, 0, 0, 0, 0.4)));
      o.put(cyl(0.014, 0.014, 0.006, 20), 'plastic', '#3a3f43', at(0, y, p / 2 + 0.007, Math.PI / 2));
    }
  });
}

/** The chair. Its origin is on the floor under the seat; it faces +Z. */
export function armchair({ o }: Bench, seat: number) {
  const est = '#b9674a';
  const piping = '#8d4530';
  for (let i = 0; i < 5; i++) {
    const g = (i / 5) * TAU + 0.31;
    o.sub(at(0, 0, 0, 0, g), () => {
      o.put(bend(box(0.215, 0.026, 0.034, 0.01, 3, 0.03), (p) => { const t = (p.x + 0.1075) / 0.215; p.y = p.y * (1.25 - t * 0.6) - t * 0.022; p.z *= 1.15 - t * 0.35; }), 'metal', '#a4a9ad', at(0.118, 0.077, 0));
      // a twin-wheel castor
      o.put(rod([0.21, 0.052, 0], [0.21, 0.03, 0], 0.006), 'metal', '#a4a9ad');
      for (const s of [-1, 1]) o.put(lathe([[0, -0.006], [0.02, -0.006, 0.002], [0.023, 0, 0.003], [0.02, 0.006, 0.002], [0, 0.006]], 24), 'rubber', '#2a2c2e', at(0.214, 0.0235, s * 0.0105, Math.PI / 2));
      o.put(bend(box(0.044, 0.018, 0.034, 0.008, 3), (p) => { p.y -= p.x * p.x * 9; }), 'plastic', '#2f3336', at(0.213, 0.042, 0));
    });
  }
  o.put(lathe([[0, 0.05], [0.036, 0.05, 0.006], [0.032, 0.1, 0.01], [0.021, 0.115], [0.02, 0.2], [0.013, 0.202], [0.013, seat - 0.06], [0, seat - 0.06]], 30), 'metal', '#8d9296');
  o.put(box(0.15, 0.026, 0.17, 0.01, 3), 'iron', COLOR.iron, at(0, seat - 0.068, 0));
  o.put(rod([0.07, seat - 0.07, 0.02], [0.17, seat - 0.077, 0.03], 0.005), 'metal', '#a4a9ad');
  o.put(sphere(0.011, 14, 10), 'rubber', '#2a2c2e', at(0.172, seat - 0.077, 0.03));
  // an upholstered seat with piping and a seam down the middle
  const [seatW, seatD] = [0.36, 0.34];
  o.put(box(seatW - 0.03, 0.018, seatD - 0.03, 0.008, 3), 'wood', '#8a5b3a', at(0, seat - 0.052, -0.012));
  o.put(cushion(seatW, 0.062, seatD, 0.2, 0.42), 'fabric', est, at(0, seat - 0.05, -0.012));
  const undo = (l: number, p: number, r: number, y: number): V3[] => {
    const s: V3[] = [];
    for (const [cx, cz, k] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) {
      const a = (k + i / 4) * (Math.PI / 2);
      s.push([cx * (l / 2 - r) + Math.cos(a) * r, y, cz * (p / 2 - r) + Math.sin(a) * r]);
    }
    return s;
  };
  o.put(tube(undo(seatW + 0.002, seatD + 0.002, 0.04, 0), 0.0055, 120, 8, true), 'leather', piping, at(0, seat - 0.022, -0.012));
  // the back: a bent-wood shell and the cushion in channels
  const curve = (p: THREE.Vector3) => { p.z += p.x * p.x * 1.15; p.z -= Math.max(0, p.y) * 0.16; };
  const ey = seat + 0.2;
  const ez = -0.19;
  o.put(bend(box(0.35, 0.29, 0.018, 0.008, 3, 0.03), (p) => { const k = Math.abs(p.x) / 0.175; const w = Math.abs(p.y) / 0.145; p.x *= 1 - 0.09 * w ** 4; p.y *= 1 - 0.09 * k ** 4; curve(p); }), 'wood', '#9c6a42', at(0, ey, ez), { grainAxis: 'x' });
  for (let i = 0; i < 3; i++) {
    const g = cushion(0.32, 0.042, 0.085, 0.3, 0.45);
    g.applyMatrix4(at(0, 0, 0, Math.PI / 2));
    o.put(bend(g, (p) => { p.y += (i - 1) * 0.0885; curve(p); }), 'fabric', est, at(0, ey, ez + 0.008));
  }
  for (const [x, y] of [[-0.12, 0.09], [0.12, 0.09], [-0.12, -0.09], [0.12, -0.09]]) o.put(lathe([[0, 0], [0.009, 0, 0.002], [0.008, 0.004, 0.003], [0, 0.005]], 16), 'brass', '#ffffff', at(x, ey + y, ez - 0.009 + x * x * 1.15 - Math.max(0, y) * 0.16, -Math.PI / 2));
  o.put(tube([[0, seat - 0.07, -0.06], [0, seat - 0.075, -0.17], [0, seat - 0.02, -0.225], [0, seat + 0.14, -0.208]], 0.0135, 30, 12), 'iron', COLOR.iron);
  // low arms, so the hands reach the keyboard
  for (const s of [-1, 1]) {
    o.put(tube([[s * 0.13, seat - 0.062, -0.05], [s * 0.2, seat - 0.055, -0.05], [s * 0.212, seat + 0.0, -0.055], [s * 0.212, seat + 0.082, -0.06]], 0.0095, 26, 10), 'iron', COLOR.iron);
    o.put(bend(box(0.046, 0.022, 0.17, 0.01, 3, 0.02), (p) => { p.y -= (p.z / 0.085) ** 2 * 0.006; }), 'wood', '#9c6a42', at(s * 0.212, seat + 0.092, -0.055));
  }
}
