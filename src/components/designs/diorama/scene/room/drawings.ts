/** Everything printed or woven in the room, painted on canvas: prints, photos, book spines, rug, keycaps, the view. */
import * as THREE from 'three';
import { skillGroups } from '@data/skills';
import { dice, TAU } from './shapes';

type Ctx = CanvasRenderingContext2D;
export type Crop = [number, number, number, number];
export const LETTERING = "'Bricolage Grotesque Variable', sans-serif";
export const MONO = "'Martian Mono Variable', monospace";

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}
export function texture(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** One big sheet with every print: a single material for all of them. */
export class Sheet {
  readonly c: HTMLCanvasElement;
  readonly x: Ctx;
  private px = 0;
  private py = 0;
  private tall = 0;
  private tex?: THREE.CanvasTexture;
  constructor(w: number, h: number) {
    [this.c, this.x] = makeCanvas(w, h);
  }
  piece(w: number, h: number, paint: (x: Ctx, w: number, h: number) => void): Crop {
    if (this.px + w > this.c.width) {
      this.px = 0;
      this.py += this.tall;
      this.tall = 0;
    }
    if (this.py + h > this.c.height) throw new Error('Diorama: the sheet of prints is full');
    const { x } = this;
    x.save();
    x.beginPath();
    x.rect(this.px, this.py, w, h);
    x.clip();
    x.translate(this.px, this.py);
    paint(x, w, h);
    x.restore();
    const r: Crop = [(this.px + 1) / this.c.width, 1 - (this.py + h - 1) / this.c.height, (w - 2) / this.c.width, (h - 2) / this.c.height];
    this.px += w + 4;
    this.tall = Math.max(this.tall, h + 4);
    return r;
  }
  texture() {
    return (this.tex ??= texture(this.c));
  }
}
/** Paper with the crop `r`, facing +Z. */
export function print(l: number, a: number, [u, v, du, dv]: Crop, sx = 1, sy = 1): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(l, a, sx, sy);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * du, v + uv.getY(i) * dv);
  return g;
}
export function disc(r: number, [u, v, du, dv]: Crop, seg = 48): THREE.CircleGeometry {
  const g = new THREE.CircleGeometry(r, seg);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * du, v + uv.getY(i) * dv);
  return g;
}

function grains(x: Ctx, w: number, h: number, strength: number, s = 5) {
  const r = dice(s);
  for (let i = 0; i < (w * h) / 90; i++) {
    x.fillStyle = r() > 0.5 ? `rgba(255,250,235,${r() * strength})` : `rgba(40,22,10,${r() * strength})`;
    x.fillRect(r() * w, r() * h, 1 + r() * 2.2, 1 + r() * 2.2);
  }
}

function monsteraLeaf(x: Ctx, cx: number, cy: number, t: number, turn: number, color: string, back: string) {
  x.save();
  x.translate(cx, cy);
  x.rotate(turn);
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(0, t * 0.55);
  x.bezierCurveTo(-t * 0.9, t * 0.75, -t * 0.95, -t * 0.55, 0, -t);
  x.bezierCurveTo(t * 0.95, -t * 0.55, t * 0.9, t * 0.75, 0, t * 0.55);
  x.fill();
  x.strokeStyle = back;
  x.fillStyle = back;
  x.lineCap = 'round';
  x.lineWidth = t * 0.075;
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const y = t * (0.3 - i * 0.23);
      x.beginPath();
      x.moveTo(s * t * 0.95, y - t * 0.2);
      x.quadraticCurveTo(s * t * 0.55, y - t * 0.02, s * t * (0.26 + (i % 2) * 0.07), y);
      x.stroke();
    }
  x.lineWidth = t * 0.028;
  x.beginPath();
  x.moveTo(0, t * 0.95);
  x.lineTo(0, -t * 0.86);
  x.stroke();
  x.restore();
}

