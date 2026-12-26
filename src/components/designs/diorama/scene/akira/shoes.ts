/**
 * His sneakers at rest, as distance fields, modelled on a foot centred on x = 0: a two-layer sole, a stitched
 * upper with a padded collar, the tongue, the sock and the laces with their bow. shapes.ts brings them to his size.
 */
import { capsule, carve, clamp01, ellipsoid, mix, profile, ring, smooth, weld, type P3 } from '../craft/field';

const plan2d = (x: number, z: number, gap: number) => {
  const c = (cx: number, cz: number, r: number) => Math.hypot(x - cx, z - cz) - r - gap;
  let d = c(0, -0.021, 0.0275);
  d = weld(d, c(0.003, 0.018, 0.0265), 0.03);
  d = weld(d, c(0.003, 0.055, 0.0345), 0.03);
  return weld(d, c(-0.002, 0.086, 0.028), 0.026);
};
/** The toe rises a little off the floor. */
const toe = (z: number) => 0.007 * smooth(0.055, 0.115, z);

export const SOLE = 0.0205;
export function sole(lx: number, y: number, z: number) {
  const ly = y - toe(z);
  const r = 0.0055;
  const a = plan2d(lx, z, 0.0042) + r;
  const b = Math.abs(ly - SOLE / 2) - SOLE / 2 + r;
  // a deep groove that parts the sole in two layers
  const groove = 0.0011 * Math.exp(-(((ly - 0.0125) / 0.0011) ** 2));
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)) - r + groove;
}

const vamp = (lx: number, ly: number, z: number) => {
  let d = ellipsoid(lx, ly - 0.045, z + 0.017, 0.0305, 0.05, 0.0335);
  d = weld(d, capsule(lx, ly, z, [0, 0.052, 0.006], [0.002, 0.034, 0.058], 0.0275, 0.0265), 0.02);
  d = weld(d, ellipsoid(lx - 0.0005, ly - 0.027, z - 0.072, 0.0325, 0.0232, 0.0415), 0.016);
  return weld(d, ellipsoid(lx, ly - 0.03, z + 0.021, 0.0288, 0.034, 0.03), 0.014);
};
const shoeMouth = (ly: number, z: number) => ly - 0.0745 - Math.max(0, -z - 0.03) * 0.5 + Math.max(0, z) * 0.18;

export function upperShoe(lx: number, y: number, z: number) {
  const ly = y - toe(z);
  const full = vamp(lx, ly, z);
  let d = carve(full, 0.014 - ly, 0.004);
  d = carve(d, shoeMouth(ly, z), 0.005);
  d = carve(d, -Math.max(ellipsoid(lx, ly - 0.075, z + 0.014, 0.0235, 0.03, 0.0265), 0.05 - ly), 0.004);
  // stitched overlays: toe cap and heel counter, a millimetre above
  const toeCap = carve(full - 0.0014, 0.083 - z - Math.abs(lx) * 0.3, 0.0016);
  const heelCounter = carve(carve(full - 0.0014, z + 0.02 + (ly - 0.03) * 0.3, 0.0016), ly - 0.066, 0.0016);
  d = Math.min(d, carve(Math.min(toeCap, heelCounter), 0.014 - ly, 0.003));
  // padded collar
  return weld(d, ring(lx, shoeMouth(ly, z) + 0.001, z + 0.0145, 0.0262, 0.0292, 0.0052, 0.0062), 0.004);
}

/** The tongue, and the sock that shows above it. */
export function tongue(lx: number, y: number, z: number) {
  const cz = z - 0.0125 + (y - 0.075) * 0.42;
  const qx = Math.abs(lx) - 0.0125;
  const qy = Math.abs(y - 0.072) - 0.014;
  const qz = Math.abs(cz) - 0.0008;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(0, Math.max(qx, qy, qz)) - 0.0042;
}
export function sock(lx: number, y: number, z: number) {
  const ribbed = Math.cos(Math.atan2(lx, z + 0.01) * 22) * 0.0006;
  return carve(Math.hypot(lx, (z + 0.008) * 0.96) - 0.0262 + ribbed, Math.abs(y - 0.085) - 0.03, 0.003);
}

/** The instep's height at (lx, z), looked for in the field itself. */
function chest(lx: number, z: number) {
  let y = 0.11;
  for (let i = 0; i < 60; i++) {
    const d = vamp(lx, y - toe(z), z);
    if (d < 0.0002) break;
    y -= Math.max(0.0003, d * 0.7);
  }
  return y;
}
export const HOLES = 4;
/** Where each run of the lace passes, from the toe to the shin. */
export const hole = (i: number) => {
  const t = i / (HOLES - 1);
  const z = mix(0.072, 0.038, t);
  const l = mix(0.0125, 0.0165, t);
  return { z, l, mid: chest(0, z), side: chest(l, z) };
};
const LACE: [P3, P3, P3][] = Array.from({ length: HOLES }, (_, i) => {
  const { z, l, mid, side } = hole(i);
  const crooked = i % 2 ? 0.0026 : -0.0026;
  return [[-l, side, z - crooked], [0, mid + 0.0022, z], [l, side, z + crooked]];
});
const BOW = { z: 0.0275, y: chest(0, 0.0275) + 0.0035 };
export function laces(lx: number, y: number, z: number) {
  let d = 1;
  for (const [a, b, c] of LACE) d = Math.min(d, weld(capsule(lx, y, z, a, b, 0.0029, 0.0029), capsule(lx, y, z, b, c, 0.0029, 0.0029), 0.002));
  // the bow: two fallen loops, two ends and the knot
  const ax = Math.abs(lx);
  const vy = y - BOW.y;
  const vz = z - BOW.z;
  const nx = (ax - 0.013) * 0.9 + vy * 0.44;
  const nz = vz - 0.003 - (ax - 0.013) * 0.35;
  const bowLoop = Math.hypot(Math.sqrt((nx / 1.5) ** 2 + nz ** 2) - 0.0062, (vy * 0.9 - (ax - 0.013) * -0.44) * 0.9) - 0.0025;
  d = Math.min(d, bowLoop);
  d = Math.min(d, capsule(ax, y, z, [0.002, BOW.y, BOW.z], [0.017, BOW.y - 0.0105, BOW.z + 0.019], 0.0023, 0.0023));
  return Math.min(d, ellipsoid(lx, vy - 0.0005, vz, 0.0052, 0.0042, 0.0042));
}
