import * as THREE from 'three';
/** A soft-edged dark rectangle used for every contact shadow in the room. */
export const softBox = () => {
  const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!, d = g.createImageData(n, n);
  const f = (v: number) => { const t = Math.min(1, Math.min(v, n - 1 - v) / 22); return t * t * (3 - 2 * t); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; d.data[i] = 42; d.data[i + 1] = 33; d.data[i + 2] = 24; d.data[i + 3] = 255 * f(x) * f(y); }
  g.putImageData(d, 0, 0);
  return new THREE.CanvasTexture(c);
};
