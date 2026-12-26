/**
 * His shapes at rest, as distance fields. A stylised adult's proportions: nearly four heads, long legs, loose
 * shoulders. A smooth face (what is a line is painted, as on a resin miniature), a hoodie, straight trousers and
 * sneakers.
 */
import { ring, capsule, carve, ellipsoid, mix, profile, clamp01, smooth, weld, creases, type P3, type Crease } from '../craft/field';
import * as K from './shoes';
import { CB, M, HAND, SB } from './measures';

/* ---------------------------------------------------------------- head */

export function head(xs: number, y: number, z: number) {
  const x = Math.abs(xs);
  let d = ellipsoid(x, y - 0.878, z + 0.008, 0.095, 0.098, 0.104);
  d = weld(d, ellipsoid(x, y - 0.822, z - 0.012, 0.079, 0.08, 0.083), 0.045);
  // a jaw that narrows to the chin
  d = weld(d, ellipsoid(x, y - 0.758, z - 0.042, 0.032, 0.025, 0.035), 0.045);
  d = weld(d, ellipsoid(x - 0.04, y - 0.808, z - 0.052, 0.034, 0.03, 0.03), 0.04);
  // a small, upturned nose
  d = weld(d, capsule(x, y, z, [0, 0.838, 0.09], [0, 0.813, 0.104], 0.005, 0.0088), 0.016);
  // ear
  const ox = x - 0.0935 - (z + 0.004) * -0.3;
  let o = ellipsoid(ox, y - 0.834 - z * 0.12, z + 0.004, 0.0095, 0.0245, 0.0165);
  o = carve(o, -ellipsoid(ox - 0.0095, y - 0.837, z - 0.0005, 0.0062, 0.0155, 0.0095), 0.004);
  d = weld(d, o, 0.008);
  d = weld(d, capsule(x, y, z, [0, 0.64, -0.02], [0, 0.79, -0.014], 0.0365, 0.035), 0.02);
  return d;
}

/* ---------------------------------------------------------------- hand */

/** The arm's coordinates: s along it from the shoulder, b to the palm's side, z to the thumb. */
export const inArm = (x: number, y: number, z: number): P3 => {
  const px = x - M.shoulderX;
  const py = y - M.shoulderY;
  return [px * CB - py * SB, -px * SB - py * CB, z + 0.004];
};
export const WRIST = M.arm + M.forearm;
export const KNUCKLE = 0.044 * HAND;

const FINGERS = ([[0.0168, 0.033, 0.0079, 0.07], [0.0056, 0.037, 0.0081, 0.02], [-0.0056, 0.0345, 0.0078, -0.03], [-0.0162, 0.028, 0.007, -0.09]] as const).map(([z, comp, radius, opens]) => ({
  a: [0.04, -0.001, z] as P3,
  m: [0.044 + comp * 0.52, 0.0014, z + opens * comp * 0.5] as P3,
  f: [0.044 + comp, 0.0072, z + opens * comp] as P3,
  radius,
}));

/** The hand, its fingers full and nearly together; at the wrist it goes into the hoodie's cuff. */
export function hand(x: number, y: number, z: number) {
  const [s, b0, w0] = inArm(x, y, z);
  const t = (s - WRIST) / HAND;
  const b = b0 / HAND;
  const w = w0 / HAND;
  const wide = mix(0.013, 0.0152, clamp01(t / 0.044));
  const qx = Math.abs(t - 0.024) - 0.014;
  const qy = Math.abs(b) - 0.0028;
  const qz = Math.abs(w) - wide;
  let d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(0, Math.max(qx, qy, qz)) - 0.0092;
  let fingers = 1;
  for (const f of FINGERS) fingers = weld(fingers, weld(capsule(t, b, w, f.a, f.m, f.radius, f.radius), capsule(t, b, w, f.m, f.f, f.radius, f.radius * 0.86), 0.002), 0.0022);
  d = weld(d, fingers, 0.006);
  const pol = weld(capsule(t, b, w, [0.012, 0.003, 0.0155], [0.03, 0.007, 0.0305], 0.0102, 0.009), capsule(t, b, w, [0.03, 0.007, 0.0305], [0.0455, 0.0095, 0.0345], 0.009, 0.0077), 0.003);
  d = weld(d, pol, 0.008);
  d = weld(d, capsule(t, b, w, [-0.05, 0, 0], [0.012, 0, 0], 0.0185, 0.0165), 0.012);
  return d * HAND;
}

