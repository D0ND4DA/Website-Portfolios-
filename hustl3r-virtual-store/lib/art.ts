import * as THREE from 'three';
import { ALL, type Product } from '@/data/products';
import { assetUrl } from './assetUrl';

export interface Art { map: THREE.Texture; shadow: THREE.Texture; body: THREE.BufferGeometry }
const cache = new Map<string, Art>();
export const getArt = (p: Product) => cache.get(p.id)!;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => fail(new Error(`Could not load ${src.slice(0, 80)}`));
    img.src = src;
  });
}

const N = 60; // mesh cells per side

/** Puffs a flat cut-out into a soft relief, so any transparent PNG gains real volume, shading and a side profile. */
function inflate(img: CanvasImageSource, depth: number) {
  const size = N + 1, c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, size, size);
  const px = g.getImageData(0, 0, size, size).data;
  const dist = new Float32Array(size * size);
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= size || y >= size ? 0 : dist[y * size + x]);
  for (let i = 0; i < dist.length; i++) dist[i] = px[i * 4 + 3] > 110 ? 99 : 0;
  // distance to the nearest edge, in two sweeps
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) dist[y * size + x] = Math.min(at(x, y), at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.4, at(x + 1, y - 1) + 1.4);
  for (let y = size - 1; y >= 0; y--) for (let x = size - 1; x >= 0; x--) dist[y * size + x] = Math.min(at(x, y), at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.4, at(x - 1, y + 1) + 1.4);
  let h = Float32Array.from(dist, (d) => { const t = Math.min(1, d / 13); return Math.sqrt(1 - (1 - t) ** 2); });
  for (let pass = 0; pass < 4; pass++) {
    const s = h; h = new Float32Array(s.length);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let sum = 0, n = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (x + i >= 0 && y + j >= 0 && x + i < size && y + j < size) { sum += s[(y + j) * size + x + i]; n++; }
      h[y * size + x] = sum / n;
    }
  }
  const geo = new THREE.PlaneGeometry(1, 1, N, N), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, h[i] * depth);
  // skip cells that are completely transparent
  const src = geo.index!.array, keep: number[] = [];
  for (let i = 0; i < src.length; i += 3) if (h[src[i]] + h[src[i + 1]] + h[src[i + 2]] > .01) keep.push(src[i], src[i + 1], src[i + 2]);
  geo.setIndex(keep); geo.computeVertexNormals();
  return geo;
}

function blurredShadow(img: CanvasImageSource) {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d')!;
  // Stacked faint copies work everywhere; canvas blur is missing in older Safari.
  g.globalAlpha = .035;
  for (let r = 1; r <= 14; r += 1) for (let a = 0; a < 8; a++) g.drawImage(img, 20 + Math.cos(a * .785) * r, 20 + Math.sin(a * .785) * r, 120, 120);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2a2118'; g.fillRect(0, 0, 160, 160);
  return new THREE.CanvasTexture(c);
}

const DEPTH = { clothing: .2, caps: .3, bags: .22, shoes: .17 };

export async function loadArt(onProgress: (done: number) => void) {
  let done = 0;
  await Promise.all(ALL.map(async (p) => {
    const img = await loadImage(assetUrl(p.image));
    const map = new THREE.Texture(img);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.needsUpdate = true;
    cache.set(p.id, { map, shadow: blurredShadow(img), body: inflate(img, DEPTH[p.category]) });
    onProgress(++done / ALL.length);
  }));
}
