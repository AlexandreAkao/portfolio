/**
 * How he moves about the room: turns the chair, stands up, walks to the place, turns and stays; or comes back, turns
 * his back to the chair and sits. The feet lead: each stays put on the floor until its own step, and the pelvis, the
 * arms and the torso follow the feet. The scroll may change the destination along the way, at any point.
 * Everything here is in world units; `S` is his height.
 */
import * as THREE from 'three';
import { clamp, lerp, smooth } from '../room/shapes';
import { SEAT } from '../room/sizes';
import { dressAkira } from './body';
import type { Piece, PieceName } from './figure';
import { M, SIDES, type Side } from './measures';
import { applyFrame, KEYS, createRig, type Frame } from './rig';
import { copyFrame, POSES, SEATED, enliven, type Gesture } from './poses';
import { FIELDS, MOODS, type Expression, type Mood } from './face';

export const S = SEAT / SEATED.seat;
type P2 = [x: number, z: number];

/* ------------------------------------------------------------------ the floor */

/** The chair: at the desk (turned 0), or pulled back and three quarters to the viewer (turned 1). */
const CHAIR_X = -0.1;
export const chairAt = (turned: number) => ({ x: CHAIR_X, z: lerp(-0.75, -0.4, turned), g: Math.PI + turned * Math.PI * 0.9 });
const FEET = SEATED.feet * S;
const AWAY = chairAt(1);
const NODES: Record<string, P2> = {
  // standing in front of the chair, where the feet already were
  armchair: [AWAY.x + Math.sin(AWAY.g) * FEET, AWAY.z + Math.cos(AWAY.g) * FEET],
  rug: [-0.48, 0.34],
  middle: [0.12, 0.2],
  aisle: [-0.98, -0.06],
  right: [0.46, 0.0],
  shelf: [-1.34, -0.74],
  tools: [0.66, -0.46],
};
const EDGES: [string, string][] = [['armchair', 'rug'], ['armchair', 'middle'], ['armchair', 'aisle'], ['rug', 'aisle'], ['rug', 'middle'], ['middle', 'right'], ['right', 'tools'], ['aisle', 'shelf']];
export type Place = 'armchair' | 'rug' | 'shelf' | 'tools';
/** Which way he faces at each place. */
const FRONT: Record<Place, number> = { armchair: AWAY.g - Math.PI * 2, rug: -Math.PI / 4, shelf: -2.5, tools: 3.05 };
/** The rug has a height; the rest is floor. */
const ground = (x: number, z: number) => 0.013 * smooth(clamp((0.89 - Math.abs(x + 0.1)) / 0.03)) * smooth(clamp((0.63 - Math.abs(z - 0.27)) / 0.03));

const far = (a: P2, b: P2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The shortest way on the map, leaving from any of the nodes in `from` (with the cost of getting to it). */
function route(from: { node: string; cost: number }[], to: string): string[] {
  const d = new Map<string, number>(from.map((q) => [q.node, q.cost]));
  const before = new Map<string, string>();
  const missing = new Set(Object.keys(NODES));
  while (missing.size) {
    let u = '';
    for (const n of missing) if (d.has(n) && (!u || d.get(n)! < d.get(u)!)) u = n;
    if (!u || u === to) break;
    missing.delete(u);
    for (const [a, b] of EDGES)
      for (const [p, q] of [[a, b], [b, a]])
        if (p === u) {
          const c = d.get(u)! + far(NODES[p], NODES[q]);
          if (c < (d.get(q) ?? 1e9)) {
            d.set(q, c);
            before.set(q, u);
          }
        }
  }
  const r = [to];
  while (before.has(r[0])) r.unshift(before.get(r[0])!);
  return r;
}
/** A way with its corners rounded, measured in distance walked. */
class Trail {
  private p: P2[];
  private s: number[] = [0];
  constructor(points: P2[]) {
    let p = points.filter((q, i) => i === 0 || far(q, points[i - 1]) > 0.02);
    for (let k = 0; k < 3; k++) {
      const n: P2[] = [p[0]];
      for (let i = 0; i < p.length - 1; i++) {
        const [a, b] = [p[i], p[i + 1]];
        if (i > 0) n.push([lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)]);
        if (i < p.length - 2) n.push([lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)]);
      }
      if (p.length > 1) n.push(p[p.length - 1]);
      p = n;
    }
    this.p = p;
    for (let i = 1; i < p.length; i++) this.s.push(this.s[i - 1] + far(p[i], p[i - 1]));
  }
  get total() {
    return this.s[this.s.length - 1];
  }
  at(s: number): P2 {
    const { p } = this;
    if (p.length < 2 || s <= 0) return p[0];
    let i = 1;
    while (i < p.length - 1 && this.s[i] < s) i++;
    const t = clamp((s - this.s[i - 1]) / (this.s[i] - this.s[i - 1] || 1));
    return [lerp(p[i - 1][0], p[i][0], t), lerp(p[i - 1][1], p[i][1], t)];
  }
  heading(s: number) {
    const [a, b] = [this.at(Math.max(0, Math.min(s, this.total - 0.06))), this.at(Math.max(0.06, Math.min(s + 0.06, this.total)))];
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
}

