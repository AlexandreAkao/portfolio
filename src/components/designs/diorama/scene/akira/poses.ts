/** His poses as targets for hands, feet and torso, and the small life of each (breathing, typing, waving). */
import { M } from './measures';
import { KEYS, type Frame } from './rig';

/** The seat's height, in his own measure, and where the pelvis and the feet are from the chair's middle. */
export const SEATED = { seat: 0.232, pelvis: -0.05, feet: 0.172 };

export type Gesture = 'stay' | 'wave' | 'lookUp' | 'sit' | 'type' | 'sleep' | 'stretch';

const standing = (p: Partial<Frame> = {}): Frame => ({
  root: [0, M.pelvis - 0.0012, 0],
  turn: [0, 0, 0],
  spine: [0, 0, 0],
  chest: [0, 0, 0],
  head: [0, 0, 0],
  handR: [-0.146, 0.404, 0.026],
  handL: [0.146, 0.404, 0.026],
  poleR: [-0.4, 0, -1],
  poleL: [0.4, 0, -1],
  fingersR: [0.06, -1, 0.2],
  fingersL: [-0.06, -1, 0.2],
  palmR: [1, 0, -0.3],
  palmL: [-1, 0, -0.3],
  gripR: [0.42],
  gripL: [0.42],
  footR: [-0.056, M.ankle, 0],
  footL: [0.056, M.ankle, 0],
  kneeR: [-0.16, 0, 1],
  kneeL: [0.16, 0, 1],
  footTiltR: [0, -0.18, 0],
  footTiltL: [0, 0.18, 0],
  ...p,
});
const QS = SEATED.seat + 0.05 + (M.pelvis - M.hipY);
const seated = (p: Partial<Frame> = {}): Frame => ({
  ...standing(),
  root: [0, QS, SEATED.pelvis],
  footR: [-0.062, M.ankle, SEATED.feet],
  footL: [0.062, M.ankle, SEATED.feet],
  kneeR: [-0.14, 1, 0.45],
  kneeL: [0.14, 1, 0.45],
  footTiltR: [0, -0.14, 0],
  footTiltL: [0, 0.14, 0],
  ...p,
});

export const POSES: Record<Gesture, Frame> = {
  // weight on one leg, one arm loose, the other hand in the hoodie's pocket
  stay: standing({
    root: [0.012, M.pelvis - 0.0022, 0],
    turn: [0, 0.03, 0.03],
    spine: [0, 0, -0.045],
    chest: [0.01, -0.02, -0.01],
    handL: [0.081, 0.497, 0.066],
    poleL: [1, 0, -0.9],
    fingersL: [-0.85, -0.32, -0.36],
    palmL: [-0.3, 0, -1],
    gripL: [0.2],
  }),
  wave: standing({
    root: [0.008, M.pelvis - 0.0022, 0],
    turn: [0, 0, 0.02],
    spine: [0, 0, -0.02],
    head: [0, 0, 0.07],
    handR: [-0.2, 0.768, 0.082],
    poleR: [-0.5, -1, -0.3],
    fingersR: [-0.1, 1, 0.12],
    palmR: [0.12, 0, 1],
    gripR: [0.06],
  }),
  // facing the bookcase or the pegboard: a hand on the chin, the other holding the elbow
  lookUp: standing({
    root: [-0.01, M.pelvis - 0.0022, 0],
    turn: [0, 0, -0.028],
    spine: [-0.02, 0, 0.04],
    handR: [-0.012, 0.692, 0.122],
    poleR: [-0.55, -1, 0.1],
    fingersR: [0.25, 1, -0.2],
    palmR: [0.5, 0, -1],
    gripR: [0.75],
    handL: [-0.03, 0.552, 0.118],
    poleL: [1, -0.6, -0.1],
    fingersL: [-1, -0.05, 0.1],
    palmL: [0, 0.6, -1],
    gripL: [0.4],
  }),
  // talking: forearms on the thighs, hands together between the knees
  sit: seated({
    spine: [0.1, 0, 0],
    chest: [0.05, 0, 0],
    head: [-0.06, 0, 0],
    handR: [-0.036, 0.372, 0.112],
    handL: [0.036, 0.372, 0.116],
    poleR: [-1, -0.35, -0.5],
    poleL: [1, -0.35, -0.5],
    fingersR: [0.62, -0.35, 0.75],
    fingersL: [-0.62, -0.35, 0.75],
    palmR: [0.7, -0.5, -0.4],
    palmL: [-0.7, -0.5, -0.4],
    gripR: [0.42],
    gripL: [0.5],
  }),
  type: seated({
    spine: [0.07, 0, 0],
    chest: [0.06, 0, 0],
    head: [0.05, 0, 0],
    handR: [-0.066, 0.438, 0.152],
    handL: [0.066, 0.438, 0.152],
    poleR: [-1, -0.8, -0.5],
    poleL: [1, -0.8, -0.5],
    fingersR: [0.2, -0.16, 1],
    fingersL: [-0.2, -0.16, 1],
    palmR: [0, -1, -0.12],
    palmL: [0, -1, -0.12],
    gripR: [0.34],
    gripL: [0.34],
  }),
  // a nap: slid down on the chair, arms crossed, the head fallen to one side
  sleep: seated({
    root: [0, QS - 0.004, SEATED.pelvis + 0.036],
    turn: [-0.24, 0, 0],
    spine: [0.1, 0, 0.02],
    chest: [0.12, 0, 0.03],
    head: [0.3, -0.08, 0.3],
    handR: [0.046, 0.476, 0.088],
    handL: [-0.046, 0.448, 0.092],
    poleR: [-1, -0.7, 0],
    poleL: [1, -0.7, 0],
    fingersR: [1, 0.12, -0.1],
    fingersL: [-1, 0.06, -0.05],
    palmR: [0, -0.2, -1],
    palmL: [0, -0.2, -1],
    gripR: [0.5],
    gripL: [0.5],
    footR: [-0.056, M.ankle, SEATED.feet + 0.05],
    footL: [0.066, M.ankle, SEATED.feet + 0.02],
  }),
  // awake: arms up, back arched
  stretch: seated({
    turn: [-0.1, 0, 0],
    spine: [-0.12, 0, 0],
    chest: [-0.14, 0, 0],
    head: [-0.16, 0, 0.05],
    handR: [-0.165, 0.735, -0.03],
    handL: [0.17, 0.728, -0.03],
    poleR: [-1, 0.25, 0.1],
    poleL: [1, 0.25, 0.1],
    fingersR: [0.35, 1, -0.1],
    fingersL: [-0.35, 1, -0.1],
    palmR: [0.2, 0.2, 1],
    palmL: [-0.2, 0.2, 1],
    gripR: [0.9],
    gripL: [0.9],
  }),
};

