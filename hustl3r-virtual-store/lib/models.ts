import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ALL, type Product } from '@/data/products';
import { assetBytes, assetUrl } from './assetUrl';
import { drawEmblem } from './emblem';
import { LOOKS, type Fabric, type Look } from './looks';
import { loadRelief } from './relief';
import { isCut, tailor, type ClothMaps } from './tailor';

export interface Model { object: THREE.Object3D; size: THREE.Vector3; centre: THREE.Vector3 }
const built = new Map<string, Model>();
export const getModel = (p: Product) => built.get(p.id)!;

export interface Room { parts: Record<string, THREE.BufferGeometry>; nodes: Record<string, THREE.Mesh>; maps: Record<string, THREE.Texture>; env: THREE.Texture }
let room: Room;
export const getRoom = () => room;

const SHELL = ['front', 'right', 'left', 'rear', 'floor', 'ceiling', 'fixtures'];
/** Width of cloth, in metres, covered by one fabric tile, and how strongly the weave shows. */
const CLOTH: Record<Fabric, [tile: number, depth: number]> = { jersey: [.16, .5], sweat: [.32, .75], fleece: [.26, 1], cord: [.2, 1.1], canvas: [.15, .6] };
// Model files store their fabric coordinates at half scale, which is why every repeat is doubled.
const UV = 2;

const image = (path: string) => new Promise<HTMLImageElement>((done, fail) => {
  const img = new Image(); img.onload = () => done(img); img.onerror = () => fail(new Error(`Could not load ${path}`)); img.src = assetUrl(path);
});
async function texture(path: string, colour: boolean, repeat?: number) {
  const t = new THREE.Texture(await image(path));
  t.flipY = false; t.anisotropy = 8; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(repeat); }
  return t;
}
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = 8; return t;
}

