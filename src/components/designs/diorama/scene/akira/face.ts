/**
 * The face, painted as on a resin miniature: two dark, shiny eyes, one-stroke brows, a small mouth. A canvas painted
 * again when the expression changes; each mood is a set of numbers, so he goes from one to the next, and blinks.
 * Unit: 1 mm = 0.001 of his height, the origin between the eyes, y down.
 */
import * as THREE from 'three';
import { EYE, FACE_BOX, SKIN } from './measures';

const SIZE = 640;
const MM = SIZE / 200;
const TOP = (FACE_BOX.y + FACE_BOX.side - EYE.y) * 1000;

export interface Expression {
  /** 0 closed, 1 open, more than 1 wide open. */
  opens: number;
  /** A closed eye: 1 curves down (sleep), -1 up (laughter). */
  arch: number;
  eyeX: number;
  eyeY: number;
  /** Brow: height (negative rises), turn (positive lifts the inner side). */
  browY: number;
  browTilt: number;
  /** Mouth: half width, the smile's curve, opening, roundness, shift. */
  mouthWide: number;
  mouthCurve: number;
  mouthOpen: number;
  mouthRound: number;
  mouthShift: number;
  blush: number;
}
export type Mood = 'neutral' | 'happy' | 'focused' | 'surprised' | 'sleepy' | 'yawn';
export const MOODS: Record<Mood, Expression> = {
  sleepy: { opens: 0, arch: 1, eyeX: 0, eyeY: 0, browY: 3, browTilt: 0.06, mouthWide: 5, mouthCurve: 0.6, mouthOpen: 0, mouthRound: 0, mouthShift: 0, blush: 0.8 },
  yawn: { opens: 0.02, arch: 0.7, eyeX: 0, eyeY: 0, browY: -4, browTilt: 0.22, mouthWide: 7.5, mouthCurve: 0, mouthOpen: 13, mouthRound: 1, mouthShift: 0, blush: 0.8 },
  neutral: { opens: 1, arch: 1, eyeX: 0, eyeY: 0, browY: 0, browTilt: 0, mouthWide: 10.5, mouthCurve: 2.4, mouthOpen: 0, mouthRound: 0, mouthShift: 0, blush: 0.7 },
  happy: { opens: 1.02, arch: -1, eyeX: 0, eyeY: 0, browY: -3.6, browTilt: 0.04, mouthWide: 13.5, mouthCurve: 5.4, mouthOpen: 0, mouthRound: 0, mouthShift: 0, blush: 1 },
  surprised: { opens: 1.14, arch: 1, eyeX: 0, eyeY: 0, browY: -7.5, browTilt: 0.08, mouthWide: 4.6, mouthCurve: 0, mouthOpen: 6.5, mouthRound: 1, mouthShift: 0, blush: 0.8 },
  focused: { opens: 0.9, arch: 1, eyeX: 0, eyeY: 0.15, browY: 2.4, browTilt: -0.12, mouthWide: 8, mouthCurve: 0.8, mouthOpen: 0, mouthRound: 0, mouthShift: 1.6, blush: 0.65 },
};
export const FIELDS = Object.keys(MOODS.neutral) as (keyof Expression)[];

function stain(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rgb: string, strength: number) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb},${strength})`);
  g.addColorStop(0.5, `rgba(${rgb},${strength * 0.5})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

const STROKE = '#2a1914';

