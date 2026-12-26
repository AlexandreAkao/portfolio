/**
 * His meshes, taken from the fields of shapes.ts: each vertex tied to the bones, and the folds' shade baked into the
 * colours. Plain numbers and no three.js: the worker (bake.worker.ts) makes them, piece by piece, while the page goes
 * on, and body.ts dresses the rig with them.
 */
import { clamp01, join, meshField, mirror, smooth, type Field, type FieldMesh, type P3 } from '../craft/field';
import { hair, scalpCap } from './hair';
import { FACE_BOX, M, NAMES, SKIN } from './measures';
import * as F from './shapes';

export const COLORS = {
  hoodie: '#23604a',
  cord: '#f1e6cf',
  trousers: '#39435a',
  sneakers: '#f3ecdf',
  detail: '#23604a',
  sole: '#efe6d6',
  hair: '#2a2020',
  rim: '#8a6548',
  print: '#f1e6cf',
};

/** A mesh ready for the GPU. The hair and the glasses ride on the head's bone, so they carry no weights. */
export interface Piece extends FieldMesh {
  color?: Float32Array<ArrayBuffer>;
  skinIndex?: Uint8Array<ArrayBuffer>;
  skinWeight?: Float32Array<ArrayBuffer>;
  uv?: Float32Array<ArrayBuffer>;
  valley?: Float32Array<ArrayBuffer>;
}

type Weights = (x: number, y: number, z: number, put: (bone: string, w: number) => void) => void;
const BONE_INDEX = Object.fromEntries(NAMES.map((n, i) => [n, i]));


/** #rrggbb as linear light, 0..1. */
function linear(hex: string): P3 {
  return [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as P3;
}

/** Adds the weights and, in the vertex colour, the folds' shade (the `shadowTone` where something is close). */
function dress(m: FieldMesh, weights: Weights, neighbors: Field[], color: (x: number, y: number, z: number) => string, shadowTone: string, reach = 1): Piece {
  const n = m.pos.length / 3;
  const skinIndex = new Uint8Array(n * 4);
  const skinWeight = new Float32Array(n * 4);
  const out = new Float32Array(n * 3);
  const list: [string, number][] = [];
  const steps = [0.004, 0.011, 0.024, 0.046].map((v) => v * reach);
  const dark = linear(shadowTone);
  const tones = new Map<string, P3>();
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
    list.length = 0;
    weights(x, y, z, (o, w) => w > 0.001 && list.push([o, w]));
    list.sort((a, b) => b[1] - a[1]);
    let t = 0;
    for (let k = 0; k < Math.min(4, list.length); k++) t += list[k][1];
    for (let k = 0; k < Math.min(4, list.length); k++) {
      skinIndex[i * 4 + k] = BONE_INDEX[list[k][0]];
      skinWeight[i * 4 + k] = list[k][1] / t;
    }
    let occluded = 0;
    let weight = 1;
    for (const h of steps) {
      let d = 1;
      for (const v of neighbors) d = Math.min(d, v(x + m.nor[i * 3] * h, y + m.nor[i * 3 + 1] * h, z + m.nor[i * 3 + 2] * h));
      occluded += weight * clamp01((h - d) / h, 0, 1.4);
      weight *= 0.7;
    }
    const s = clamp01(occluded / 1.9) * 0.85;
    const name = color(x, y, z);
    let tone = tones.get(name);
    if (!tone) tones.set(name, (tone = linear(name)));
    for (let k = 0; k < 3; k++) out[i * 3 + k] = tone[k] * (1 + (dark[k] - 1) * s);
  }
  return { ...m, color: out, skinIndex, skinWeight };
}

/* ------------------------------------------------------------------ weights */

const side = (x: number) => (x > 0 ? 'L' : 'R');