/* ------------------------------------------------------------------ small sums */

const undo = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const ramp = (a: number, b: number, v: number) => smooth(clamp((v - a) / (b - a)));
/** A spring with no bounce: gets to `target` at pulse `w`, leaving and stopping softly. */
interface Spring { v: number; d: number }
function spring(m: Spring, target: number, w: number, dt: number) {
  const e = Math.exp(-w * dt);
  const x = m.v - target;
  const k = m.d + w * x;
  m.v = target + (x + k * dt) * e;
  m.d = (m.d - w * k * dt) * e;
  return m.v;
}
type Springs = Record<keyof Frame, Spring[]>;
const springsOf = (q: Frame) => Object.fromEntries(KEYS.map((k) => [k, q[k].map((v) => ({ v, d: 0 }))])) as Springs;
function follow(m: Springs, target: Frame, w: number, dt: number, out: Frame) {
  for (const k of KEYS) for (let i = 0; i < out[k].length; i++) out[k][i] = spring(m[k][i], target[k][i], w, dt);
}
function settle(m: Springs, q: Frame) {
  for (const k of KEYS) q[k].forEach((v, i) => Object.assign(m[k][i], { v, d: 0 }));
}

interface Foot {
  x: number;
  z: number;
  g: number;
  /** The step under way: 0 to 1, or -1 with the foot on the floor. */
  s: number;
  T: number;
  dx: number;
  dz: number;
  dg: number;
  /** Where it will land; it goes with the body, without a jump when the destination changes. */
  tx: number;
  tz: number;
  tg: number;
  /** How far the heel is lifted. */
  inc: number;
  landed: number;
}
const newFoot = (): Foot => ({ x: 0, z: 0, g: 0, s: -1, T: 0.3, dx: 0, dz: 0, dg: 0, tx: NaN, tz: 0, tg: 0, inc: 0, landed: 9 });
const WIDTH = 0.056 * S;
const side = (l: Side) => (l === 'L' ? 1 : -1);

export interface Order {
  place: Place;
  gesture: Gesture;
  mood: Mood;
  /** The chair, when he is on it: 0 at the desk, 1 turned to the viewer. */
  turned: number;
  gaze: THREE.Vector3 | null;
}
const SITTING: Gesture[] = ['sit', 'type', 'sleep', 'stretch'];
const VMAX = 0.92;
const LASTS = { standUp: 1.05, sit: 1.15 };

