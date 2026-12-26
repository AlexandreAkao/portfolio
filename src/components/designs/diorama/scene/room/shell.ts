/** The shell: the turned base, the herringbone floor, the two wainscoted walls and the window's opening. */
import * as THREE from 'three';
import { box, plate, molding, bend, at, rod, clamp, pictureFrame, profile, rectangle, dice, lathe } from './shapes';
import { COLOR, WINDOW, Q } from './sizes';
import { print } from './drawings';
import type { Bench } from './desk';
import type { Assembly } from './assembly';

const L = Q.x1 - Q.x0;
const P = Q.z1 - Q.z0;

export function base(o: Assembly) {
  const gap = 0.1;
  const l = L + Q.esp + gap * 2;
  const p = P + Q.esp + gap * 2;
  const m = at(Q.esp / 2, 0, -Q.esp / 2);
  // the moulding from the bottom up: foot, torus, cove, band and the lip that holds the floor
  const walnut = profile([[-0.3, -0.4], [0.115, -0.4, 0.02], [0.125, -0.335, 0.03], [0.09, -0.31, 0.012], [0.05, -0.27, 0.05], [0.03, -0.205, 0.02], [0.03, -0.185, 0.004]], 5);
  o.putMany(molding(l, p, 0.13, walnut), 'wood', COLOR.dark, m);
  o.putMany(molding(l, p, 0.13, profile([[0.02, -0.19], [0.038, -0.185, 0.004], [0.038, -0.155, 0.004], [0.02, -0.15]], 3)), 'brass', '#ffffff', m);
  const flap = profile([[0.02, -0.155], [0.034, -0.15, 0.006], [0.036, -0.03, 0.022], [-0.04, -0.012, 0.01], [-0.12, -0.012]], 5);
  o.putMany(molding(l, p, 0.13, flap), 'wood', COLOR.walnut, m);
  o.put(box(l - 0.17, 0.02, p - 0.17, 0.002), 'wood', COLOR.walnut, at(Q.esp / 2, -0.0225, -Q.esp / 2));
  for (const x of [-1, 1]) for (const z of [-1, 1]) o.put(lathe([[0, 0], [0.09, 0, 0.01], [0.12, 0.05, 0.03], [0.1, 0.1], [0, 0.1]], 28), 'brass', '#e9c98a', at(m.elements[12] + x * (l / 2 - 0.15), -0.49, m.elements[14] + z * (p / 2 - 0.15)));
}

export function floor(o: Assembly) {
  const r = dice(77);
  const border = 0.15;
  const tones = ['#cc9a66', '#c18d59', '#d6a673', '#b98352', '#c99460', '#deb07e'];
  const [w, c] = [0.098, 0.392];
  const [ax, az] = [L / 2 - border, P / 2 - border];
  const g45 = Math.PI / 4;
  const [cs, sn] = [Math.cos(g45), Math.sin(g45)];
  // each block's little box, cut on the border's line
  const parquet = (u: number, v: number, lu: number, lv: number) => {
    const [cu, cv] = [u + lu / 2, v + lv / 2];
    const [cx, cz] = [cu * cs - cv * sn, cu * sn + cv * cs];
    if (Math.abs(cx) > ax + 0.2 || Math.abs(cz) > az + 0.2) return;
    const laid = lu > lv;
    // a block that crosses the edge is cut there: it needs points in the middle
    const cut = Math.abs(cx) + c > ax || Math.abs(cz) + c > az;
    const g = box(c - 0.0035, 0.03, w - 0.0035, 0.0045, 1, cut ? 0.098 : 0);
    const turn = (laid ? 0 : Math.PI / 2) - g45;
    const rise = -0.015 + (r() - 0.5) * 0.0022;
    g.applyMatrix4(at(cx, rise, cz, (r() - 0.5) * 0.004, turn, 0));
    let inside = false;
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) if (Math.abs(q.getX(i)) < ax && Math.abs(q.getZ(i)) < az) inside = true;
    if (!inside) return;
    // back to rest so the grain runs along its length, and cut after that
    const undo = at(cx, rise, cz, 0, turn, 0);
    const inv = undo.clone().invert();
    if (cut) bend(g, (p) => { p.x = clamp(p.x, -ax, ax); p.z = clamp(p.z, -az, az); });
    g.applyMatrix4(inv);
    o.put(g, 'floorboard', tones[Math.floor(r() * tones.length)], undo, { grainAxis: 'x' });
  };
  for (let a = -34; a < 34; a++)
    for (let b = -8; b < 8; b++) {
      const [px, py] = [a * w + b * c, a * w - b * c];
      parquet(px, py, c, w);
      parquet(px - w, py, w, c);
    }
  // a dark border all round, with a light inlay
  const frame = (x: number, z: number, l: number, p: number, color: string) => o.put(box(l, 0.03, p, 0.004, 1), 'floorboard', color, at(x, -0.015, z));
  for (const s of [-1, 1]) {
    frame(0, s * (P / 2 - 0.055), L, 0.108, COLOR.walnut);
    frame(s * (L / 2 - 0.055), 0, 0.108, P - 0.222, COLOR.walnut);
    frame(0, s * (P / 2 - 0.13), L - 0.224, 0.036, '#e6c48f');
    frame(s * (L / 2 - 0.13), 0, 0.036, P - 0.3, '#e6c48f');
  }
}