/** Knitted ribbing for cuffs, hems and collars, as a normal map. */
function ribbing() {
  const t = paint(32, 4, (g) => {
    for (let x = 0; x < 32; x++) { const n = -Math.cos((x / 8) * Math.PI * 2 + 1.57) * .62; g.fillStyle = `rgb(${128 + n * 127},128,${Math.sqrt(1 - n * n) * 127 + 128})`; g.fillRect(x, 0, 1, 4); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(UV / .019, UV / .019); return t;
}

/** What shiny and matte surfaces reflect: a bright shop with two long ceiling lights. */
function surroundings(gl: THREE.WebGLRenderer) {
  const scene = new THREE.Scene(), glow = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  const put = (w: number, h: number, d: number, at: [number, number, number], m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(...at); scene.add(b); };
  put(11, 6, 11, [0, .6, 0], glow('#cfccc6', .62)); put(11, .1, 11, [0, -2.3, 0], glow('#8f8d89', .42));
  for (const x of [-1.6, 1.6]) put(.7, .05, 7, [x, 3.4, 0], glow('#fffbf5', 11));
  for (const a of [0, 1, 2, 3]) put(a % 2 ? .1 : 5, 1.6, a % 2 ? 5 : .1, [[0, 5, 0, -5][a], 1.5, [5, 0, -5, 0][a]], glow('#fffaf2', 1.25));
  const pm = new THREE.PMREMGenerator(gl), env = pm.fromScene(scene, .03).texture; pm.dispose(); return env;
}

const TRIM = new Set(['tape', 'strap', 'piping', 'band', 'cord', 'neckseam']);

function dress(look: Look, part: string, cloth: Record<string, THREE.Texture>, prints: Record<string, THREE.Texture>, env: THREE.Texture, cut?: ClothMaps): THREE.Material {
  const base = { envMap: env, vertexColors: true, side: THREE.DoubleSide };
  const color = new THREE.Color(look.colors[part] ?? look.colors.main);
  if (part.startsWith('print')) {
    const own = look.prints?.[part.slice(6)], map = own ? prints[own] : paint(512, 540, (g) => drawEmblem(g, 512, 540, look.print!.art, look.print!.inks));
    if (!own) { map.colorSpace = THREE.SRGBColorSpace; map.repeat.setScalar(UV); }
    return new THREE.MeshStandardMaterial({ ...base, map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: .62, envMapIntensity: .8 });
  }
  if (part === 'label') {
    const map = paint(512, 256, (g) => {
      g.fillStyle = '#121214'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#eeece6'; g.textAlign = 'center';
      g.font = '900 92px Archivo, sans-serif'; g.fillText('HUSTL3R', 256, 138); g.font = '600 40px Archivo, sans-serif'; g.fillText('University', 256, 196);
    });
    map.colorSpace = THREE.SRGBColorSpace; map.repeat.setScalar(UV); return new THREE.MeshStandardMaterial({ ...base, map, roughness: .7 });
  }
  if (part === 'metal' || part === 'teeth' || part === 'snap') return new THREE.MeshStandardMaterial({ ...base, color, metalness: part === 'snap' ? 0 : .85, roughness: .32 });
  if (part === 'hole') return new THREE.MeshStandardMaterial({ ...base, color, roughness: 1, envMapIntensity: .2 });
  const shine = look.shine ?? 0, weave = TRIM.has(part) ? 'canvas' : look.fabric, rib = part === 'rib' || part === 'collar';
  const dye = color.clone().multiplyScalar(1.3), dark = 1 - THREE.MathUtils.smoothstep(color.g, .012, .05); // the fabric tiles average a light grey, so lift the dye to match
  dye.multiplyScalar(Math.min(1, .98 / Math.max(dye.r, dye.g, dye.b)));
  const m = new THREE.MeshPhysicalMaterial({
    ...base, color: dye,
    map: cloth[weave], normalMap: rib ? cloth.rib : cloth[`${weave}-nor`], roughness: .95 - shine * .5, envMapIntensity: .85,
    // dark cotton shows its folds through the fuzz on the surface, so it gets more of it
    sheen: shine > .2 ? 0 : .35 + dark * .4, sheenRoughness: .55, sheenColor: color.clone().lerp(new THREE.Color('#f4f6ff'), .35),
  });
  m.normalScale.setScalar(rib ? .8 : CLOTH[weave][1]);
  if (cut && (part === 'main' || part === 'rib')) {
    const art: Record<string, THREE.Texture> = {};
    if (part === 'main') for (const [area, file] of Object.entries(look.prints ?? {})) art[area] = prints[file];
    if (part === 'main' && look.print) { const t = paint(1024, 1080, (g) => drawEmblem(g, 1024, 1080, look.print!.art, look.print!.inks)); t.colorSpace = THREE.SRGBColorSpace; art[look.print.art] = t; }
    tailor(m, look.model, cut, art);
  }
  return m;
}

export async function loadModels(gl: THREE.WebGLRenderer, onProgress: (done: number) => void) {
  const loader = new GLTFLoader(), cloth: Record<string, THREE.Texture> = { rib: ribbing() }, maps: Record<string, THREE.Texture> = {};
  const prints: Record<string, THREE.Texture> = {}, shapes: Record<string, THREE.Object3D> = {}, reliefs: Record<string, THREE.Object3D> = {}, cuts: Record<string, ClothMaps> = {};
  const shape = async (key: string, path: string) => { shapes[key] = (await loader.parseAsync(await assetBytes(path), '')).scene; };
  const jobs: (() => Promise<unknown>)[] = [() => shape('room', '/room/room.glb.gz')];
  for (const k of SHELL) jobs.push(async () => { maps[k] = await texture(`/room/${k}.jpg`, true); if (k === 'fixtures') { maps[k].repeat.setScalar(UV); maps[k].channel = 1; } });
  for (const k of ['creamsicle', 'watermelon']) jobs.push(async () => { maps[`poster-${k}`] = await texture(`/posters/${k}.jpg`, true); maps[`poster-${k}`].flipY = true; });
  for (const k of ['oak', 'plaster', 'floor']) jobs.push(async () => { maps[`${k}-map`] = await texture(`/textures/${k}.jpg`, true, 1); });
  for (const f of Object.keys(CLOTH) as Fabric[]) {
    const k = UV / CLOTH[f][0];
    jobs.push(async () => { cloth[f] = await texture(`/textures/${f}.jpg`, true, k); }, async () => { cloth[`${f}-nor`] = await texture(`/textures/${f}-nor.jpg`, false, k); });
  }
  const used = new Set(ALL.map((p) => LOOKS[p.id]?.model).filter(Boolean) as string[]);
  for (const m of used) {
    jobs.push(() => shape(m, `/models/${m}.glb.gz`));
    if (isCut(m)) jobs.push(async () => {
      const [nor, ao] = await Promise.all([texture(`/cloth/${m}-nor.webp`, false), texture(`/cloth/${m}-ao.webp`, false)]);
      ao.channel = 1; ao.repeat.setScalar(UV); cuts[m] = { nor, ao };
    });
  }
  for (const p of ALL) {
    const look = LOOKS[p.id];
    for (const art of Object.values(look?.prints ?? {})) if (!(art in prints)) { prints[art] = null!; jobs.push(async () => { prints[art] = await texture(`/prints/${art}.webp`, true); prints[art].repeat.setScalar(UV); }); }
    if (!look) jobs.push(async () => { reliefs[p.id] = await loadRelief(p); });
  }
  let done = 0;
  await Promise.all(jobs.map((j) => j().then(() => onProgress(++done / jobs.length))));

  const env = surroundings(gl);
  room = { parts: {}, nodes: {}, maps, env };
  shapes.room.traverse((o) => { if (o instanceof THREE.Mesh) { o.updateMatrixWorld(); room.parts[o.name] = o.geometry; room.nodes[o.name] = o; } });

  for (const p of ALL) {
    const look = LOOKS[p.id], object = look ? shapes[look.model].clone() : reliefs[p.id];
    if (look) object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.raycast = () => {};
      if (o.name.startsWith('print') && look.prints && !look.prints[o.name.slice(6)]) { o.visible = false; return; }
      o.material = dress(look, o.name, cloth, prints, env, cuts[look.model]);
      if (o.name.startsWith('print')) o.renderOrder = 1;
    });
    const box = new THREE.Box3().setFromObject(object);
    built.set(p.id, { object, size: box.getSize(new THREE.Vector3()), centre: box.getCenter(new THREE.Vector3()) });
  }
}