export class Akira {
  group = new THREE.Group();
  /** The chair, for whoever draws it. */
  armchair = chairAt(1);
  private turned: Spring = { v: 1, d: 0 };
  /** 0 seated, 1 standing; between the two, getting up or sitting down. */
  private k = 0;
  private p: P2 = [...NODES.armchair];
  private g = AWAY.g;
  private vel = 0;
  /** How much the body is turning. */
  private vg = 0;
  private trail: Trail | null = null;
  private walked = 0;
  /** The drift left when he changes his heading: gone in half a step. */
  private drift: [Spring, Spring] = [{ v: 0, d: 0 }, { v: 0, d: 0 }];
  /** What the feet still lacked to be in line when he began to sit. */
  private leftover: Record<Side, [number, number, number]> = { R: [0, 0, 0], L: [0, 0, 0] };
  private destination: Place = 'armchair';
  private span: [string, string] = ['armchair', 'armchair'];
  private path: string[] = [];
  private feet: Record<Side, Foot> = { R: newFoot(), L: newFoot() };
  private seatedSprings = springsOf(POSES.sit);
  private standingSprings = springsOf(POSES.stay);
  private seatedFrame = copyFrame(POSES.sit);
  private standingFrame = copyFrame(POSES.stay);
  private q = copyFrame(POSES.sit);
  private stepping: Spring = { v: 0, d: 0 };
  private tall: Spring = { v: M.pelvis, d: 0 };
  private sway: Spring = { v: 0, d: 0 };
  private torso: Spring = { v: 0, d: 0 };
  private eye: [Spring, Spring] = [{ v: 0, d: 0 }, { v: 0, d: 0 }];
  private dial: Expression = { ...MOODS.sleepy };
  private blinks = 2;
  private arrived = 0;
  private started = false;
  private rig = createRig();
  private clothes: ReturnType<typeof dressAkira>;
  private stains: THREE.Mesh[] = [];

  constructor(figure: Record<PieceName, Piece>) {
    this.clothes = dressAkira(this.rig, figure);
    this.group.name = 'akira';
    this.group.scale.setScalar(S);
    this.group.add(this.rig.root, ...this.clothes.meshes);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!;
    const r = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(0,0,0,.62)');
    r.addColorStop(0.55, 'rgba(0,0,0,.3)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = r;
    x.fillRect(0, 0, 64, 64);
    const shade = new THREE.CanvasTexture(c);
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade, color: '#1c0f08', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.renderOrder = 2;
      this.stains.push(m);
      this.group.add(m);
    }
  }

  /** Where he is, for checking. */
  get state() {
    return { k: this.k, turned: this.turned.v, p: this.p, g: this.g, vel: this.vel, destination: this.destination, toGo: this.trail ? this.trail.total - this.walked : 0, feet: this.feet, tall: this.tall.v };
  }

  private ideal(l: Side, p: P2, g: number): [number, number, number] {
    const s = side(l) * WIDTH;
    return [p[0] + Math.cos(g) * s, p[1] - Math.sin(g) * s, g + side(l) * 0.16];
  }
  private plant() {
    for (const l of SIDES) {
      const [x, z, g] = this.ideal(l, this.p, this.g);
      Object.assign(this.feet[l], newFoot(), { x, z, g });
    }
  }
  /** Puts him straight at the place, with no way there: the first picture, or reduced motion. */
  private placeAt(o: Order) {
    this.trail = null;
    this.vel = this.vg = 0;
    this.destination = o.place;
    this.span = [o.place, o.place];
    const sits = o.place === 'armchair';
    this.k = sits ? 0 : 1;
    this.turned = { v: sits ? o.turned : 1, d: 0 };
    this.p = [...NODES[o.place]];
    this.g = FRONT[o.place];
    this.plant();
    this.stepping = { v: 0, d: 0 };
    this.tall = { v: M.pelvis, d: 0 };
    this.sway = { v: 0, d: 0 };
    this.torso = { v: 0, d: 0 };
    if (sits) settle(this.seatedSprings, POSES[o.gesture]);
    else settle(this.standingSprings, POSES[o.gesture]);
    this.dial = { ...MOODS[o.mood] };
    this.arrived = 0;
  }

  private plan(to: Place) {
    const [a, b] = this.span;
    const path = route([{ node: a, cost: far(this.p, NODES[a]) }, { node: b, cost: far(this.p, NODES[b]) }], to);
    // he is already on the first node: does not go back to it
    const vx = [0, 0];
    if (this.trail) {
      const r = this.trail.heading(this.walked);
      vx[0] = Math.sin(r) * this.vel + this.drift[0].d;
      vx[1] = Math.cos(r) * this.vel + this.drift[1].d;
    }
    this.path = path;
    this.trail = new Trail([this.p, ...path.map((n) => NODES[n])]);
    this.walked = 0;
    this.destination = to;
    // only the part of the speed that already pointed there goes on along the new heading; the rest dies in the drift
    const r = this.trail.heading(0);
    this.vel = Math.max(0, vx[0] * Math.sin(r) + vx[1] * Math.cos(r));
    this.drift = [{ v: 0, d: vx[0] - Math.sin(r) * this.vel }, { v: 0, d: vx[1] - Math.cos(r) * this.vel }];
  }