export function walls(o: Assembly) {
  const { x0, x1, z0, z1, tall, esp } = Q;
  const J = WINDOW;
  const smoothPrint = (l: number, a: number, p: number, x: number, y: number, z: number) => o.put(box(l, a, p, 0, 1), 'wall', COLOR.wall, at(x, y, z), { together: true, worn: 0 });
  const y0 = -0.03;
  const mid = (a: number, b: number) => (a + b) / 2;
  smoothPrint(L + esp, tall - y0, esp, mid(x0, x1 + esp), mid(y0, tall), z0 - esp / 2);
  // the window's wall, in four parts around the opening
  const px = x1 + esp / 2;
  smoothPrint(esp, J.y0 - y0, P, px, mid(y0, J.y0), mid(z0, z1));
  smoothPrint(esp, tall - J.y1, P, px, mid(J.y1, tall), mid(z0, z1));
  smoothPrint(esp, J.y1 - J.y0, J.z0 - z0, px, mid(J.y0, J.y1), mid(z0, J.z0));
  smoothPrint(esp, J.y1 - J.y0, z1 - J.z1, px, mid(J.y0, J.y1), mid(J.z1, z1));

  // top and ends in cream, with the edge worn
  const cap = (l: number, a: number, p: number, x: number, y: number, z: number) => o.put(box(l, a, p, 0.014, 2), 'paintwork', COLOR.cream, at(x, y, z));
  cap(L + esp + 0.05, 0.05, esp + 0.05, mid(x0, x1 + esp), tall + 0.02, z0 - esp / 2);
  cap(esp + 0.05, 0.05, P + 0.03, px, tall + 0.02, mid(z0, z1) + 0.025);
  cap(0.036, tall + 0.02, esp + 0.03, x0 - 0.012, tall / 2 - 0.015, z0 - esp / 2);
  cap(esp + 0.03, tall + 0.02, 0.036, px, tall / 2 - 0.015, z1 + 0.012);

  // upright boards, skirting and the rail on top
  const r = dice(9);
  const wainscotH = 0.6;
  const plank = 0.121;
  const n1 = Math.round(L / plank);
  const n2 = Math.round(P / plank);
  const tone = () => ['#64726f', '#677673', '#606d6b', '#667371'][Math.floor(r() * 4)];
  for (let i = 0; i < n1; i++) o.put(box(L / n1 - 0.003, wainscotH, 0.02, 0.0065, 2), 'paintwork', tone(), at(x0 + ((i + 0.5) * L) / n1, wainscotH / 2, z0 + 0.01), { grainAxis: 'y', worn: 0.4 });
  for (let i = 0; i < n2; i++) o.put(box(0.02, wainscotH, P / n2 - 0.003, 0.0065, 2), 'paintwork', tone(), at(x1 - 0.01, wainscotH / 2, z0 + ((i + 0.5) * P) / n2), { grainAxis: 'y', worn: 0.4 });
  const groove = (perf: [number, number, number][], color: string) => {
    // profile: [how far it stands off the wall, y0, height]
    for (const [d, y, a] of perf) {
      o.put(box(L, a, d, Math.min(a, d) * 0.4, 3), 'paintwork', color, at(0, y + a / 2, z0 + d / 2), { worn: 0.7 });
      o.put(box(d, a, P, Math.min(a, d) * 0.4, 3), 'paintwork', color, at(x1 - d / 2, y + a / 2, 0), { worn: 0.7 });
    }
  };
  groove([[0.036, 0, 0.1], [0.028, 0.095, 0.022]], COLOR.skirting);
  groove([[0.044, wainscotH - 0.004, 0.022], [0.03, wainscotH - 0.03, 0.028]], COLOR.skirting);
  // a thin crown moulding
  groove([[0.03, tall - 0.05, 0.05], [0.018, tall - 0.075, 0.028]], COLOR.cream);
}