/* ---------------------------------------------------------------- hoodie */

export const WAIST_HEM = 0.418;
const BAND = 0.03;
const hoodieX = profile([[0.4, 0.106], [0.44, 0.107], [0.462, 0.114], [0.5, 0.1085], [0.55, 0.1075], [0.6, 0.1105], [0.63, 0.106], [0.655, 0.0925], [0.68, 0.071], [0.705, 0.052], [0.73, 0.046]]);
const hoodieZ = profile([[0.4, 0.086], [0.44, 0.087], [0.462, 0.0925], [0.5, 0.0845], [0.55, 0.0805], [0.6, 0.083], [0.635, 0.079], [0.662, 0.0695], [0.685, 0.058], [0.705, 0.05], [0.73, 0.046]]);
const hoodieC = profile([[0.4, -0.005], [0.46, 0], [0.55, 0.004], [0.62, 0], [0.68, -0.01], [0.73, -0.014]]);

const BODY_CREASES: Crease[] = [
  // the cloth left over above the band
  { a: [-0.1, 0.476, 0.03], b: [-0.03, 0.468, 0.086], wide: 0.008, back: 0.0042 },
  { a: [0.1, 0.482, 0.03], b: [0.034, 0.47, 0.086], wide: 0.008, back: 0.0042 },
  { a: [-0.104, 0.506, 0.01], b: [-0.066, 0.494, 0.066], wide: 0.0075, back: 0.0036 },
  { a: [0.104, 0.512, 0.01], b: [0.07, 0.5, 0.062], wide: 0.0075, back: 0.0036 },
  // from the armpit to the chest and to the back
  { a: [-0.102, 0.61, 0.034], b: [-0.05, 0.575, 0.082], wide: 0.009, back: 0.0042 },
  { a: [0.102, 0.61, 0.034], b: [0.054, 0.578, 0.081], wide: 0.009, back: 0.0042 },
  { a: [-0.102, 0.605, -0.034], b: [-0.03, 0.56, -0.078], wide: 0.01, back: 0.0044 },
  { a: [0.102, 0.605, -0.034], b: [0.034, 0.555, -0.078], wide: 0.01, back: 0.0044 },
  { a: [-0.09, 0.482, -0.046], b: [0.02, 0.474, -0.084], wide: 0.009, back: 0.0044 },
  { a: [0.094, 0.5, -0.04], b: [0.0, 0.492, -0.08], wide: 0.009, back: 0.0036 },
];
/** The sleeve's creases, in the arm's coordinates: inside the elbow, and the cloth gathered above the cuff. */
const SLEEVE_CREASES: Crease[] = [
  { a: [0.03, 0.036, 0.022], b: [0.074, 0.016, 0.042], wide: 0.008, back: 0.0036 },
  { a: [0.118, 0.03, 0.026], b: [0.134, -0.016, 0.034], wide: 0.0075, back: 0.004 },
  { a: [0.14, 0.032, 0.02], b: [0.15, -0.012, 0.034], wide: 0.007, back: 0.0036 },
  { a: [0.12, 0.026, -0.028], b: [0.142, -0.02, -0.03], wide: 0.008, back: 0.004 },
  { a: [0.192, 0.034, 0.012], b: [0.202, -0.02, 0.03], wide: 0.007, back: 0.0036 },
  { a: [0.206, 0.03, -0.018], b: [0.2, -0.028, -0.016], wide: 0.007, back: 0.0036 },
  { a: [0.216, 0.026, 0.02], b: [0.222, -0.02, 0.024], wide: 0.006, back: 0.003 },
];
export const CUFF_S = WRIST - 0.024;

/** The kangaroo pocket's outline, seen from the front: < 0 inside. */
export const pocket = (x: number, y: number) => {
  const ax = Math.abs(x);
  const k = smooth(0.488, 0.532, y);
  return Math.max(ax - mix(0.071, 0.046, k), y - 0.535, 0.456 - y);
};
const ang = Math.atan2;

