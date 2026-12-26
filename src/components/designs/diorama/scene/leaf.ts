/** The monstera leaf of the screens' wallpaper, drawn on a canvas. */
import * as THREE from 'three';

function leafPath(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-s * 0.78, -s * 0.02, -s * 0.74, -s * 0.86, 0, -s);
  ctx.bezierCurveTo(s * 0.74, -s * 0.86, s * 0.78, -s * 0.02, 0, 0);
  ctx.closePath();
}

function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

/** A monstera leaf on its own transparent canvas, base at the bottom centre. */
export function leafCanvas(fill: string, vein: string, size = 512): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const s = size * 0.92;
  ctx.translate(size / 2, size * 0.97);
  leafPath(ctx, s);
  const g = ctx.createLinearGradient(-s * 0.5, 0, s * 0.5, -s);
  g.addColorStop(0, fill);
  g.addColorStop(1, shade(fill, 1.25));
  ctx.fillStyle = g;
  ctx.fill();
  // Fenestrations: slits cut in from the edge toward the midrib, and holes
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const y = -s * (0.16 + i * 0.105);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.95, y - s * 0.09);
      ctx.quadraticCurveTo(side * s * 0.5, y - s * 0.02, side * s * (0.2 + (i % 2) * 0.06), y + s * 0.02);
      ctx.lineWidth = s * (0.03 + (i % 3) * 0.006);
      ctx.stroke();
    }
    if (i > 0 && i < 6) {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * s * 0.13, y + s * 0.045, s * 0.022, s * 0.012, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.globalCompositeOperation = 'source-atop';
  ctx.strokeStyle = vein;
  ctx.lineWidth = s * 0.012;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(s * 0.02, -s * 0.5, 0, -s * 0.97);
  ctx.stroke();
  return c;
}