export function windowFrame(o: Assembly) {
  const J = WINDOW;
  const [lz, ay] = [J.z1 - J.z0, J.y1 - J.y0];
  const [cz, cy] = [(J.z0 + J.z1) / 2, (J.y0 + J.y1) / 2];
  const sideFace = Q.x1;
  // facing into the room: the piece's +Z becomes the world's -X
  const turn = -Math.PI / 2;
  const honey = COLOR.honey;
  o.putMany(pictureFrame(lz + 0.17, ay + 0.17, 0.088, 0.034, 0.008), 'wood', honey, at(sideFace - 0.017, cy, cz, 0, turn));
  o.putMany(pictureFrame(lz + 0.205, ay + 0.205, 0.022, 0.022, 0.006), 'wood', honey, at(sideFace - 0.012, cy, cz, 0, turn));
  // the frame inside the opening
  for (const s of [-1, 1]) o.put(box(Q.esp + 0.01, ay, 0.02, 0.003), 'wood', honey, at(sideFace + Q.esp / 2, cy, cz + s * (lz / 2 - 0.01)), { grainAxis: 'y' });
  o.put(box(Q.esp + 0.01, 0.02, lz, 0.003), 'wood', honey, at(sideFace + Q.esp / 2, J.y1 - 0.01, cz));
  // a thick sill, with its nose and the brackets
  o.put(box(0.21, 0.036, lz + 0.26, 0.014, 3), 'wood', '#d29f66', at(sideFace - 0.045, J.y0 - 0.014, cz));
  for (const s of [-1, 1]) {
    const m = new THREE.Shape();
    m.moveTo(0, 0);
    m.lineTo(0.1, 0);
    m.quadraticCurveTo(0.085, -0.045, 0.035, -0.055);
    m.quadraticCurveTo(0.02, -0.09, 0, -0.1);
    m.closePath();
    o.put(plate(m, 0.03, 0.005), 'wood', honey, at(sideFace, J.y0 - 0.031, cz + s * 0.46, 0, Math.PI));
  }
  // two sashes with glazing bars, hinges and the brass latch
  const leafW = lz / 2 - 0.022;
  for (const s of [-1, 1]) {
    o.sub(at(sideFace + 0.05, cy, cz + s * (leafW / 2 + 0.001), 0, turn), () => {
      o.putMany(pictureFrame(leafW, ay - 0.04, 0.045, 0.034, 0.006), 'wood', '#cd985e', undefined);
      for (const t of [-1, 1]) o.put(box(leafW - 0.08, 0.018, 0.02, 0.005), 'wood', '#cd985e', at(0, (t * (ay - 0.12)) / 6, 0));
      o.put(box(0.018, ay - 0.12, 0.02, 0.005), 'wood', '#cd985e');
      for (const t of [-1, 1]) o.put(rod([s * (leafW / 2 - 0.002), t * 0.3 - 0.03, 0.02], [s * (leafW / 2 - 0.002), t * 0.3 + 0.03, 0.02], 0.007), 'brass');
    });
  }
  o.put(box(0.012, 0.11, 0.022, 0.005), 'brass', '#ffffff', at(sideFace + 0.028, cy - 0.02, cz));
  o.put(rod([0, 0, 0], [-0.03, 0, 0], 0.006), 'brass', '#ffffff', at(sideFace + 0.028, cy - 0.02, cz));
  o.put(box(0.012, 0.016, 0.06, 0.006), 'brass', '#ffffff', at(sideFace - 0.002, cy - 0.02, cz + 0.02));
}

/** A ceiling nobody sees: it only casts shade, so the sun comes in through the window and not over the walls. */
export function shadowCeiling(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(L + 0.5, 0.02, P + 0.5), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  m.position.set(0.1, Q.tall + 0.06, -0.1);
  m.castShadow = true;
  m.name = 'ceiling';
  return m;
}

export function plaque({ o, I, smoothPrint }: Bench) {
  const m = at(0, -0.1, Q.z1 + 0.143);
  o.put(plate(rectangle(0.42, 0.09, 0.012), 0.012, 0.004), 'brass', '#ffffff', m);
  o.put(print(0.4, 0.0857, I.plaque), smoothPrint, '#ffffff', m.clone().multiply(at(0, 0, 0.0065)), { worn: 0, shadowTone: false });
}