export function hoodie(x: number, y: number, z: number) {
  const wx = hoodieX(y);
  const wz = hoodieZ(y);
  const cz = z - hoodieC(y);
  const a = x / wx;
  const c = cz / wz;
  const k0 = Math.sqrt(a * a + c * c) || 1e-6;
  const k1 = Math.sqrt((a / wx) ** 2 + (c / wz) ** 2) || 1e-6;
  let body = ((k0 * (k0 - 1)) / k1) * mix(1, 0.7, smooth(0.63, 0.68, y));
  const band = smooth(WAIST_HEM + BAND + 0.003, WAIST_HEM + BAND - 0.002, y);
  body += creases(BODY_CREASES, x, y, z) * (1 - band) + Math.sin(x * 42 + y * 17) * Math.sin(y * 30 + z * 19) * 0.0012 * (1 - band);
  body += band * Math.cos(ang(x, z) * 58) * 0.0008;
  const [s, b, w] = inArm(Math.abs(x), y, z);
  // a wide sleeve that narrows and gathers before the ribbed cuff
  const r = mix(0.0375, 0.0315, clamp01(s / 0.2)) + 0.0032 * Math.exp(-(((s - 0.212) / 0.018) ** 2)) - 0.0052 * smooth(CUFF_S - 0.006, CUFF_S + 0.003, s);
  let sleeve = (Math.hypot(Math.min(0, s), b - 0.001, w) - r) * 0.94;
  const cuff = smooth(CUFF_S, CUFF_S + 0.003, s);
  sleeve += creases(SLEEVE_CREASES, s, b, w) * (1 - cuff) + cuff * Math.cos(ang(b, w) * 15) * 0.0009;
  let d = weld(body, carve(sleeve, s - (WRIST + 0.004), 0.004), 0.03);
  // the kangaroo pocket: one more layer on top
  if (z > 0) d = Math.min(d, carve(d - 0.0036, pocket(x, y), 0.0034));
  d = carve(d, WAIST_HEM - y, 0.005);
  d = carve(d, -Math.max(body + 0.009, y - (WAIST_HEM + 0.022)), 0.003);
  // the sleeve's mouth
  d = carve(d, -Math.max(Math.hypot(b, w) - 0.0178, WRIST - 0.005 - s), 0.003);
  // neckline
  const gy = y - (0.694 - (z + 0.012) * 0.34);
  d = carve(d, gy, 0.006);
  d = carve(d, -Math.max(ellipsoid(x, y - 0.71, z + 0.012, 0.045, 0.06, 0.043), 0.655 - y), 0.004);
  return weld(d, hood(x, y, z), 0.007);
}

/** The hood lying on the back: its edge goes round the neck, crosses under the chin and hangs behind. */
function hood(x: number, y: number, z: number) {
  const ax = Math.abs(x);
  const gy = y - (0.7 - (z + 0.012) * 0.42);
  let d = ring(x, gy, z + 0.013, 0.053, 0.054, 0.0125, 0.0185);
  // the two flaps come down in a V
  d = weld(d, capsule(ax, y, z, [0.04, 0.694, 0.032], [0.007, 0.668, 0.062], 0.0125, 0.0085), 0.012);
  // the bag of cloth behind
  let bag = ellipsoid(x, y - 0.672 - ax * 0.12, z + 0.079, 0.073, 0.046, 0.032);
  bag = weld(bag, ellipsoid(x, y - 0.632, z + 0.088, 0.036, 0.034, 0.018), 0.03);
  bag += 0.0034 * Math.exp(-(((y - 0.658 + ax * 0.25) / 0.007) ** 2)) + 0.0028 * Math.exp(-(((y - 0.68 + ax * 0.2) / 0.006) ** 2));
  d = weld(d, bag, 0.016);
  // the hood's mouth: a gap between the neck and the cloth
  return carve(d, -ellipsoid(x, y - 0.73, z + 0.064, 0.052, 0.036, 0.021), 0.008);
}

/** The hood's strings: they leave the eyelets and hang on the chest. */
export function drawstrings(xs: number, y: number, z: number) {
  const l = xs > 0 ? 1 : -1;
  const x = Math.abs(xs);
  const end = l > 0 ? 0.6 : 0.609;
  const pz = (yy: number) => hoodieZ(yy) + hoodieC(yy) + 0.0045;
  const pts: P3[] = [[0.0145, 0.672, 0.0735], [0.0205, 0.655, pz(0.655) + 0.002], [0.0225, 0.63, pz(0.63)], [0.0215 + l * 0.002, end, pz(end)]];
  let d = 1;
  for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, capsule(x, y, z, pts[i], pts[i + 1], 0.0028, 0.0028));
  const p = pts[3];
  return Math.min(d, capsule(x, y, z, [p[0], p[1] + 0.001, p[2]], [p[0], p[1] - 0.011, p[2]], 0.0037, 0.0037));
}