  update(o: Order, t: number, dt: number, still: boolean) {
    const seatedAt = o.place === 'armchair';
    if (!this.started || still || (o.gesture === 'sleep' && this.k > 0)) {
      this.placeAt(o);
      this.started = true;
    }
    /* the chair, and seated ↔ standing */
    const before = this.turned.v;
    if (this.k <= 0) {
      spring(this.turned, seatedAt ? o.turned : 1, 7, dt);
      if (!seatedAt && this.turned.v > 0.965 && !still) this.k = 1e-4;
    } else if (this.k < 1) {
      spring(this.turned, 1, 9, dt);
      this.k += seatedAt ? -dt / LASTS.sit : dt / LASTS.standUp;
      if (this.k >= 1) {
        this.k = 1;
        this.p = [...NODES.armchair];
        this.g = FRONT.armchair;
        this.plant();
        this.leftover = { R: [0, 0, 0], L: [0, 0, 0] };
        this.span = ['armchair', 'armchair'];
        this.destination = 'armchair';
        this.trail = null;
        this.vel = this.vg = 0;
        this.tall = { v: M.pelvis - 0.0012, d: 0 };
      }
      this.k = Math.max(0, this.k);
    }
    const chairTurn = Math.abs(this.turned.v - before) / Math.max(dt, 1e-3);
    this.armchair = chairAt(this.turned.v);

    if (this.k >= 1) {
      this.walk(o, dt);
      const aligned = Math.abs(undo(FRONT.armchair - this.g)) < 0.05 && this.feet.R.s < 0 && this.feet.L.s < 0 && Math.abs(this.drift[0].v) + Math.abs(this.drift[1].v) < 0.004;
      if (seatedAt && this.destination === 'armchair' && !this.trail && aligned) {
        for (const l of SIDES) {
          const [x, z, g] = this.ideal(l, NODES.armchair, FRONT.armchair);
          const [dx, dz] = [(this.feet[l].x - x) / S, (this.feet[l].z - z) / S];
          this.leftover[l] = [dx * Math.cos(g) - dz * Math.sin(g), dx * Math.sin(g) + dz * Math.cos(g), undo(this.feet[l].g - g)];
        }
        this.k = 1 - 1e-4;
      }
    }
    this.pose(o, t, dt, chairTurn);
    this.face(o, t, dt, still);
  }