export const copyFrame = (q: Frame): Frame => {
  const r = {} as Frame;
  for (const k of KEYS) r[k] = [...q[k]];
  return r;
};
export const zeroed = (): Frame => {
  const r = {} as Frame;
  for (const k of KEYS) r[k] = POSES.stay[k].map(() => 0);
  return r;
};

const s = Math.sin;
/** Adds to `q` the pose's own movement at the instant `t`, with weight `p`. `ripple`: how much of the wave is under way. */
export function enliven(g: Gesture, q: Frame, t: number, p: number, ripple: number) {
  const asleep = g === 'sleep';
  const breath = s(t * (asleep ? 1.1 : 1.7)) * p;
  q.chest[0] -= breath * (asleep ? 0.026 : 0.012);
  q.head[0] += breath * (asleep ? 0.02 : 0.008);
  q.root[1] += breath * 0.0009;
  if (g === 'stay' || g === 'lookUp') {
    q.root[0] += s(t * 0.41) * 0.005 * p;
    q.spine[2] -= s(t * 0.41) * 0.016 * p;
    q.head[2] += s(t * 0.37 + 1) * 0.02 * p;
  } else if (g === 'wave') {
    const w = s(t * 8.4) * ripple * p;
    q.handR[0] += w * 0.036;
    q.fingersR[0] += w * 0.55;
    q.head[2] += s(t * 1.9) * 0.02 * p;
  } else if (g === 'type') {
    const gust = (s(t * 0.83) + s(t * 0.31) > -0.5 ? 1 : 0.06) * p;
    q.handR[1] += Math.max(0, s(t * 14.5)) * 0.0045 * gust;
    q.handL[1] += Math.max(0, s(t * 12.7 + 2)) * 0.0045 * gust;
    q.handR[0] += s(t * 2.3) * 0.009 * gust;
    q.handL[0] += s(t * 1.9 + 1) * 0.009 * gust;
    q.gripR[0] += s(t * 14.5 + 1) * 0.09 * gust;
    q.gripL[0] += s(t * 12.7 + 3) * 0.09 * gust;
  } else if (g === 'stretch') {
    q.handR[1] += s(t * 5) * 0.004 * p;
    q.handL[1] += s(t * 5 + 1) * 0.004 * p;
  }
}
