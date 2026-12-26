/**
 * His rig: the bones at rest (arms open and down, legs straight) and the inverse kinematics that take hands and
 * feet to their targets. Unit: 1 = his height. The floor at y = 0, facing +Z.
 * "R" is his right (-x), "L" his left (+x).
 */
import * as THREE from 'three';
import { CB, HAND, M, NAMES, PARENTS, SB, SIDES, signOf, type Side } from './measures';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const armDir = (l: Side) => V(signOf(l) * CB, -SB, 0);
export const palmDir = (l: Side) => V(-signOf(l) * SB, -CB, 0);
const armPole = V(0, 0, -1);
const legDir = V(0, -1, 0);
const legPole = V(0, 0, 1);

/** The joints at rest, in the figure's space. */
export const REST = (() => {
  const r: Record<string, THREE.Vector3> = {
    pelvis: V(0, M.pelvis),
    spine: V(0, M.waist),
    chest: V(0, M.chest),
    neck: V(0, M.neck, -0.012),
    head: V(0, M.head, -0.008),
  };
  for (const l of SIDES) {
    const d = armDir(l);
    r[`shoulder${l}`] = V(signOf(l) * M.shoulderX, M.shoulderY, -0.004);
    r[`elbow${l}`] = r[`shoulder${l}`].clone().addScaledVector(d, M.arm);
    r[`wrist${l}`] = r[`elbow${l}`].clone().addScaledVector(d, M.forearm);
    r[`fingers${l}`] = r[`wrist${l}`].clone().addScaledVector(d, 0.044 * HAND);
    r[`ends${l}`] = r[`fingers${l}`].clone().addScaledVector(d, 0.0185 * HAND);
    r[`thumb${l}`] = r[`wrist${l}`].clone().addScaledVector(d, 0.012 * HAND).addScaledVector(palmDir(l), 0.003).setZ(0.0125);
    r[`hip${l}`] = V(signOf(l) * M.hipX, M.hipY, 0);
    r[`knee${l}`] = V(signOf(l) * M.hipX, M.hipY - M.thigh, 0);
    r[`foot${l}`] = V(signOf(l) * M.hipX, M.ankle, 0);
  }
  return r;
})();

interface World {
  q: THREE.Quaternion;
  p: THREE.Vector3;
}
export interface Rig {
  bones: Record<string, THREE.Bone>;
  root: THREE.Bone;
  skeleton: THREE.Skeleton;
  /** Where each bone is in the figure's space, updated by `applyFrame`. */
  world: Record<string, World>;
}

export function createRig(): Rig {
  const bones: Record<string, THREE.Bone> = {};
  const list: THREE.Bone[] = [];
  const world: Record<string, World> = {};
  for (const name of NAMES) {
    const b = new THREE.Bone();
    b.name = name;
    const parent = PARENTS[name];
    b.position.copy(REST[name]);
    if (parent) {
      b.position.sub(REST[parent]);
      bones[parent].add(b);
    }
    bones[name] = b;
    list.push(b);
    world[name] = { q: new THREE.Quaternion(), p: V() };
  }
  bones.pelvis.updateMatrixWorld(true);
  return { bones, root: bones.pelvis, skeleton: new THREE.Skeleton(list), world };
}

/** A pose in numbers: positions in the figure's space, unit directions, angles in radians. */
export interface Frame {
  root: number[]; // the pelvis's position
  turn: number[]; // the pelvis's rotation
  spine: number[];
  chest: number[];
  head: number[];
  handR: number[]; // wrist
  handL: number[];
  poleR: number[]; // where the elbow points
  poleL: number[];
  fingersR: number[]; // where the hand points
  fingersL: number[];
  palmR: number[]; // where the palm looks
  palmL: number[];
  gripR: number[]; // 0 open hand, 1 closed fist
  gripL: number[];
  footR: number[]; // ankle
  footL: number[];
  kneeR: number[]; // where the knee points
  kneeL: number[];
  footTiltR: number[]; // the foot's [pitch, yaw, roll]
  footTiltL: number[];
}
export const KEYS: (keyof Frame)[] = [
  'root', 'turn', 'spine', 'chest', 'head', 'handR', 'handL', 'poleR', 'poleL', 'fingersR', 'fingersL', 'palmR', 'palmL',
  'gripR', 'gripL', 'footR', 'footL', 'kneeR', 'kneeL', 'footTiltR', 'footTiltL',
];

const _x = V();
const _y = V();
const _z = V();
const _m1 = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();
const base = (axis: THREE.Vector3, pole: THREE.Vector3, target: THREE.Matrix4) => {
  const y = _y.copy(axis).normalize();
  const z = _z.copy(pole).addScaledVector(y, -pole.dot(y));
  if (z.lengthSq() < 1e-8) z.set(y.y, y.z, y.x).addScaledVector(y, -(y.y * y.x + y.z * y.y + y.x * y.z));
  z.normalize();
  return target.makeBasis(_x.crossVectors(y, z), y, z);
};
/** The rotation that takes the pair (direction, pole) at rest to the wanted pair. */
function aim(d0: THREE.Vector3, p0: THREE.Vector3, d1: THREE.Vector3, p1: THREE.Vector3, q: THREE.Quaternion) {
  base(d0, p0, _m1).transpose();
  base(d1, p1, _m2).multiply(_m1);
  return q.setFromRotationMatrix(_m2);
}

