/**
 * The workbench: takes piece by piece and gives back one mesh per material, with colour, grain and wear baked into the
 * vertices, and with each piece's place and turn in the arrival, when the model is put together (see BUILD).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, dice } from './shapes';
import type { Surfaces, SurfaceName } from './surfaces';

export interface PieceOptions {
  /** This piece's worn edge, 0..1 (1 by default; the material multiplies it). */
  worn?: number;
  /** The local axis the grain runs along. By default, the longest side. */
  grainAxis?: 'x' | 'y' | 'z';
  /** Carries on the neighbouring piece's weave (a wall made of several parts). */
  together?: boolean;
}
interface Batch {
  material: THREE.Material;
  shadowTone: boolean;
  geos: THREE.BufferGeometry[];
}

const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _v = new THREE.Vector3();
const _c = new THREE.Color();
/** The turns that take the grain's axis to X. */
const LAY: Record<'x' | 'y' | 'z', THREE.Quaternion> = {
  x: new THREE.Quaternion(),
  y: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2),
  z: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2),
};

/** The box the pieces' centres are written against, in bytes: the shader needs one point per piece, not an exact one. */
const REACH = { x: 4.8, y: 3.2, z: 4.8 };
const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 254);

/** Shared by everything the bench makes: 0 an empty table, 1 the whole model. */
export const building = { uBuilt: { value: 1 } };
/** Each piece drops into place and grows to its size, from the floor up. `rPiece`: its centre, and its turn (1 = it was always there). */
export const BUILD_PARS = /* glsl */ `
attribute vec4 rPiece; uniform float uBuilt;
vec3 inPlace(vec3 p) {
  if (uBuilt >= 1. || rPiece.w > .998) return p;
  float k = clamp((uBuilt * 1.3 - rPiece.w) / .3, 0., 1.);
  float b = k - 1.;
  float grown = 1. + b * b * (2.2 * b + 1.2);
  vec3 centre = (rPiece.xyz - .5) * vec3(${REACH.x.toFixed(1)}, ${REACH.y.toFixed(1)}, ${REACH.z.toFixed(1)});
  return centre + (p - centre) * grown + vec3(0., .34 * b * b, 0.);
}
`;

export class Assembly {
  /** True while the pieces made are the table's: they stand there before the model does. */
  standing = false;
  private batches = new Map<string, Batch>();
  private pile: THREE.Matrix4[] = [new THREE.Matrix4()];
  private r = dice(4242);
  /** Its own dice: the turns must not change the grain the first one deals. */
  private turns = dice(97);
  constructor(readonly mat: Surfaces) {}

  sub(m: THREE.Matrix4, f: () => void): this {
    this.pile.push(this.pile[this.pile.length - 1].clone().multiply(m));
    f();
    this.pile.pop();
    return this;
  }

  put(source: THREE.BufferGeometry, material: SurfaceName | THREE.Material, color = '#ffffff', m?: THREE.Matrix4, o: PieceOptions & { shadowTone?: boolean } = {}): this {
    const mat = typeof material === 'string' ? this.mat[material] : material;
    if (material === 'brass' && color === '#ffffff') color = '#d6a14c';
    const total = this.pile[this.pile.length - 1].clone();
    if (m) total.multiply(m);
    total.decompose(_p, _q, _s);
    const g = new THREE.BufferGeometry();
    const n = source.attributes.position.count;
    if (!source.attributes.normal) source.computeVertexNormals();
    g.setAttribute('position', source.attributes.position.clone());
    g.setAttribute('normal', source.attributes.normal.clone());
    g.setIndex(source.index ? Array.from(source.index.array) : Array.from({ length: n }, (_, i) => i));

    // at rest: the piece at its final size, its grain laid along X, with an offset of its own
    source.computeBoundingBox();
    const side = source.boundingBox!.getSize(new THREE.Vector3()).multiply(new THREE.Vector3(Math.abs(_s.x), Math.abs(_s.y), Math.abs(_s.z)));
    const grainAxis = o.grainAxis ?? (o.together ? 'x' : side.x >= side.y && side.x >= side.z ? 'x' : side.y >= side.z ? 'y' : 'z');
    const lies = LAY[grainAxis];
    const offset = o.together ? [_p.x, _p.y, _p.z] : [this.r() * 3, this.r() * 3, this.r() * 3];
    const rep = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(source.attributes.position, i).multiply(_s).applyQuaternion(lies);
      rep[i * 3] = _v.x + offset[0];
      rep[i * 3 + 1] = _v.y + offset[1];
      rep[i * 3 + 2] = _v.z + offset[2];
    }
    g.setAttribute('rPos', new THREE.BufferAttribute(rep, 3));
    g.applyMatrix4(total);

