import * as THREE from 'three';
import { LOGO, WORDMARK } from './logo';

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const FACE = "'Archivo', 'Helvetica Neue', Arial, sans-serif";

/** The one-colour crest and wordmark for the clothing wall, 4:1. */
export const wallLogo = () => paint(2048, 512, (g) => {
  g.fillStyle = '#111';
  g.save(); g.translate(20, 20); g.scale(.72, .72); g.translate(-30, -122); g.fill(new Path2D(LOGO.crest), 'evenodd'); g.restore();
  g.save(); g.translate(640, 92); g.scale(3.2, 3.2); g.translate(-222, -765); g.fill(new Path2D(WORDMARK), 'evenodd'); g.restore();
});

export const hangingSign = (text: string) => paint(768, 192, (g) => {
  g.fillStyle = '#151515'; g.fillRect(0, 0, 768, 192);
  g.fillStyle = '#fff'; g.font = `800 104px ${FACE}`; g.fontStretch = 'expanded'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 384, 102);
});

export const poster = (lines: string[], art: CanvasImageSource | undefined, ground: string, ink: string) => paint(720, 1000, (g) => {
  g.fillStyle = ground; g.fillRect(0, 0, 720, 1000);
  g.fillStyle = ink; g.font = `italic 900 138px ${FACE}`; g.fontStretch = 'condensed'; g.textBaseline = 'alphabetic';
  const fit = Math.min(1, 616 / Math.max(...lines.map((t) => g.measureText(t).width)));
  g.save(); g.translate(52, art ? 170 : 330); g.scale(fit, fit);
  lines.forEach((t, i) => g.fillText(t, 0, i * 128));
  g.restore();
  if (art) { g.save(); g.translate(360, 650); g.rotate(-.28); g.drawImage(art, -330, -350, 660, 660); g.restore(); }
  g.save(); g.translate(52, 900); g.scale(.62, .62); g.translate(-222, -765); g.fill(new Path2D(WORDMARK), 'evenodd'); g.restore();
});

/** Warm wall with a faint dot grid. */
export const dottedWall = () => {
  const t = paint(128, 128, (g) => { g.fillStyle = '#f6f3ed'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e9e4da'; for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96]]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

export const pegboard = () => {
  const t = paint(64, 64, (g) => { g.fillStyle = '#d4b58e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#a98a64'; g.beginPath(); g.arc(32, 32, 6, 0, 7); g.fill(); g.fillStyle = '#e3c8a4'; g.beginPath(); g.arc(32, 35, 4.5, 0, 3.14); g.fill(); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

export const wood = () => {
  const t = paint(512, 128, (g) => {
    g.fillStyle = '#e2cba6'; g.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 46; i++) { const y = (i * 37) % 128; g.strokeStyle = `rgba(150,110,62,${.05 + (i % 5) * .025})`; g.lineWidth = 1 + (i % 3); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(160, y + (i % 7) - 3, 340, y - (i % 5) + 2, 512, y); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

/** A soft-edged dark rectangle used for every contact shadow in the room. */
export const softBox = () => {
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!, d = g.createImageData(n, n);
  const f = (v: number) => { const t = Math.min(1, Math.min(v, n - 1 - v) / 22); return t * t * (3 - 2 * t); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d.data[i] = 42; d.data[i + 1] = 33; d.data[i + 2] = 24; d.data[i + 3] = 255 * f(x) * f(y); }
  g.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
};