/* ---------------------------------------------------------------- trousers */

export const HEM = 0.052;
const leg = (l: 1 | -1) => ({
  h: [l * M.hipX, M.hipY, -0.002] as P3,
  j: [l * (M.hipX + 0.002), M.hipY - M.thigh, 0.003] as P3,
  t: [l * (M.hipX + 0.002), 0.045, -0.004] as P3,
});
const LEG_L = leg(1);
const LEG_R = leg(-1);
const par = (a: P3, b: P3, wide: number, back: number): Crease[] => [{ a, b, wide, back }, { a: [-a[0], a[1] + 0.005, a[2]], b: [-b[0], b[1] - 0.004, b[2]], wide, back }];
const TROUSER_CREASES: Crease[] = [
  ...par([0.016, 0.396, 0.05], [0.09, 0.424, 0.038], 0.008, 0.004),
  ...par([0.016, 0.372, 0.048], [0.074, 0.386, 0.05], 0.007, 0.003),
  ...par([0.02, 0.256, 0.036], [0.086, 0.25, 0.032], 0.0075, 0.0032),
  ...par([0.02, 0.244, -0.034], [0.088, 0.24, -0.03], 0.009, 0.005),
  ...par([0.024, 0.218, -0.036], [0.084, 0.222, -0.032], 0.0075, 0.0036),
  ...par([0.014, 0.104, 0.03], [0.09, 0.096, 0.028], 0.0072, 0.0042),
  ...par([0.024, 0.124, 0.04], [0.09, 0.118, 0.018], 0.0062, 0.003),
  ...par([0.016, 0.084, 0.03], [0.09, 0.078, 0.028], 0.0062, 0.0036),
  ...par([0.016, 0.108, -0.032], [0.09, 0.116, -0.028], 0.008, 0.004),
];
export function trousers(x: number, y: number, z: number) {
  const one = (q: typeof LEG_L) => weld(capsule(x, y, z, q.h, q.j, 0.0535, 0.0425), capsule(x, y, z, q.j, q.t, 0.0425, 0.0385), 0.014);
  const near = one(x > 0 ? LEG_L : LEG_R);
  let d = weld(near, one(x > 0 ? LEG_R : LEG_L), 0.005);
  d = weld(d, ellipsoid(x, y - 0.46, z - 0.001, 0.094, 0.05, 0.07), 0.026);
  d = weld(d, ellipsoid(Math.abs(x) - 0.042, y - 0.428, z + 0.03, 0.043, 0.042, 0.037), 0.022);
  d += creases(TROUSER_CREASES, x, y, z);
  const full = d;
  d = carve(d, HEM - y, 0.003);
  // the hem's seam: a groove just above it
  d += 0.0012 * Math.exp(-(((y - HEM - 0.013) / 0.0016) ** 2));
  return carve(d, -Math.max(full + 0.0075, y - 0.074), 0.003);
}

/* ---------------------------------------------------------------- sneakers: shoes.ts, brought to this foot's size */

const SHOE_SCALE = 0.9;
const resized = (f: (x: number, y: number, z: number) => number) => (x: number, y: number, z: number) => f((Math.abs(x) - M.hipX) / SHOE_SCALE, y / SHOE_SCALE, (z + 0.002) / SHOE_SCALE) * SHOE_SCALE;
export const sole = resized(K.sole);
export const upperShoe = resized((x, y, z) => Math.min(K.upperShoe(x, y, z), K.tongue(x, y, z)));
/** The sock ends just above the ankle: any higher, it would poke through the trousers as the foot turns. */
export const sock = resized((x, y, z) => carve(K.sock(x, y, z), y - 0.076, 0.004));
export const laces = resized((x, y, z) => carve(K.laces(x, y, z), y - 0.064, 0.002));
/** Where the green of the heel patch goes, in the foot's coordinates. */
export const heelPatch = (y: number, z: number) => Math.max((z + 0.002) / SHOE_SCALE + 0.02 + (y / SHOE_SCALE - 0.03) * 0.3, y / SHOE_SCALE - 0.066);