const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _inv = new THREE.Quaternion();
const _a = V();
const _b = V();
const _c = V();
const _d = V();
const _p = V();
const _reach = V();
const _t1 = V();
const _t2 = V();
const _z1 = V(0, 0, 1);
const dbD = { R: armDir('R'), L: armDir('L') };
const dpD = { R: palmDir('R'), L: palmDir('L') };
const from = (a: number[], v = _t1) => v.set(a[0], a[1], a[2]);

/** Two bones: gives the middle (elbow/knee) in `mid` and the reachable end in `_reach`. */
function twoBones(A: THREE.Vector3, target: THREE.Vector3, pole: THREE.Vector3, l1: number, l2: number, mid: THREE.Vector3) {
  const d = _p.copy(target).sub(A);
  let n = d.length();
  d.divideScalar(n || 1);
  n = Math.max(Math.min(n, (l1 + l2) * 0.9985), Math.abs(l1 - l2) + 0.03);
  _reach.copy(A).addScaledVector(d, n);
  const a = (l1 * l1 - l2 * l2 + n * n) / (2 * n);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = _c.copy(pole).addScaledVector(d, -pole.dot(d));
  if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(d, -d.z);
  mid.copy(A).addScaledVector(d, a).addScaledVector(p.normalize(), h);
}

export function applyFrame(rig: Rig, q: Frame) {
  const { bones, world } = rig;
  const free = (name: string, x: number, y: number, z: number) => {
    const parent = PARENTS[name];
    const b = bones[name];
    b.quaternion.setFromEuler(_e.set(x, y, z, 'YXZ'));
    const w = world[name];
    if (parent) {
      const wp = world[parent];
      w.p.copy(b.position).applyQuaternion(wp.q).add(wp.p);
      w.q.copy(wp.q).multiply(b.quaternion);
    } else {
      w.p.copy(b.position);
      w.q.copy(b.quaternion);
    }
  };
  const fixed = (name: string, target: THREE.Quaternion) => {
    const wp = world[PARENTS[name]!];
    const b = bones[name];
    b.quaternion.copy(_inv.copy(wp.q).invert().multiply(target));
    const w = world[name];
    w.p.copy(b.position).applyQuaternion(wp.q).add(wp.p);
    w.q.copy(target);
  };
  bones.pelvis.position.set(q.root[0], q.root[1], q.root[2]);
  free('pelvis', q.turn[0], q.turn[1], q.turn[2]);
  free('spine', q.spine[0], q.spine[1], q.spine[2]);
  free('chest', q.chest[0], q.chest[1], q.chest[2]);
  // the neck takes part of the head's turn
  free('neck', q.head[0] * 0.35, q.head[1] * 0.35, q.head[2] * 0.4);
  free('head', q.head[0] * 0.65, q.head[1] * 0.65, q.head[2] * 0.6);

  for (const l of SIDES) {
    const shoulder = `shoulder${l}`;
    const wp = world.chest;
    const S = _a.copy(bones[shoulder].position).applyQuaternion(wp.q).add(wp.p);
    const polePoint = q[`pole${l}`];
    twoBones(S, from(q[`hand${l}`], _t1), from(polePoint, _t2), M.arm, M.forearm, _b);
    const d0 = dbD[l];
    const wristP = _x2.copy(_reach);
    aim(d0, armPole, _d.subVectors(_b, S), from(polePoint, _t2), _q);
    fixed(shoulder, _q);
    aim(d0, armPole, _d.subVectors(wristP, _b), from(polePoint, _t2), _q);
    fixed(`elbow${l}`, _q);
    const palm0 = dpD[l];
    aim(d0, palm0, from(q[`fingers${l}`], _t1), from(q[`palm${l}`], _t2), _q);
    fixed(`wrist${l}`, _q);
    const f = q[`grip${l}`][0];
    const axis = _d.crossVectors(d0, palm0).normalize();
    bones[`fingers${l}`].quaternion.setFromAxisAngle(axis, f * 1.3);
    bones[`ends${l}`].quaternion.setFromAxisAngle(axis, f * 1.5);
    bones[`thumb${l}`].quaternion.setFromAxisAngle(_t1.crossVectors(_z1, palm0).normalize(), Math.max(0, f - 0.15) * 0.9);

    const wb = world.pelvis;
    const H = _a.copy(bones[`hip${l}`].position).applyQuaternion(wb.q).add(wb.p);
    const pole = q[`knee${l}`];
    twoBones(H, from(q[`foot${l}`], _t1), from(pole, _t2), M.thigh, M.shin, _b);
    wristP.copy(_reach);
    aim(legDir, legPole, _d.subVectors(_b, H), from(pole, _t2), _q);
    fixed(`hip${l}`, _q);
    aim(legDir, legPole, _d.subVectors(wristP, _b), from(pole, _t2), _q);
    fixed(`knee${l}`, _q);
    const footTilt = q[`footTilt${l}`];
    _q.setFromEuler(_e.set(footTilt[0], footTilt[1], footTilt[2], 'YXZ'));
    fixed(`foot${l}`, _q);
  }
}
const _x2 = V();
