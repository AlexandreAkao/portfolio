/**
 * Outside: the real table the miniature stands on, the wall behind it, and the things at their real size.
 * All in one group turned 45 degrees, so the table runs level for whoever looks.
 */
import * as THREE from 'three';
import { at, bend, box, cyl, dice, lathe, plate, rectangle, torus, tube } from './shapes';
import { surface } from './surfaces';
import type { Bench } from './desk';
import { LETTERING, makeCanvas, texture } from './drawings';
import { patch } from '../craft/triplanar';

export const TABLE_Y = -0.49;
export const TURN = -Math.PI / 4;
/** Where the flip clock stands, in the table's own space, and its size against the one it was modelled at. */
export const CLOCK = { x: -1.62, z: 2.42, turn: 0.22, scale: 0.46 };
/** The table's far edge, where it meets the wall. */
const BACK = -4.1;

export const outsideWindow = { uStrength: { value: 1 }, uSlide: { value: 0 }, uDir: { value: new THREE.Vector3(1, 1, 0) } };
/** The light of a window nobody sees: it draws the panes on the table and on the wall. */
function windowGobo(m: THREE.Material) {
  patch(m, 'outside', (s) => {
    Object.assign(s.uniforms, outsideWindow);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorldAt;').replace('#include <project_vertex>', '#include <project_vertex>\nvWorldAt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        varying vec3 vWorldAt; uniform float uStrength, uSlide; uniform vec3 uDir;
        float paneAt(vec2 q) {
          vec2 f = abs(fract(q) - .5);
          vec2 b = smoothstep(vec2(.47), vec2(.40), f);
          return b.x * b.y;
        }
        float gobo(vec3 p) {
          // takes the point along the sun's direction to the plane of an imaginary window
          vec3 d = normalize(uDir);
          vec3 q = p + d * ((9. - p.x) / max(d.x, .15));
          vec2 j = vec2(q.z + uSlide, q.y - d.y * 9. / max(d.x, .15) + 1.2);
          vec2 g = j / vec2(2.5, 2.9);
          vec2 border = smoothstep(vec2(2.02), vec2(1.94), abs(g - vec2(.0, .0)));
          return paneAt(g) * border.x * border.y;
        }`,
      )
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float k = mix(1., gobo(vWorldAt), uStrength); reflectedLight.directDiffuse *= mix(.1, .22, k); reflectedLight.directSpecular *= mix(.02, .12, k);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularDirect *= mix(.02, .1, k);\n#endif\n}');
  });
  return m;
}

export function outsideMaterials() {
  const table = surface('wood', { scale: 0.95, contrast: 0.75, varnish: 0.35, roughness: 0.46, worn: 0.4 });
  const wall = surface('plaster', { scale: 0.3, relief: 1.1, roughness: 0.95, worn: 0, contrast: 1 });
  windowGobo(table);
  windowGobo(wall);
  return { table, wall };
}

export function realTable({ o }: Bench, m: ReturnType<typeof outsideMaterials>) {
  const r = dice(15);
  const tones = ['#5d3a24', '#54331f', '#654029', '#5a3820', '#613c26'];
  const wide = 1.35;
  let i = 0;
  for (let z = BACK + wide / 2; z < 13; z += wide) {
    let x = -16 + r() * 4;
    while (x < 16) {
      const c = 9 + r() * 5;
      o.put(box(c - 0.012, 0.3, wide - 0.012, 0.018, 3), m.table, tones[i++ % 5], at(x + c / 2, TABLE_Y - 0.15, z), { shadowTone: false });
      x += c;
    }
  }
  o.put(box(40, 0.02, 20, 0.001), 'rubber', '#1a100a', at(0, TABLE_Y - 0.2, 4), { shadowTone: false });
}
export function realWall({ o }: Bench, m: ReturnType<typeof outsideMaterials>) {
  o.put(box(44, 16, 0.2, 0.001, 1), m.wall, '#ffffff', at(0, TABLE_Y + 7, BACK - 0.12), { shadowTone: false, worn: 0 });
}

/** A mug, a brush, paint pots: the things of whoever made the miniature. */
export function tableThings({ o }: Bench) {
  // an enamel mug
  o.sub(at(3.2, TABLE_Y, 0.75, 0, 2.2, 0, 0.92), () => {
    o.put(lathe([[0, 0.01], [0.52, 0.01], [0.56, 0.05, 0.05], [0.575, 1.16, 0.01], [0.605, 1.18, 0.014], [0.605, 1.205, 0.014], [0.565, 1.205, 0.014], [0.545, 1.16], [0.53, 0.09, 0.05], [0, 0.07]], 72, 5), 'enamel', '#efe7d6');
    o.put(lathe([[0.576, 1.165], [0.612, 1.178, 0.016], [0.612, 1.212, 0.016], [0.56, 1.212, 0.016], [0.552, 1.17]], 72, 5), 'enamel', '#31465a');
    o.put(new THREE.CircleGeometry(0.538, 48), 'enamel', '#3b1d10', at(0, 0.98, 0, -Math.PI / 2), { worn: 0 });
    o.put(bend(tube([[0.55, 1.0, 0], [0.8, 1.0, 0], [0.96, 0.8, 0], [0.93, 0.5, 0], [0.76, 0.3, 0], [0.56, 0.26, 0]], 0.058, 48, 16), (p) => { p.z *= 1.4; }), 'enamel', '#efe7d6');
  });
  // a pot of the wall's paint, its lid beside it and the used brush
  o.sub(at(1.75, TABLE_Y, 2.35, 0, 0.3), () => {
    o.put(lathe([[0, 0.01], [0.2, 0.01], [0.23, 0.04, 0.03], [0.23, 0.27, 0.03], [0.19, 0.31, 0.02], [0.19, 0.38, 0.006], [0.175, 0.38, 0.006], [0.17, 0.3], [0, 0.29]], 52, 5), 'enamel', '#7b8b8a');
    for (const y of [0.325, 0.35]) o.put(torus(0.191, 0.006, 8, 48), 'enamel', '#6c7b7a', at(0, y, 0, Math.PI / 2));
    o.put(new THREE.CircleGeometry(0.172, 40), 'enamel', '#8b9b98', at(0, 0.3, 0, -Math.PI / 2), { worn: 0 });
    o.put(lathe([[0.2312, 0.07], [0.2312, 0.23]], 52), 'paper', '#efe3c9', at(0, 0, 0), { worn: 0 });
    o.put(lathe([[0, 0], [0.205, 0, 0.004], [0.215, 0.012, 0.004], [0.215, 0.07, 0.01], [0, 0.074]], 52), 'metal', '#c4c8cb', at(0.52, 0, 0.12));
  });
  o.sub(at(1.28, TABLE_Y + 0.062, 2.95, 0, 0.36), () => {
    o.put(lathe([[0, -0.95], [0.03, -0.93, 0.02], [0.052, -0.35, 0.2], [0.036, 0.12, 0.1], [0.04, 0.2], [0, 0.2]], 30, 8), 'wood', '#c4553a', at(0, 0, 0, 0, 0, Math.PI / 2), { grainAxis: 'y' });
    o.put(lathe([[0.041, 0.18], [0.047, 0.2, 0.006], [0.045, 0.42, 0.01], [0.038, 0.46]], 30), 'metal', '#cfd3d6', at(0, 0, 0, 0, 0, Math.PI / 2));
    o.put(bend(lathe([[0.037, 0.45], [0.05, 0.55, 0.05], [0.026, 0.7, 0.06], [0, 0.78]], 40, 6), (p) => { const a = Math.atan2(p.z, p.x); const k = 1 + 0.07 * Math.sin(a * 17); p.x *= k; p.z *= k * 0.8; }), 'fabric', '#7b8b8a', at(0, 0, 0, 0, 0, Math.PI / 2), { grainAxis: 'y' });
  });
}

/* ------------------------------------------------------------ flip clock */

export interface DeskClock {
  group: THREE.Group;
  show(text: string, dt: number, still: boolean): void;
}
/** A split-flap desk clock: it shows the scroll's hour, and a flap falls when it changes. */
export function flipClockModel(b: Bench, assemble: () => THREE.Group): DeskClock {
  const { o } = b;
  const [l, a, p] = [2.5, 1.22, 0.72];
  o.put(bend(box(l, a, p, 0.16, 6, 0.2), (q) => { if (q.z > 0) q.z -= (q.y + a / 2) * 0.12; }), 'enamel', '#c4553a', at(0, a / 2 + 0.05, 0));
  for (const s of [-1, 1]) o.put(box(0.34, 0.06, p * 0.7, 0.02, 3), 'rubber', '#26282b', at(s * 0.85, 0.03, 0));
  const inc = -0.12;
  const front = p / 2 - 0.075;
  o.sub(at(0, a / 2 + 0.05, front, inc), () => {
    o.put(plate(rectangle(2.14, 0.9, 0.08), 0.03, 0.008, 3), 'plastic', '#202326', at(0, 0, 0.0));
    for (const s of [-1, 1]) {
      o.put(plate(rectangle(0.96, 0.76, 0.05), 0.02, 0.006, 3), 'plastic', '#2b2f33', at(s * 0.52, 0, 0.012));
      for (const e of [-1, 1]) o.put(cyl(0.032, 0.032, 0.03, 18), 'brass', '#ffffff', at(s * 0.52 + e * 0.455, 0, 0.045, 0, 0, Math.PI / 2));
    }
  });
  o.put(cyl(0.09, 0.09, 0.09, 30), 'brass', '#ffffff', at(l / 2 + 0.03, a * 0.62, -0.05, 0, 0, Math.PI / 2));
  const group = assemble();
  const pegboard = new THREE.Group();
  pegboard.position.set(0, a / 2 + 0.05, front);
  pegboard.rotation.x = inc;
  group.add(pegboard);

  const [W, H] = [0.88, 0.68];
  const leaves = [0, 1].map((k) => {
    const makes = () => {
      const [c, x] = makeCanvas(352, 272);
      return { c, x, t: texture(c), v: '' };
    };
    const [old, fresh] = [makes(), makes()];
    const write = (f: typeof old, v: string) => {
      if (f.v === v) return;
      f.v = v;
      const { x } = f;
      const g = x.createLinearGradient(0, 0, 0, 272);
      g.addColorStop(0, '#34383d');
      g.addColorStop(0.5, '#23262a');
      g.addColorStop(0.505, '#2f3338');
      g.addColorStop(1, '#25282c');
      x.fillStyle = g;
      x.fillRect(0, 0, 352, 272);
      x.fillStyle = '#f5ecd6';
      x.font = `700 238px ${LETTERING}`;
      x.textAlign = 'center';
      x.textBaseline = 'alphabetic';
      x.fillText(v, 176, 222);
      x.fillStyle = 'rgba(0,0,0,.75)';
      x.fillRect(0, 134, 352, 4);
      f.t.needsUpdate = true;
    };
    const mat = (f: typeof old) => new THREE.MeshStandardMaterial({ map: f.t, roughness: 0.55 });
    const [mv, mn] = [mat(old), mat(fresh)];
    const sock = (up: boolean) => {
      const g = new THREE.PlaneGeometry(W, H / 2);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / 2 + (up ? 0.5 : 0));
      return g.translate(0, up ? H / 4 : -H / 4, 0);
    };
    const g = new THREE.Group();
    g.position.set(k ? 0.52 : -0.52, 0, 0.03);
    const newUp = new THREE.Mesh(sock(true), mn);
    const oldLow = new THREE.Mesh(sock(false), mv);
    // the falling flap: its front is the old upper half; its back, the new lower one
    const falling = new THREE.Group();
    const f1 = new THREE.Mesh(sock(true), mv);
    const g2 = sock(false);
    g2.rotateX(Math.PI);
    const f2 = new THREE.Mesh(g2, mn);
    falling.add(f1, f2);
    falling.position.z = 0.012;
    f2.position.z = -0.002;
    g.add(newUp, oldLow, falling);
    g.traverse((q) => { (q as THREE.Mesh).receiveShadow = true; });
    pegboard.add(g);
    return { old, fresh, write, falling, t: 1 };
  });
  return {
    group,
    show(text, dt, still) {
      text.split(':').forEach((v, k) => {
        const f = leaves[k];
        if (f.fresh.v === '') {
          f.write(f.old, v);
          f.write(f.fresh, v);
        }
        if (f.t >= 1 && f.fresh.v !== v) {
          f.write(f.old, f.fresh.v);
          f.write(f.fresh, v);
          f.t = still ? 1 : 0;
        }
        if (f.t < 1) f.t = Math.min(1, f.t + dt / 0.26);
        if (f.t >= 1) f.write(f.old, f.fresh.v);
        const q = f.t * f.t;
        f.falling.rotation.x = q * Math.PI;
        f.falling.visible = f.t < 1;
      });
    },
  };
}