    const q = _q.clone().multiply(lies.clone().invert());
    const turn = new Int16Array(n * 4);
    const tone = new Uint8Array(n * 4);
    _c.set(color);
    const s = _c.getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
    const ink = source.attributes.ink as THREE.BufferAttribute | undefined;
    const worn = (o.worn ?? 1) * 255;
    for (let i = 0; i < n; i++) {
      turn[i * 4] = q.x * 32767;
      turn[i * 4 + 1] = q.y * 32767;
      turn[i * 4 + 2] = q.z * 32767;
      turn[i * 4 + 3] = q.w * 32767;
      tone[i * 4] = Math.min(255, s.r * (ink ? ink.getX(i) : 1) * 255);
      tone[i * 4 + 1] = Math.min(255, s.g * (ink ? ink.getY(i) : 1) * 255);
      tone[i * 4 + 2] = Math.min(255, s.b * (ink ? ink.getZ(i) : 1) * 255);
      tone[i * 4 + 3] = worn;
    }
    g.setAttribute('rRest', new THREE.BufferAttribute(turn, 4, true));
    g.computeBoundingBox();
    const [centre, size] = [g.boundingBox!.getCenter(_v), g.boundingBox!.getSize(_s)];
    // from the floor up, the big pieces (the walls, the desk's top) ahead of what goes on them
    const big = Math.max(size.x, size.y, size.z) > 1.1;
    const at = clamp((centre.y + 0.45) / 2.6) * (big ? 0.45 : 0.72) + (big ? 0 : this.turns() * 0.26);
    const piece = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) piece.set([byte(centre.x / REACH.x + 0.5), byte(centre.y / REACH.y + 0.5), byte(centre.z / REACH.z + 0.5), this.standing ? 255 : byte(at)], i * 4);
    g.setAttribute('rPiece', new THREE.BufferAttribute(piece, 4, true));
    g.setAttribute('rTint', new THREE.BufferAttribute(tone, 4, true));
    if ((mat as THREE.MeshStandardMaterial).map) g.setAttribute('uv', source.attributes.uv?.clone() ?? new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (total.determinant() < 0) {
      const ix = g.index!;
      for (let i = 0; i < ix.count; i += 3) {
        const t = ix.getX(i + 1);
        ix.setX(i + 1, ix.getX(i + 2));
        ix.setX(i + 2, t);
      }
    }
    const shadowTone = o.shadowTone ?? true;
    const k = `${mat.uuid}|${shadowTone}`;
    let l = this.batches.get(k);
    if (!l) this.batches.set(k, (l = { material: mat, shadowTone, geos: [] }));
    l.geos.push(g);
    return this;
  }

  /** A four-slat frame or a run profile, with the right grain on each part. */
  putMany(pieces: { g: THREE.BufferGeometry; m?: THREE.Matrix4; grainAxis?: 'x' | 'y' | 'z' }[], material: SurfaceName | THREE.Material, color?: string, m = new THREE.Matrix4(), o: PieceOptions & { shadowTone?: boolean } = {}): this {
    for (const q of pieces) this.put(q.g, material, color, q.m ? m.clone().multiply(q.m) : m, { ...o, grainAxis: q.grainAxis ?? o.grainAxis });
    return this;
  }

  /** One mesh per material, one at a time. The bench is left empty for the next piece. */
  *meshes() {
    const batches = [...this.batches.values()];
    this.batches.clear();
    for (const l of batches) {
      const g = mergeGeometries(l.geos, false);
      l.geos.forEach((x) => x.dispose());
      if (!g) throw new Error(`Diorama: the pieces of ${l.material.name} do not merge`);
      const m = new THREE.Mesh(g, l.material);
      m.castShadow = l.shadowTone;
      m.receiveShadow = true;
      yield m;
    }
  }

  /** The same, all at once and in a group. */
  group(name = ''): THREE.Group {
    const s = new THREE.Group();
    s.name = name;
    s.add(...this.meshes());
    return s;
  }
}