const PHOTOS: ((x: Ctx, w: number, h: number) => void)[] = [
  // a sailing raft late in the afternoon
  (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f2a65a');
    g.addColorStop(0.6, '#f6d3a0');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff1cf';
    x.beginPath();
    x.arc(w * 0.7, h * 0.5, w * 0.12, 0, TAU);
    x.fill();
    x.fillStyle = '#2f7d8c';
    x.fillRect(0, h * 0.62, w, h);
    x.fillStyle = '#f7efdc';
    x.beginPath();
    x.moveTo(w * 0.36, h * 0.2);
    x.quadraticCurveTo(w * 0.62, h * 0.46, w * 0.55, h * 0.64);
    x.lineTo(w * 0.33, h * 0.66);
    x.fill();
    x.strokeStyle = '#4b2a18';
    x.lineWidth = w * 0.03;
    x.beginPath();
    x.moveTo(w * 0.2, h * 0.68);
    x.quadraticCurveTo(w * 0.45, h * 0.76, w * 0.68, h * 0.67);
    x.stroke();
  },
  // coconut palms
  (x, w, h) => {
    x.fillStyle = '#8fc7d6';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#ecd9ae';
    x.fillRect(0, h * 0.74, w, h);
    x.lineCap = 'round';
    for (const [px, elev, k] of [[0.34, 0.3, 1], [0.68, 0.42, -0.8]]) {
      x.strokeStyle = '#6b452b';
      x.lineWidth = w * 0.035;
      x.beginPath();
      x.moveTo(w * px, h * 0.86);
      x.quadraticCurveTo(w * (px + 0.02 * k), h * 0.6, w * (px + 0.07 * k), h * elev);
      x.stroke();
      x.strokeStyle = '#2f7a4c';
      x.lineWidth = w * 0.03;
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI + (i / 6) * Math.PI;
        x.beginPath();
        x.moveTo(w * (px + 0.07 * k), h * elev);
        x.quadraticCurveTo(w * (px + 0.07 * k) + Math.cos(a) * w * 0.14, h * elev + Math.sin(a) * h * 0.14, w * (px + 0.07 * k) + Math.cos(a) * w * 0.24, h * elev + h * 0.08 + Math.sin(a) * h * 0.06);
        x.stroke();
      }
    }
  },
  // a chess knight
  (x, w, h) => {
    x.fillStyle = '#c4553a';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#f5ead2';
    x.font = `${w * 0.86}px serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('♞', w / 2, h * 0.54);
  },
  // the moon in a window
  (x, w, h) => {
    x.fillStyle = '#22345c';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#f3e4b6';
    x.beginPath();
    x.arc(w * 0.6, h * 0.36, w * 0.17, 0, TAU);
    x.fill();
    x.fillStyle = '#17233f';
    [0.3, 0.52, 0.4, 0.6, 0.36].forEach((a, i) => x.fillRect(i * w * 0.2, h * (1 - a), w * 0.2, h));
    x.fillStyle = '#ffcf70';
    for (let i = 0; i < 12; i++) x.fillRect(w * (0.05 + ((i * 37) % 90) / 100), h * (0.72 + ((i * 17) % 22) / 100), w * 0.035, w * 0.045);
  },
  // brackets
  (x, w, h) => {
    x.fillStyle = '#2f6a4b';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#f5ead2';
    x.font = `700 ${w * 0.42}px ${MONO}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('</>', w / 2, h / 2);
  },
];

export interface Prints {
  sheet: Sheet;
  monstera: Crop;
  shapes: Crop;
  diagram: Crop;
  photos: Crop[];
  clockText: Crop;
  spines: { r: Crop; color: string }[];
  keycaps: Crop[];
  covers: Crop[];
  label: Crop;
  notes: Crop[];
  cane: Crop;
  plaque: Crop;
  chess: Crop;
  notebook: Crop;
  gradCap: Crop;
}

const COVERS = ['#28476f', '#c4553a', '#dca03a', '#2f6a4b', '#efe3c9', '#7c2f45', '#3f7f8a', '#4a3a5e', '#d98a6a', '#2d3136'];
export const KEYCAPS = ['Esc', ...'1234567890-=', '⌫', '⇥', ...'QWERTYUIOP[]', '\\', '⇪', ...'ASDFGHJKLÇ', '~', '↵', '⇧', ...'ZXCVBNM,.;', '/', '⇧', 'Ctrl', '⌥', '⌘', ' ', '⌘', 'Fn', '←', '↓', '→'];