function eye(c: CanvasRenderingContext2D, l: 1 | -1, e: Expression) {
  c.save();
  c.translate(l * EYE.x * 1000 + e.eyeX * 3.6, e.eyeY * 3);
  const a = Math.max(0, e.opens);
  c.lineCap = 'round';
  if (a < 0.24) {
    // closed: a single arc, its outer corner marked
    c.beginPath();
    c.moveTo(-9.6, -e.arch * 1.2);
    c.quadraticCurveTo(0, e.arch * 6.4, 9.6, -e.arch * 1.2);
    c.strokeStyle = STROKE;
    c.lineWidth = 2.7;
    c.stroke();
    c.restore();
    return;
  }
  const [rx, ry] = [8.4, 11.4 * a];
  stain(c, 0, 1, 15, 17, '176,98,68', 0.3);
  const g = c.createLinearGradient(0, -ry, 0, ry);
  g.addColorStop(0, '#150c0a');
  g.addColorStop(0.55, '#2a1711');
  g.addColorStop(1, '#6b3d25');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = '#fffaf2';
  c.beginPath();
  c.ellipse(2.7, -ry * 0.42, 2.9, 3.5 * Math.min(1, a), 0.3, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(255,214,170,.5)';
  c.beginPath();
  c.ellipse(-2.6, ry * 0.5, 2.1, 1.7, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  // the eyelid: a stroke that hugs the eye from above and slips out at the outer corner
  c.beginPath();
  c.moveTo(-l * 7.6, -ry * 0.56);
  c.quadraticCurveTo(-l * 1.5, -ry * 1.32, l * 8, -ry * 0.62);
  c.quadraticCurveTo(l * 9.8, -ry * 0.44, l * 11.4, -ry * 0.5);
  c.strokeStyle = STROKE;
  c.lineWidth = 2.3;
  c.stroke();
  c.restore();
}

function brow(c: CanvasRenderingContext2D, l: 1 | -1, e: Expression) {
  c.save();
  c.translate(l * 38, -27.5 + e.browY);
  c.scale(l, 1);
  c.rotate(e.browTilt);
  c.beginPath();
  c.moveTo(-15.5, 2.4);
  c.quadraticCurveTo(-16.6, -2.8, -12, -3.6);
  c.bezierCurveTo(-3, -6.8, 9, -6.2, 18, 2.6);
  c.bezierCurveTo(9, -0.4, -3, 0.2, -12, 3.4);
  c.quadraticCurveTo(-14.6, 4.2, -15.5, 2.4);
  c.fillStyle = '#2b1b16';
  c.fill();
  c.restore();
}

function mouth(c: CanvasRenderingContext2D, e: Expression) {
  c.save();
  c.translate(e.mouthShift, 53);
  c.lineCap = 'round';
  const { mouthWide: L, mouthCurve: C, mouthOpen: A } = e;
  if (A > 0.5) {
    c.beginPath();
    c.ellipse(0, 0, L, A / 2 + 1.4, 0, 0, Math.PI * 2);
    c.fillStyle = '#5d211e';
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#c4655c';
    c.beginPath();
    c.ellipse(0, A * 0.5, L * 0.75, A * 0.34, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  } else {
    stain(c, 0, C + 6, L * 0.8, 3.4, '178,92,68', 0.42);
    c.beginPath();
    c.moveTo(-L, -C * 0.7);
    c.quadraticCurveTo(0, C * 1.5, L, -C * 0.7);
    c.strokeStyle = '#8c3f33';
    c.lineWidth = 2.5;
    c.stroke();
    if (C > 2)
      for (const s of [-1, 1]) {
        c.beginPath();
        c.moveTo(s * (L + 0.4), -C * 0.7 - 1.8);
        c.quadraticCurveTo(s * (L + 2.2), -C * 0.7, s * (L + 0.8), -C * 0.7 + 1.9);
        c.strokeStyle = 'rgba(150,74,56,.6)';
        c.lineWidth = 1.3;
        c.stroke();
      }
  }
  c.restore();
}

export class Face {
  texture: THREE.CanvasTexture;
  private c: CanvasRenderingContext2D;
  private last = '';
  constructor() {
    const k = document.createElement('canvas');
    k.width = k.height = SIZE;
    this.c = k.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(k);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
  }
  /** Paints again only if the expression has really changed. */
  paint(e: Expression) {
    const key = FIELDS.map((k) => Math.round(e[k] * (k.startsWith('mouth') || k === 'browY' ? 6 : 30))).join();
    if (key === this.last) return;
    this.last = key;
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = SKIN;
    c.fillRect(0, 0, SIZE, SIZE);
    c.setTransform(MM, 0, 0, MM, SIZE / 2, TOP * MM);
    // brushed volume: rosy cheek, warm tip of the nose, a shade under it
    for (const s of [-1, 1]) stain(c, s * 50, 25, 22, 15, '221,98,76', 0.36 * e.blush);
    stain(c, 0, 26, 13, 9, '216,104,78', 0.3);
    stain(c, 0, 36.5, 9, 3.6, '160,84,60', 0.32);
    stain(c, 0, 67, 11, 4, '176,96,70', 0.22);
    for (const s of [-1, 1] as const) {
      eye(c, s, e);
      brow(c, s, e);
    }
    mouth(c, e);
    this.texture.needsUpdate = true;
  }
  dispose() {
    this.texture.dispose();
  }
}
