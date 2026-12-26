/** His measures and the bones' names, in plain numbers: the worker that models him has no three.js. Unit: 1 = his height. */
export type Side = 'R' | 'L';
export const SIDES: Side[] = ['R', 'L'];
export const signOf = (l: Side) => (l === 'R' ? -1 : 1);

export const M = {
  hipY: 0.435,
  hipX: 0.05,
  thigh: 0.192,
  shin: 0.185,
  ankle: 0.058,
  pelvis: 0.45,
  waist: 0.505,
  chest: 0.585,
  shoulderY: 0.654,
  shoulderX: 0.087,
  arm: 0.136,
  forearm: 0.122,
  neck: 0.7,
  head: 0.752,
};
/** The hand's size against the one it was modelled at. */
export const HAND = 0.94;


/** The arm's direction at rest: 50° below the horizontal. */
const DEG = (50 * Math.PI) / 180;
export const CB = Math.cos(DEG);
export const SB = Math.sin(DEG);

export const SKIN = '#e8b18a';
/** The square of the face that is painted (face.ts), and where the eyes are. */
export const FACE_BOX = { x: -0.1, y: 0.7, side: 0.2 };
export const EYE = { x: 0.0365, y: 0.8385 };

export const PARENTS: Record<string, string | null> = { pelvis: null, spine: 'pelvis', chest: 'spine', neck: 'chest', head: 'neck' };
for (const l of SIDES)
  Object.assign(PARENTS, {
    [`shoulder${l}`]: 'chest',
    [`elbow${l}`]: `shoulder${l}`,
    [`wrist${l}`]: `elbow${l}`,
    [`fingers${l}`]: `wrist${l}`,
    [`ends${l}`]: `fingers${l}`,
    [`thumb${l}`]: `wrist${l}`,
    [`hip${l}`]: 'pelvis',
    [`knee${l}`]: `hip${l}`,
    [`foot${l}`]: `knee${l}`,
  });
export const NAMES = Object.keys(PARENTS);