  private walk(o: Order, dt: number) {
    if (o.place !== this.destination) this.plan(o.place);
    const loose = [spring(this.drift[0], 0, 7, dt), spring(this.drift[1], 0, 7, dt)];
    const { trail } = this;
    const toGo = trail ? trail.total - this.walked : 0;
    const going = toGo > 0.004;
    // where the body turns: the way's heading and, at its end, the place's front
    let targetYaw = FRONT[this.destination];
    if (going) {
      const heading = trail!.heading(this.walked);
      const diff = undo(targetYaw - heading);
      targetYaw = heading + (Math.abs(diff) < 1.5 ? diff * ramp(0.34, 0.02, toGo) : 0);
    }
    const error = undo(targetYaw - this.g);
    const brake = going ? Math.sqrt(2 * 1.5 * Math.max(0, toGo - 0.004)) + 0.04 : 0;
    const goalSpeed = Math.min(VMAX + Math.max(0, toGo - 1.2) * 0.18, brake) * ramp(1.1, 0.35, Math.abs(error));
    this.vel += clamp(goalSpeed - this.vel, -3.4 * dt, 1.9 * dt);
    if (!going) this.vel = 0;
    if (trail && going) {
      this.walked = Math.min(trail.total, this.walked + this.vel * dt);
      const c = trail.at(this.walked);
      this.p = [c[0] + loose[0], c[1] + loose[1]];
      // between which nodes of the map he is, so he can change his mind
      let a = 0;
      let best = 1e9;
      const pts = [this.path[0], ...this.path];
      for (let i = 0; i < pts.length - 1; i++) {
        const [u, v] = [NODES[pts[i]], NODES[pts[i + 1]]];
        const c = far(u, this.p) + far(v, this.p) - far(u, v);
        if (c < best) {
          best = c;
          a = i;
        }
      }
      this.span = [pts[a], pts[a + 1]];
    } else if (trail) {
      this.trail = null;
      this.span = [this.destination, this.destination];
    }
    if (!going) this.p = [NODES[this.destination][0] + loose[0], NODES[this.destination][1] + loose[1]];
    const gMax = lerp(3.3, 5, clamp(this.vel / VMAX));
    this.vg += clamp(clamp(error * 7, -gMax, gMax) - this.vg, -20 * dt, 20 * dt);
    this.g = undo(this.g + this.vg * dt);

    /* steps */
    const v = this.vel;
    const stride = 0.2 + 0.24 * clamp(v / VMAX, 0, 1.25);
    const f: P2 = [Math.sin(this.g), Math.cos(this.g)];
    const moving = v > 0.06;
    for (const l of SIDES) {
      const foot = this.feet[l];
      foot.landed += dt;
      if (foot.s < 0) continue;
      foot.s = Math.min(1, foot.s + dt / foot.T);
      const missing = (1 - foot.s) * foot.T;
      const gp = this.g + clamp(error, -gMax * missing, gMax * missing);
      let target: P2 = this.p;
      if (trail && going) target = trail.at(Math.min(trail.total, this.walked + v * missing + (moving ? stride * 0.44 : 0)));
      const [x, z, g] = this.ideal(l, target, gp);
      const follows = Number.isNaN(foot.tx) ? 1 : 1 - Math.exp(-dt * 16);
      if (follows === 1) foot.tx = foot.tz = foot.tg = 0;
      foot.tx += (x - foot.tx) * follows;
      foot.tz += (z - foot.tz) * follows;
      foot.tg += undo(g - foot.tg) * follows;
      const e = smooth(clamp(foot.s * 1.06));
      foot.x = lerp(foot.dx, foot.tx, e);
      foot.z = lerp(foot.dz, foot.tz, e);
      foot.g = foot.dg + undo(foot.tg - foot.dg) * e;
      if (foot.s >= 1) {
        foot.s = -1;
        foot.landed = 0;
      }
    }
    if (this.feet.R.s < 0 && this.feet.L.s < 0) {
      // which foot has to go: the one furthest behind, or the most crooked
      let who: Side | null = null;
      let worst = 0;
      for (const l of SIDES) {
        const foot = this.feet[l];
        const [x, z, g] = this.ideal(l, this.p, this.g);
        const behind = (x - foot.x) * f[0] + (z - foot.z) * f[1];
        const crooked = Math.abs(undo(g - foot.g));
        const outside = Math.hypot(x - foot.x, z - foot.z);
        const otherSettled = this.feet[l === 'R' ? 'L' : 'R'].landed > 0.03;
        let wants = 0;
        if (moving) wants = Math.max(behind / (stride * 0.4), crooked / 0.45, outside / (stride * 0.75));
        else if (going) wants = crooked / 0.2;
        else wants = Math.max(outside / 0.022, crooked / (Math.abs(error) > 0.12 ? 0.2 : 0.1));
        // at the start both feet are together: the one on the side he turns to goes first
        if (moving && outside < stride * 0.4 && this.feet.R.landed > 0.5 && this.feet.L.landed > 0.5) wants = 1 + (Math.sign(error || 1) === side(l) ? 0.2 : 0);
        if (otherSettled && wants >= 1 && wants > worst) {
          worst = wants;
          who = l;
        }
      }
      if (who) {
        const foot = this.feet[who];
        Object.assign(foot, { s: 0, dx: foot.x, dz: foot.z, dg: foot.g, tx: NaN });
        foot.T = moving ? clamp((0.8 * stride) / Math.max(v, 0.3), 0.25, 0.4) : 0.27;
      }
    }
    // heel: rises as the foot is left behind, the toe rises before it lands
    for (const l of SIDES) {
      const foot = this.feet[l];
      const behind = (this.p[0] - foot.x) * f[0] + (this.p[1] - foot.z) * f[1];
      let target = 0;
      if (foot.s < 0) target = moving ? 0.75 * ramp(stride * 0.12, stride * 0.62, behind) : 0;
      else target = moving ? lerp(0.7, -0.3, ramp(0.05, 0.8, foot.s)) : 0.25 * Math.sin(Math.PI * foot.s);
      foot.inc += (target - foot.inc) * (1 - Math.exp(-dt * 24));
    }
  }