export function prints(): Prints {
  const f = new Sheet(2048, 2048);
  const monstera = f.piece(420, 560, (x, w, h) => {
    x.fillStyle = '#f1c9c6';
    x.fillRect(0, 0, w, h);
    monsteraLeaf(x, w * 0.56, h * 0.34, 150, 0.35, '#cf4a63', '#f1c9c6');
    monsteraLeaf(x, w * 0.36, h * 0.68, 108, -0.55, '#8d2c49', '#f1c9c6');
    grains(x, w, h, 0.09);
  });
  const shapes = f.piece(420, 560, (x, w, h) => {
    x.fillStyle = '#efe3c9';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#2f6a4b';
    x.beginPath();
    x.arc(w * 0.38, h * 0.36, 118, 0, TAU);
    x.fill();
    x.fillStyle = '#dca03a';
    x.fillRect(w * 0.45, h * 0.4, 165, 200);
    x.fillStyle = '#23262b';
    x.beginPath();
    x.moveTo(50, h * 0.88);
    x.lineTo(w * 0.47, h * 0.56);
    x.lineTo(w * 0.86, h * 0.88);
    x.fill();
    x.fillStyle = '#c4553a';
    x.beginPath();
    x.arc(w * 0.76, h * 0.2, 44, 0, TAU);
    x.fill();
    grains(x, w, h, 0.1, 8);
  });
  const diagram = f.piece(420, 560, (x, w, h) => {
    x.fillStyle = '#28476f';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(255,255,255,.09)';
    x.lineWidth = 1.5;
    for (let k = 0; k < h; k += 28) {
      x.strokeRect(-5, k, w + 10, 28);
      x.strokeRect(k, -5, 28, h + 10);
    }
    // a hexagon: ports and adapters
    x.strokeStyle = '#f3ecdc';
    x.lineWidth = 6;
    x.lineJoin = 'round';
    const hex = (cx: number, cy: number, r: number) => {
      x.beginPath();
      for (let i = 0; i < 6; i++) x.lineTo(cx + Math.cos((i * TAU) / 6) * r, cy + Math.sin((i * TAU) / 6) * r);
      x.closePath();
      x.stroke();
    };
    hex(w / 2, h * 0.5, 130);
    hex(w / 2, h * 0.5, 62);
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * TAU) / 6;
      const [px, py] = [w / 2 + Math.cos(a) * 176, h * 0.5 + Math.sin(a) * 176];
      x.beginPath();
      x.moveTo(w / 2 + Math.cos(a) * 113, h * 0.5 + Math.sin(a) * 113);
      x.lineTo(px, py);
      x.stroke();
      x.fillStyle = i % 2 ? '#dca03a' : '#d8694c';
      x.beginPath();
      x.arc(px, py, 21, 0, TAU);
      x.fill();
      x.stroke();
    }
    grains(x, w, h, 0.07, 12);
  });
  const clockText = f.piece(420, 420, (x, w) => {
    const m = w / 2;
    const g = x.createRadialGradient(m, m, 30, m, m, m);
    g.addColorStop(0, '#fbf3df');
    g.addColorStop(1, '#ecdcb9');
    x.fillStyle = g;
    x.fillRect(0, 0, w, w);
    x.fillStyle = '#2c2420';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `650 46px ${LETTERING}`;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU;
      x.save();
      x.translate(m, m);
      x.rotate(a);
      x.fillRect(i % 5 ? -1.5 : -4, -m + 22, i % 5 ? 3 : 8, i % 5 ? 10 : 20);
      x.restore();
      if (i % 5 === 0) x.fillText(String(i / 5 || 12), m + Math.sin(a) * m * 0.68, m - Math.cos(a) * m * 0.68 + 2);
    }
  });
  const photos = PHOTOS.map((paint) =>
    f.piece(180, 216, (x, w, h) => {
      x.fillStyle = '#f8f1e0';
      x.fillRect(0, 0, w, h);
      x.save();
      x.translate(12, 12);
      x.beginPath();
      x.rect(0, 0, w - 24, h - 58);
      x.clip();
      paint(x, w - 24, h - 58);
      x.restore();
    }),
  );
  const titles = skillGroups.flatMap((g) => g.skills).filter((s) => s.length < 15);
  const r = dice(31);
  const spines = Array.from({ length: 26 }, (_, i) => {
    const color = COVERS[Math.floor(r() * COVERS.length)];
    const lightTone = ['#efe3c9', '#dca03a', '#d98a6a'].includes(color);
    return {
      color,
      r: f.piece(52, 330, (x, w, h) => {
        x.fillStyle = color;
        x.fillRect(0, 0, w, h);
        x.fillStyle = lightTone ? '#3a2418' : '#f0dfb4';
        const strip = i % 3;
        if (strip === 0) {
          x.fillRect(0, 26, w, 5);
          x.fillRect(0, h - 34, w, 5);
        } else if (strip === 1) {
          x.globalAlpha = 0.9;
          x.fillRect(0, h * 0.8, w, 34);
          x.globalAlpha = 1;
        } else x.fillRect(w / 2 - 9, 18, 18, 18);
        x.translate(w / 2, h * 0.45);
        x.rotate(Math.PI / 2);
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.font = `700 29px ${LETTERING}`;
        const t = titles[(i * 7) % titles.length];
        const k = Math.min(1, 200 / x.measureText(t).width);
        x.scale(k, 1);
        x.fillText(t, 0, 2);
      }),
    };
  });
  const keycaps = KEYCAPS.map((t) =>
    f.piece(56, 56, (x, w) => {
      x.fillStyle = '#ffffff';
      x.fillRect(0, 0, w, w);
      x.fillStyle = '#3a332c';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.font = `650 ${t.length > 1 ? 19 : 30}px ${LETTERING}`;
      x.fillText(t, w / 2, w / 2 + 2);
    }),
  );
  const covers = [
    ['#c4553a', '#efe3c9'],
    ['#28476f', '#dca03a'],
    ['#2f6a4b', '#e9a9ae'],
  ].map(([a, b], i) =>
    f.piece(240, 240, (x, w) => {
      x.fillStyle = a;
      x.fillRect(0, 0, w, w);
      x.fillStyle = b;
      if (i === 0) for (let k = 0; k < 6; k++) x.fillRect(20 + k * 35, 200 - k * 26 - 20, 22, 40 + k * 26);
      if (i === 1) {
        x.beginPath();
        x.arc(w / 2, w / 2, 78, 0, TAU);
        x.fill();
        x.fillStyle = a;
        x.fillRect(0, w / 2, w, 12);
        x.fillRect(0, w / 2 + 30, w, 9);
      }
      if (i === 2) {
        x.lineWidth = 16;
        x.strokeStyle = b;
        for (let k = 0; k < 5; k++) {
          x.beginPath();
          x.arc(w / 2, w, 40 + k * 38, Math.PI, 0);
          x.stroke();
        }
      }
      grains(x, w, w, 0.12, i + 3);
    }),
  );
  const label = f.piece(240, 240, (x, w) => {
    x.fillStyle = '#17171a';
    x.fillRect(0, 0, w, w);
    x.strokeStyle = 'rgba(255,255,255,.10)';
    for (let k = 44; k < 118; k += 3) {
      x.lineWidth = k % 4 ? 1 : 1.8;
      x.beginPath();
      x.arc(120, 120, k, 0, TAU);
      x.stroke();
    }
    x.fillStyle = '#dca03a';
    x.beginPath();
    x.arc(120, 120, 42, 0, TAU);
    x.fill();
    x.fillStyle = '#7c2f45';
    x.fillRect(84, 100, 72, 7);
    x.fillRect(94, 134, 52, 5);
    x.fillStyle = '#17171a';
    x.beginPath();
    x.arc(120, 120, 5, 0, TAU);
    x.fill();
  });
  const notes = [['#f4cf57', 'npm run dev'], ['#f0a58d', 'café'], ['#a9cfa0', 'deploy\nsexta?']].map(([color, t], i) =>
    f.piece(150, 150, (x, w) => {
      x.fillStyle = color;
      x.fillRect(0, 0, w, w);
      x.fillStyle = 'rgba(60,40,10,.08)';
      x.fillRect(0, 0, w, 26);
      x.fillStyle = '#3a2a1a';
      x.font = `600 ${i ? 32 : 22}px ${LETTERING}`;
      x.textAlign = 'center';
      t.split('\n').forEach((l, k) => x.fillText(l, w / 2, 86 + k * 36 - (t.includes('\n') ? 14 : 0)));
    }),
  );
  const cane = f.piece(400, 400, (x, w) => {
    // cane weave: eight-sided holes
    x.fillStyle = '#6a4a2c';
    x.fillRect(0, 0, w, w);
    x.lineCap = 'butt';
    const p = 25;
    const parting = (color: string, l: number, f2: () => void) => {
      x.strokeStyle = color;
      x.lineWidth = l;
      x.beginPath();
      f2();
      x.stroke();
    };
    for (let k = -w; k < w * 2; k += p) {
      parting('#c9a066', 5, () => { x.moveTo(k, 0); x.lineTo(k + w, w); });
      parting('#d8b27a', 5, () => { x.moveTo(k, 0); x.lineTo(k - w, w); });
    }
    for (let k = 0; k <= w; k += p) {
      parting('#e8c78f', 3, () => { x.moveTo(k + 5, 0); x.lineTo(k + 5, w); x.moveTo(k + 11, 0); x.lineTo(k + 11, w); });
      parting('#dcb87d', 3, () => { x.moveTo(0, k + 5); x.lineTo(w, k + 5); x.moveTo(0, k + 11); x.lineTo(w, k + 11); });
    }
  });
  const plaque = f.piece(420, 90, (x, w, h) => {
    x.fillStyle = '#c99c48';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#3a2610';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = `600 40px ${MONO}`;
    x.fillText('1:24', w / 2, h / 2 + 2);
    x.strokeStyle = '#3a2610';
    x.lineWidth = 3;
    x.strokeRect(9, 9, w - 18, h - 18);
  });
  const chess = f.piece(320, 320, (x, w) => {
    x.fillStyle = '#5b3a28';
    x.fillRect(0, 0, w, w);
    const c = (w - 32) / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      x.fillStyle = (i + j) % 2 ? '#8a5836' : '#ecd5a8';
      x.fillRect(16 + i * c, 16 + j * c, c, c);
    }
    grains(x, w, w, 0.12, 4);
  });
  const notebook = f.piece(300, 220, (x, w, h) => {
    x.fillStyle = '#f8f1e0';
    x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(60,70,90,.25)';
    for (let i = 0; i < 24; i++) for (let j = 0; j < 17; j++) x.fillRect(12 + i * 12, 12 + j * 12, 2, 2);
    x.strokeStyle = '#28476f';
    x.lineWidth = 3.5;
    x.lineJoin = 'round';
    for (const [a, b] of [[30, 34], [30, 128], [180, 80], [212, 150]]) x.strokeRect(a, b, 62, 40);
    x.beginPath();
    x.moveTo(92, 54);
    x.lineTo(180, 96);
    x.moveTo(92, 148);
    x.lineTo(180, 104);
    x.moveTo(214, 120);
    x.lineTo(236, 150);
    x.stroke();
    x.fillStyle = 'rgba(90,60,30,.18)';
    x.fillRect(w / 2 - 3, 0, 6, h);
  });
  const gradCap = f.piece(60, 60, (x, w) => {
    x.fillStyle = '#23262b';
    x.fillRect(0, 0, w, w);
  });
  return { sheet: f, monstera, shapes, diagram, photos, clockText, spines, keycaps, covers, label, notes, cane, plaque, chess, notebook, gradCap };
}