const handWeights: Weights = (x, y, z, put) => {
  const l = side(x);
  const [s, , w] = F.inArm(Math.abs(x), y, z);
  const t = s - F.WRIST;
  const wristPart = smooth(-0.012, 0.006, t);
  const pol = smooth(0.019, 0.025, w) * (t < 0.038 ? 1 : smooth(0.0255, 0.028, w)) * smooth(0.004, 0.014, t);
  const ded = smooth(F.KNUCKLE - 0.006, F.KNUCKLE + 0.006, t);
  const pon = smooth(F.KNUCKLE + 0.0135, F.KNUCKLE + 0.0215, t);
  put(`elbow${l}`, 1 - wristPart);
  put(`wrist${l}`, wristPart * (1 - pol) * (1 - ded));
  put(`thumb${l}`, wristPart * pol);
  put(`fingers${l}`, wristPart * (1 - pol) * ded * (1 - pon));
  put(`ends${l}`, wristPart * (1 - pol) * ded * pon);
};

const hoodieWeights: Weights = (x, y, z, put) => {
  const l = side(x);
  const [s, b] = F.inArm(Math.abs(x), y, z);
  // the sleeve ends at its own radius; from there inwards it is torso
  const sleevePart = smooth(-0.03, 0.034, s) * (1 - smooth(0.037, 0.05, b));
  const elbowPart = sleevePart * smooth(M.arm - 0.024, M.arm + 0.024, s);
  const wristPart = elbowPart * smooth(F.WRIST - 0.02, F.WRIST + 0.01, s) * 0.4;
  const col = smooth(0.44, 0.53, y);
  const chestPart = smooth(0.525, 0.61, y);
  // the front hem goes with the thigh: seated, the cloth rests on the lap
  const lap = (1 - sleevePart) * smooth(0.5, 0.43, y) * smooth(-0.02, 0.05, z) * 0.72;
  const fE = smooth(-0.03, 0.03, x);
  // the hood and the collar follow the neck a little
  const collar = smooth(0.675, 0.72, y) * 0.3;
  put('hipL', lap * fE);
  put('hipR', lap * (1 - fE));
  put(`shoulder${l}`, sleevePart - elbowPart);
  put(`elbow${l}`, elbowPart - wristPart);
  put(`wrist${l}`, wristPart);
  put('pelvis', (1 - sleevePart - lap) * (1 - col));
  put('spine', (1 - sleevePart - lap) * col * (1 - chestPart));
  put('chest', (1 - sleevePart) * chestPart * (1 - collar));
  put('neck', (1 - sleevePart) * chestPart * collar);
};

const trouserWeights: Weights = (x, y, _z, put) => {
  const f = smooth(-0.01, 0.01, x);
  const per = smooth(0.468, 0.394, y);
  const jy = M.hipY - M.thigh;
  const joe = smooth(jy + 0.028, jy - 0.028, y);
  put('pelvis', 1 - per);
  put('hipL', per * f * (1 - joe));
  put('hipR', per * (1 - f) * (1 - joe));
  put('kneeL', per * f * joe);
  put('kneeR', per * (1 - f) * joe);
};

const headWeights: Weights = (x, y, z, put) => {
  const outside = smooth(0.04, 0.052, Math.hypot(x, z + 0.014));
  const headPart = Math.max(outside * smooth(0.7, 0.72, y), smooth(0.735, 0.775, y));
  const feet = smooth(0.665, 0.705, y);
  put('chest', (1 - headPart) * (1 - feet));
  put('neck', (1 - headPart) * feet);
  put('head', headPart);
};
const shoeWeights: Weights = (x, _y, _z, put) => put(`foot${side(x)}`, 1);

/* ------------------------------------------------------------------ pieces */

/** The field's front at (x, y), looked for from outside in. */
export function front(f: Field, x: number, y: number, z0 = 0.2) {
  let z = z0;
  for (let i = 0; i < 80; i++) {
    const d = f(x, y, z);
    if (d < 0.0002) break;
    z -= Math.max(0.0003, d * 0.7);
  }
  return z;
}