  private pose(o: Order, t: number, dt: number, chairTurn: number) {
    const { q, seatedFrame, standingFrame, k } = this;
    const arrives = this.k >= 1 && !this.trail && Math.abs(undo(FRONT[this.destination] - this.g)) < 0.35 && this.destination === o.place;
    this.arrived = arrives ? this.arrived + dt : 0;
    const sits = SITTING.includes(o.gesture);
    /* which pose each half follows */
    const onDesk = this.turned.v < 0.22;
    let gS: Gesture = sits ? o.gesture : 'sit';
    if (gS === 'type' && !onDesk) gS = 'sit';
    // waves on arriving and, after that, now and then
    const cycle = this.arrived < 3.1 ? this.arrived : (this.arrived - 3.1) % 11 - 7.9;
    const waving = o.gesture === 'wave' && arrives && cycle >= 0.12 && cycle < 2.9;
    let gE: Gesture = sits ? 'stay' : o.gesture;
    if (gE === 'wave' && !waving) gE = 'stay';
    if (!arrives) gE = 'stay';
    if (dt === 0 || this.first) {
      settle(this.seatedSprings, POSES[gS]);
      if (o.gesture === 'wave' && this.k >= 1) gE = 'wave';
      settle(this.standingSprings, POSES[gE]);
      this.first = false;
    }
    follow(this.seatedSprings, POSES[gS], gS === 'sleep' ? 5 : 8.5, dt, seatedFrame);
    follow(this.standingSprings, POSES[gE], 9, dt, standingFrame);

    const rise = ramp(0.26, 1, k);
    const go = ramp(0.02, 0.8, k);
    const loosen = ramp(0.3, 0.95, k);
    for (const c of KEYS) for (let i = 0; i < q[c].length; i++) q[c][i] = lerp(seatedFrame[c][i], standingFrame[c][i], c === 'root' || c === 'turn' ? rise : loosen);
    enliven(gS, q, t, 1 - ramp(0, 0.3, k), 0);
    enliven(gE, q, t, ramp(0.7, 1, k), ramp(0.35, 0.7, cycle) * ramp(2.9, 2.5, cycle));

    if (k < 1) this.onChair(go, rise, t, chairTurn);
    else this.onGround(dt);
    /* head */
    const lookWeight = this.gaze(o, dt);
    q.head[0] += lookWeight[0];
    q.head[1] += lookWeight[1];
    applyFrame(this.rig, q);
    // each foot's contact shade
    SIDES.forEach((l, i) => {
      const m = this.stains[i];
      const a = q[`foot${l}`];
      const elev = Math.max(0, a[1] - M.ankle);
      m.position.set(a[0], (k < 1 ? 0 : ground(this.p[0], this.p[1])) / S + 0.0035, a[2] + 0.018);
      m.rotation.y = q[`footTilt${l}`][1];
      (m.material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - clamp(elev / 0.07));
    });
  }
  private first = true;