/** A wool rug: cream field, a border of diamonds and a medallion, with the weave and the wear of use. */
export function rug(): THREE.CanvasTexture {
  const [W, H] = [1536, 1096];
  const [c, x] = makeCanvas(W, H);
  const colors = { cream: '#e9dcc0', soil: '#b9523a', navy: '#2f4a68', mustard: '#d29a3e', rose: '#dba48f' };
  x.fillStyle = colors.soil;
  x.fillRect(0, 0, W, H);
  const frame = (m: number, color: string) => { x.fillStyle = color; x.fillRect(m, m, W - 2 * m, H - 2 * m); };
  frame(34, colors.cream);
  frame(54, colors.navy);
  frame(166, colors.cream);
  frame(182, colors.soil);
  frame(196, colors.cream);
  const diamond = (cx: number, cy: number, a: number, b: number, color: string) => {
    x.fillStyle = color;
    x.beginPath();
    x.moveTo(cx - a, cy);
    x.lineTo(cx, cy - b);
    x.lineTo(cx + a, cy);
    x.lineTo(cx, cy + b);
    x.fill();
  };
  const border = (cx: number, cy: number, i: number) => {
    diamond(cx, cy, 46, 46, colors.cream);
    diamond(cx, cy, 32, 32, i % 2 ? colors.soil : colors.mustard);
    diamond(cx, cy, 14, 14, colors.cream);
  };
  const nx = 13;
  const ny = 9;
  for (let i = 0; i < nx; i++) for (const y of [110, H - 110]) border(110 + (i * (W - 220)) / (nx - 1), y, i);
  for (let j = 1; j < ny - 1; j++) for (const px of [110, W - 110]) border(px, 110 + (j * (H - 220)) / (ny - 1), j);
  // a stepped medallion, as a weaver makes it
  const [mx, my] = [W / 2, H / 2];
  const steps = (a: number, b: number, color: string) => {
    x.fillStyle = color;
    const n = 11;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      x.fillRect(mx - a * (1 - k), my - b * ((i + 1) / n), 2 * a * (1 - k), 2 * b * ((i + 1) / n));
    }
  };
  steps(470, 300, colors.soil);
  steps(425, 268, colors.cream);
  steps(392, 244, colors.navy);
  steps(270, 168, colors.mustard);
  steps(230, 142, colors.cream);
  steps(150, 92, colors.soil);
  steps(64, 40, colors.cream);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    diamond(mx + sx * 452, my + sy * 252, 62, 62, colors.navy);
    diamond(mx + sx * 452, my + sy * 252, 38, 38, colors.rose);
    diamond(mx + sx * 452, my + sy * 252, 16, 16, colors.cream);
  }
  // wool: each row in its own tone, and the trodden middle lighter
  const r = dice(17);
  for (let y = 0; y < H; y += 5) {
    x.fillStyle = `rgba(${r() > 0.5 ? '255,244,220' : '60,30,14'},${0.03 + r() * 0.07})`;
    x.fillRect(0, y, W, 5);
  }
  for (let k = 0; k < 1500; k++) {
    x.fillStyle = `rgba(${r() > 0.5 ? '255,240,214' : '70,34,16'},${r() * 0.12})`;
    x.fillRect(r() * W, Math.floor((r() * H) / 5) * 5, 12 + r() * 90, 5);
  }
  return texture(c);
}