/** The sheet of the `</>` on his chest: laid on the cloth, tied to the same bones. */
function print(): Piece {
  const [nu, nv, width, height] = [22, 11, 0.056, 0.028];
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  const e = 0.001;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const [x, y] = [(i / nu - 0.5) * width, 0.583 + (0.5 - j / nv) * height];
      const z = front(F.hoodie, x, y, 0.13);
      const [a, b, c] = [F.hoodie(x + e, y, z) - F.hoodie(x - e, y, z), F.hoodie(x, y + e, z) - F.hoodie(x, y - e, z), F.hoodie(x, y, z + e) - F.hoodie(x, y, z - e)];
      const l = Math.hypot(a, b, c) || 1;
      pos.push(x, y, z + 0.0009);
      nor.push(a / l, b / l, c / l);
      uv.push(i / nu, 1 - j / nv);
      if (i < nu && j < nv) {
        const o = j * (nu + 1) + i;
        idx.push(o, o + nu + 1, o + 1, o + nu + 1, o + nu + 2, o + 1);
      }
    }
  const m: FieldMesh = { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  return { ...dress(m, hoodieWeights, [], () => '#ffffff', '#ffffff'), uv: new Float32Array(uv) };
}

const bothSides = (f: Field): Field => (x, y, z) => f(Math.abs(x), y, z);
const onFeet = (f: Field, max: number, h: number, min = -0.002) => {
  const m = meshField(f, [0.004, min, -0.06], [0.098, max, 0.118], h);
  return join([m, mirror(m)]);
};
const SNEAKERS = [F.sole, F.upperShoe, F.laces];

/** Each piece by itself, so the workers share them out. `k` stretches the grid: 1 whole, more for phones. */
export const FIGURE = {
  head: (k: number): Piece => {
    const m = meshField(F.head, [-0.12, 0.65, -0.13], [0.12, 0.99, 0.13], 0.0048 * k);
    const uv = new Float32Array((m.pos.length / 3) * 2);
    for (let i = 0; i < uv.length / 2; i++) {
      const [x, y, z] = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2]];
      uv[i * 2] = z < -0.01 ? (x > 0 ? 1 : 0) : (x - FACE_BOX.x) / FACE_BOX.side;
      uv[i * 2 + 1] = (y - FACE_BOX.y) / FACE_BOX.side;
    }
    return { ...dress(m, headWeights, [F.head, scalpCap, F.hoodie], () => '#ffffff', '#b8694c'), uv };
  },
  hands: (k: number): Piece => {
    const m = meshField(F.hand, [0.215, 0.37, -0.034], [0.325, 0.5, 0.046], 0.0026 * k);
    return dress(join([m, mirror(m)]), handWeights, [bothSides(F.hand), F.hoodie], () => SKIN, '#c98a6a', 0.6);
  },
  hoodie: (k: number): Piece => dress(meshField(F.hoodie, [-0.28, 0.4, -0.13], [0.28, 0.745, 0.12], 0.0042 * k), hoodieWeights, [F.hoodie], () => COLORS.hoodie, '#4a6a66'),
  trousers: (k: number): Piece => dress(meshField(F.trousers, [-0.12, 0.04, -0.09], [0.12, 0.52, 0.09], 0.0054 * k), trouserWeights, [F.trousers, F.hoodie], () => COLORS.trousers, '#5a5f78'),
  sole: (k: number): Piece => dress(onFeet(F.sole, 0.034, 0.0042 * k), shoeWeights, SNEAKERS, () => COLORS.sole, '#9a8874', 0.6),
  sneakers: (k: number): Piece => dress(join([onFeet(F.upperShoe, 0.09, 0.0038 * k), onFeet(F.sock, 0.11, 0.0046 * k, 0.05), onFeet(F.laces, 0.082, 0.0024 * k, 0.04)]), shoeWeights, SNEAKERS, (_x, y, z) => (F.heelPatch(y, z) < 0 && y < 0.062 ? COLORS.detail : COLORS.sneakers), '#8f7d6c', 0.5),
  drawstrings: (k: number): Piece => dress(meshField(F.drawstrings, [-0.034, 0.58, 0.05], [0.034, 0.685, 0.11], 0.0024 * k), hoodieWeights, [F.hoodie], () => COLORS.cord, '#8a7d68', 0.5),
  print,
  hair: (k: number): Piece => hair(0.0037 * k),
};
export type PieceName = keyof typeof FIGURE;