  /** Seated, getting up or sitting down: the feet stay where they are, and the body passes over them. */
  private onChair(go: number, rise: number, t: number, turns: number) {
    const { q, k, armchair: c } = this;
    const av = FEET * go;
    this.g = c.g;
    this.group.position.set(c.x + Math.sin(c.g) * av, 0, c.z + Math.cos(c.g) * av);
    this.group.rotation.y = c.g;
    const lean = Math.sin(Math.PI * Math.pow(clamp(k), 0.8)) ** 2;
    q.root[2] = lerp(this.seatedFrame.root[2], this.standingFrame.root[2], go);
    q.turn[0] += lean * 0.3;
    q.spine[0] += lean * 0.3;
    q.chest[0] += lean * 0.12;
    q.head[0] -= lean * 0.42;
    // the arms go with the drift: the hands pass by the knees before falling beside the body
    for (const l of SIDES) {
      q[`hand${l}`][0] += side(l) * lean * 0.035;
      q[`hand${l}`][2] += lean * 0.045;
      const foot = this.seatedFrame[`foot${l}`];
      const joint = ramp(0, 0.3, k);
      const missing = ramp(0.55, 1, k);
      const [fx, fz, fg] = this.leftover[l];
      q[`foot${l}`][0] = lerp(foot[0], side(l) * 0.056, joint) + fx * missing;
      q[`foot${l}`][1] = M.ankle + Math.min(1, turns * 1.4) * 0.012 * Math.max(0, Math.sin(t * 13 + (l === 'L' ? Math.PI : 0)));
      q[`foot${l}`][2] = lerp(foot[2], SEATED.feet, joint) - av / S + fz * missing;
      q[`footTilt${l}`][0] = 0;
      q[`footTilt${l}`][1] = lerp(this.seatedFrame[`footTilt${l}`][1], side(l) * 0.16, joint) + fg * missing;
    }
    // the pelvis only rises as far as the legs reach
    q.root[1] = Math.min(lerp(this.seatedFrame.root[1], this.standingFrame.root[1], rise), this.ceiling());
  }

  /** Standing: the feet at their place in the world, the rest of the body after them. */
  private onGround(dt: number) {
    const { q, p, g } = this;

    this.group.position.set(p[0], 0, p[1]);
    this.group.rotation.y = g;
    const [c, s] = [Math.cos(g), Math.sin(g)];
    const w = spring(this.stepping, clamp(this.vel / 0.45), 9, dt);
    for (const l of SIDES) {
      const foot = this.feet[l];
      const [dx, dz] = [(foot.x - p[0]) / S, (foot.z - p[1]) / S];
      const th = foot.inc;
      // turns on the toe (heel in the air) or on the heel (toe in the air)
      const piv = th > 0 ? 0.052 : -0.036;
      const [cy, cz] = [M.ankle * Math.cos(th) + piv * Math.sin(th), -piv * Math.cos(th) + M.ankle * Math.sin(th) + piv];
      const lift = foot.s < 0 ? 0 : Math.sin(Math.PI * Math.pow(foot.s, 0.85)) * lerp(0.016, 0.03, w);
      const fz = dx * s + dz * c;
      q[`foot${l}`][0] = dx * c - dz * s;
      q[`foot${l}`][1] = cy + lift + ground(foot.x, foot.z) / S;
      q[`foot${l}`][2] = fz + cz;
      q[`footTilt${l}`][0] = th;
      q[`footTilt${l}`][1] = undo(foot.g - g);
    }
    // the weight goes to the foot that is on the floor
    const [D, E] = [this.feet.R, this.feet.L];
    const stand = (D.s >= 0 ? 1 : 0) - (E.s >= 0 ? 1 : 0);
    q.root[0] += spring(this.sway, stand * lerp(0.012, 0.009, w), 13, dt);
    const free = Math.min(this.standingFrame.root[1] + ground(p[0], p[1]) / S, this.ceiling());
    q.root[1] = Math.min(spring(this.tall, free - 0.004 * w, 22, dt), free + 0.001);
    // legs apart: the pelvis goes with the front one, the chest and the arms the other way
    const opens = spring(this.torso, clamp((q.footL[2] - q.footR[2]) / 0.3, -1, 1), 20, dt);
    q.turn[1] -= opens * 0.16 * w;
    q.spine[1] += opens * 0.14 * w;
    q.chest[1] += opens * 0.2 * w;
    q.head[1] -= opens * 0.16 * w;
    q.turn[2] += this.sway.v * 2.2 * w;
    q.spine[2] -= this.sway.v * 3 * w;
    q.spine[0] += 0.05 * w;
    q.head[0] -= 0.02 * w;
    const tall = q.root[1] - M.pelvis;
    for (const l of SIDES) {
      const a = opens * side(l) * -1; // the arm opposite the leg
      const ang = a * 0.62 + 0.05;
      const hand = [side(l) * (0.142 - Math.max(0, a) * 0.02), 0.654 + tall - 0.248 * Math.cos(ang) + Math.max(0, a) * 0.022, 0.254 * Math.sin(ang) + 0.012];
      const from = [side(l) * -0.08, -1, 0.15 + ang * 0.9];
      const pa = [-side(l), 0, -0.25];
      const po = [side(l) * 0.35, 0, -1];
      for (let i = 0; i < 3; i++) {
        q[`hand${l}`][i] = lerp(q[`hand${l}`][i], hand[i], w);
        q[`fingers${l}`][i] = lerp(q[`fingers${l}`][i], from[i], w);
        q[`palm${l}`][i] = lerp(q[`palm${l}`][i], pa[i], w);
        q[`pole${l}`][i] = lerp(q[`pole${l}`][i], po[i], w);
      }
      q[`grip${l}`][0] = lerp(q[`grip${l}`][0], 0.45, w);
    }
  }