/** The view: sea, dunes and the city, in three tones the hour colours (red = far, green = near, blue = windows). */
export function view(): THREE.CanvasTexture {
  const [W, H] = [1024, 768];
  const [c, x] = makeCanvas(W, H);
  const r = dice(53);
  x.clearRect(0, 0, W, H);
  x.fillStyle = 'rgb(255,0,0)';
  let px = -10;
  while (px < W) {
    const l = 34 + r() * 46;
    const a = 150 + r() * 210 * (0.5 + 0.5 * Math.sin(px * 0.007 + 1));
    x.fillRect(px, H - 150 - a, l, a + 160);
    if (r() > 0.6) x.fillRect(px + l * 0.3, H - 150 - a - 16, l * 0.3, 18);
    px += l + (r() > 0.7 ? 22 : 0);
  }
  x.fillStyle = 'rgb(0,255,0)';
  px = -30;
  while (px < W) {
    const l = 70 + r() * 70;
    const a = 70 + r() * 170;
    x.fillRect(px, H - 60 - a, l, a + 80);
    x.fillStyle = 'rgb(0,255,255)';
    for (let i = 0; i < Math.floor(l / 20); i++) for (let j = 0; j < Math.floor(a / 26); j++) if (r() > 0.42) x.fillRect(px + 9 + i * 20, H - 60 - a + 12 + j * 26, 9, 13);
    x.fillStyle = 'rgb(0,255,0)';
    px += l + 6;
  }
  // coconut palms in front
  x.strokeStyle = 'rgb(0,200,0)';
  x.lineCap = 'round';
  for (const [cx, elev, k] of [[190, 430, 1], [270, 330, -1], [830, 390, 1]]) {
    const top = H - elev;
    x.lineWidth = 11;
    x.beginPath();
    x.moveTo(cx, H);
    x.quadraticCurveTo(cx + 6 * k, H - elev * 0.5, cx + 34 * k, top);
    x.stroke();
    x.lineWidth = 9;
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 1.08 + (i / 8) * Math.PI * 1.16;
      x.beginPath();
      x.moveTo(cx + 34 * k, top);
      x.quadraticCurveTo(cx + 34 * k + Math.cos(a) * 62, top + Math.sin(a) * 58, cx + 34 * k + Math.cos(a) * 112, top + 34 + Math.sin(a) * 26);
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}
