import * as THREE from 'three';
import { LOGO, WORDMARK } from './logo';

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const FACE = "'Archivo', 'Helvetica Neue', Arial, sans-serif";

const sign = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-222, -765); g.fill(new Path2D(WORDMARK), 'evenodd'); g.restore(); };

/** Type-only poster: big stacked lines, set tight to the left edge. */
export const poster = (lines: string[], ground: string, ink: string) => paint(1024, 1417, (g) => {
  g.fillStyle = ground; g.fillRect(0, 0, 1024, 1417);
  g.fillStyle = ink; g.font = `900 260px ${FACE}`; g.textBaseline = 'alphabetic';
  const fit = 880 / Math.max(...lines.map((t) => g.measureText(t).width));
  lines.forEach((t, i) => { g.save(); g.translate(64, 300 + i * 262); g.scale(fit, 1.12); g.fillText(t, 0, 0); g.restore(); });
  sign(g, 68, 1270, .8);
});

/** Oversized crest, cropped by the frame. */
export const productPoster = (line: string) => paint(1024, 1411, (g) => {
  g.fillStyle = '#1f2b45'; g.fillRect(0, 0, 1024, 1411);
  g.save(); g.translate(560, 520); g.scale(1.75, 1.75); g.translate(-412, -441); g.fillStyle = '#efe6d2'; g.fill(new Path2D(LOGO.crest), 'evenodd'); g.restore();
  g.fillStyle = '#efe6d2'; g.font = `900 120px ${FACE}`; const k = 880 / g.measureText(line).width; g.save(); g.translate(64, 1240); g.scale(k, k * 1.1); g.fillText(line, 0, 0); g.restore();
  sign(g, 68, 1310, .55);
});

/** A soft-edged dark rectangle used for every contact shadow in the room. */
export const softBox = () => {
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!, d = g.createImageData(n, n);
  const f = (v: number) => { const t = Math.min(1, Math.min(v, n - 1 - v) / 22); return t * t * (3 - 2 * t); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d.data[i] = 42; d.data[i + 1] = 33; d.data[i + 2] = 24; d.data[i + 3] = 255 * f(x) * f(y); }
  g.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
};