  /** The highest the pelvis can be for both legs to reach the feet. */
  private ceiling() {
    const { q } = this;
    let y = 1;
    for (const l of SIDES) {
      const foot = q[`foot${l}`];
      const h = Math.hypot(foot[0] - side(l) * M.hipX - q.root[0], foot[2] - q.root[2]);
      const L = (M.thigh + M.shin) * 0.992;
      const reach = foot[1] + Math.sqrt(Math.max(0.02, L * L - h * h)) + (M.pelvis - M.hipY);
      const s = this.k >= 1 ? this.feet[l].s : -1;
      // a foot in the air does not pull the body until it is about to land
      y = Math.min(y, s < 0 ? reach : reach + 0.06 * (1 - ramp(0.55, 1, s)) * ramp(0, 0.25, s));
    }
    return y;
  }

  private gaze(o: Order, dt: number): [number, number] {
    const { q } = this;
    let [ax, ay] = [0, 0];
    if (o.gaze) {
      const p = this.group.position;
      const [dx, dy, dz] = [o.gaze.x - p.x, o.gaze.y - 0.84 * S - (q.root[1] - M.pelvis) * S, o.gaze.z - p.z];
      const r = this.group.rotation.y;
      const lx = dx * Math.cos(r) - dz * Math.sin(r);
      const lz = dx * Math.sin(r) + dz * Math.cos(r);
      const torso = q.turn[1] + q.spine[1] + q.chest[1];
      const tilt = q.turn[0] + q.spine[0] + q.chest[0];
      // walking, he looks where he is going; close to arriving, he already looks for the target
      const weight = this.k >= 1 ? lerp(1, 0.3, this.stepping.v) : lerp(1, 0.5, Math.sin(Math.PI * this.k));
      const lateral = Math.atan2(lx, lz);
      const behind = ramp(2.6, 1.9, Math.abs(lateral));
      ay = clamp(lateral - torso, -1.0, 1.0) * weight * behind;
      ax = clamp(-Math.atan2(dy, Math.hypot(lx, lz)) - tilt, -0.42, 0.4) * weight;
    }
    return [spring(this.eye[0], ax, 7, dt), spring(this.eye[1], ay, 6.5, dt)];
  }

  private face(o: Order, t: number, dt: number, still: boolean) {
    const target = MOODS[o.mood];
    const w = still ? 1 : 1 - Math.exp(-dt * 11);
    for (const c of FIELDS) this.dial[c] += (target[c] - this.dial[c]) * w;
    const e = { ...this.dial };
    if (!still && e.opens > 0.5) {
      this.blinks -= dt;
      if (this.blinks < 0) {
        const f = 1 - Math.abs(this.blinks / 0.075 + 1);
        e.opens *= 1 - Math.max(0, f);
        if (f < 0.25) e.arch = 1;
        if (this.blinks < -0.15) this.blinks = 2.2 + ((t * 7.31) % 3);
      }
      // the eyes arrive before the head, and wander now and then
      e.eyeX += clamp(this.eye[1].d * 0.35, -0.7, 0.7) + Math.round(Math.sin(t * 0.61)) * 0.16;
      e.eyeY += clamp(this.eye[0].d * 0.35, -0.6, 0.6);
    }
    this.clothes.face.paint(e);
  }

  dispose() {
    this.clothes.dispose();
    for (const m of this.stains) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
  }
}
