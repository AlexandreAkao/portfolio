/**
 * Dresses the rig: the meshes the worker made of him (figure.ts), his materials, the glasses, and the face that whoever
 * animates him paints.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { recipes, tile } from '../craft/materials';
import type { TileName } from '../craft/tiles';
import { patch, project } from '../craft/triplanar';
import { Face } from './face';
import { COLORS, front, type Piece, type PieceName } from './figure';
import { EYE } from './measures';
import { REST, type Rig } from './rig';
import * as F from './shapes';

const LENS = 0.0305;
function glasses() {
  const parts: THREE.BufferGeometry[] = [];
  const y = EYE.y - 0.0015;
  const cx = EYE.x + 0.0025;
  const zc = Math.max(front(F.head, cx, y) + 0.009, front(F.head, cx, y - LENS) + 0.003, front(F.head, cx - 0.02, y) + 0.004);
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  for (const s of [-1, 1]) {
    m.makeRotationFromEuler(e.set(-0.05, s * 0.2, 0)).setPosition(s * cx, y, zc);
    parts.push(new THREE.TorusGeometry(LENS, 0.0016, 10, 64).applyMatrix4(m));
    const outside = new THREE.Vector3(s * LENS, 0.006, 0).applyMatrix4(m);
    const rod = new THREE.CatmullRomCurve3([
      outside,
      new THREE.Vector3(s * 0.0905, outside.y + 0.0015, outside.z - 0.018),
      new THREE.Vector3(s * 0.1005, outside.y, 0.026),
      new THREE.Vector3(s * 0.1045, outside.y - 0.003, -0.006),
      new THREE.Vector3(s * 0.101, outside.y - 0.02, -0.024),
    ]);
    parts.push(new THREE.TubeGeometry(rod, 24, 0.0014, 7));
    parts.push(new THREE.BoxGeometry(0.0042, 0.004, 0.003).translate(outside.x, outside.y, outside.z));
  }
  const v = cx - LENS;
  parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-v - 0.0006, 0.0075, 0.003], [-0.004, 0.0115, 0.006], [0.004, 0.0115, 0.006], [v + 0.0006, 0.0075, 0.003]].map(([a, b, c]) => new THREE.Vector3(a, y + b, zc + c))), 18, 0.0015, 8));
  return mergeGeometries(parts, false)!;
}

/** `</>`, for the print on the chest. */
function printTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const x = c.getContext('2d')!;
  x.strokeStyle = '#fff';
  x.lineWidth = 36;
  x.lineCap = x.lineJoin = 'round';
  x.beginPath();
  x.moveTo(140, 58);
  x.lineTo(56, 128);
  x.lineTo(140, 198);
  x.moveTo(372, 58);
  x.lineTo(456, 128);
  x.lineTo(372, 198);
  x.moveTo(296, 40);
  x.lineTo(216, 216);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeMaterials() {
  const cloth = (o: { weave: TileName; scale: number; strength: number; sheen: string }) => {
    const m = project(new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.92, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(o.sheen) }), { tile: tile(o.weave), scale: o.scale, strength: o.strength, rough: 0, axis: 'x', fixed: true });
    m.vertexColors = true;
    return m;
  };
  const hair = new THREE.MeshPhysicalMaterial({ color: COLORS.hair, roughness: 0.66, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color('#8d7f86') });
  patch(hair, 'akira-hair', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float valley; varying float vValley;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvValley = valley;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vValley;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix(1.12, .5, clamp(vValley, 0., 1.));')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = min(1., roughnessFactor + vValley * .25);');
  });
  const plain = (name: 'fabric' | 'rubber', scale: number, relief: number, roughness: number) => {
    const r = recipes[name];
    const m = project(new THREE.MeshPhysicalMaterial({ ...r.m, color: '#fff', roughness }), { tile: tile(name), scale: r.scale * scale, strength: r.strength * relief, rough: r.rough, fixed: true });
    if (name === 'fabric') m.sheenColor = new THREE.Color('#fff');
    m.vertexColors = true;
    return m;
  };
  return {
    hoodie: cloth({ weave: 'knit', scale: 13, strength: 0.32, sheen: '#5fae8d' }),
    trousers: cloth({ weave: 'twill', scale: 12, strength: 0.1, sheen: '#6f7f9f' }),
    skin: () => {
      const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.62, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9470') });
      m.vertexColors = true;
      return m;
    },
    hair,
    sneakers: plain('fabric', 5, 0.12, 0.88),
    sole: plain('rubber', 3, 0.3, 0.68),
    rim: new THREE.MeshStandardMaterial({ color: COLORS.rim, metalness: 0.9, roughness: 0.32 }),
    print: new THREE.MeshStandardMaterial({ map: printTexture(), transparent: true, roughness: 0.8, color: COLORS.print, polygonOffset: true, polygonOffsetFactor: -1 }),
  };
}


function geometry(p: Piece) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(p.nor, 3));
  g.setIndex(new THREE.BufferAttribute(p.idx, 1));
  if (p.color) g.setAttribute('color', new THREE.BufferAttribute(p.color, 3));
  if (p.skinIndex) g.setAttribute('skinIndex', new THREE.BufferAttribute(p.skinIndex, 4));
  if (p.skinWeight) g.setAttribute('skinWeight', new THREE.BufferAttribute(p.skinWeight, 4));
  if (p.uv) g.setAttribute('uv', new THREE.BufferAttribute(p.uv, 2));
  if (p.valley) g.setAttribute('valley', new THREE.BufferAttribute(p.valley, 1));
  return g;
}

/** Ties the meshes to a rig and gives back the face to whoever animates it. */
export function dressAkira(rig: Rig, figure: Record<PieceName, Piece>) {
  const mat = makeMaterials();
  const face = new Face();
  const skin = mat.skin();
  skin.map = face.texture;
  const meshes: THREE.Object3D[] = [];
  const sphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, 0), 1.1);
  const wear = (name: PieceName, m: THREE.Material, castShadow = true) => {
    const s = new THREE.SkinnedMesh(geometry(figure[name]), m);
    s.bind(rig.skeleton, new THREE.Matrix4());
    s.boundingSphere = sphere;
    s.castShadow = castShadow;
    s.receiveShadow = true;
    meshes.push(s);
  };
  wear('head', skin);
  wear('hands', mat.skin());
  wear('hoodie', mat.hoodie);
  wear('trousers', mat.trousers);
  wear('sole', mat.sole);
  wear('sneakers', mat.sneakers);
  wear('drawstrings', mat.sneakers);
  wear('print', mat.print, false);
  for (const [g, m] of [[geometry(figure.hair), mat.hair], [glasses(), mat.rim]] as const) {
    const o = new THREE.Mesh(g.translate(0, -REST.head.y, -REST.head.z), m);
    o.castShadow = o.receiveShadow = true;
    rig.bones.head.add(o);
  }
  return {
    meshes,
    face,
    dispose() {
      face.dispose();
      const worn = [...meshes, ...rig.bones.head.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh)] as THREE.Mesh[];
      for (const m of worn) {
        m.geometry.dispose();
        (m.material as THREE.MeshStandardMaterial).map?.dispose();
        (m.material as THREE.Material).dispose();
      }
      rig.skeleton.dispose();
    },
  };
}
