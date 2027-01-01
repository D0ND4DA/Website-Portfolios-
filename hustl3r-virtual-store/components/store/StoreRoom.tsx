import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { ROOM } from '@/lib/layout';
import { getRoom } from '@/lib/models';
import { poster, productPoster } from '@/lib/signs';
import { Poster } from './parts';

const D = ROOM.back - ROOM.front, MID = (ROOM.back + ROOM.front) / 2, W = ROOM.halfWidth * 2, H = ROOM.height;
type V3 = [number, number, number];
// Every surface carries light that was path-traced in advance, so the room costs the phone almost nothing to draw.
const SHELL: { id: string; at: V3; turn: V3; size: [number, number]; grain: string; tone: string }[] = [
  { id: 'front', at: [0, H / 2, ROOM.front], turn: [0, 0, 0], size: [W, H], grain: 'plaster', tone: '#f3efe8' },
  { id: 'right', at: [ROOM.halfWidth, H / 2, MID], turn: [0, -Math.PI / 2, 0], size: [D, H], grain: 'plaster', tone: '#f3efe8' },
  { id: 'left', at: [-ROOM.halfWidth, H / 2, MID], turn: [0, Math.PI / 2, 0], size: [D, H], grain: 'plaster', tone: '#f3efe8' },
  { id: 'rear', at: [0, H / 2, ROOM.back], turn: [0, Math.PI, 0], size: [W, H], grain: 'plaster', tone: '#f3efe8' },
  { id: 'ceiling', at: [0, H, MID], turn: [Math.PI / 2, 0, 0], size: [W, D], grain: 'plaster', tone: '#f6f3ed' },
];
const FLOOR = '#dedad2';
/** Baked light is stored at this fraction of its real brightness. */
export const LIGHT = 1.35;

const glow = (map: THREE.Texture) => ({ lightMap: map, lightMapIntensity: Math.PI * LIGHT });
function tiled(map: THREE.Texture, x: number, y: number) { const t = map.clone(); t.repeat.set(x, y); t.needsUpdate = true; return t; }
function panel(w: number, h: number) {
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); // images are stored top row first
  g.setAttribute('uv1', uv.clone()); return g;
}

/** Polished concrete. Reflections are blurred more the further the floor is from what it mirrors. */
function MirrorFloor() {
  const size = useThree((s) => s.size);
  const floor = useMemo(() => {
    const { maps } = getRoom();
    const r = new Reflector(panel(W, D), {
      textureWidth: 768, textureHeight: 432, clipBias: .002, multisample: 0,
      shader: {
        name: 'PolishedConcrete',
        uniforms: {
          color: { value: new THREE.Color(FLOOR) }, tDiffuse: { value: null }, textureMatrix: { value: null },
          grain: { value: maps['floor-map'] }, light: { value: maps.floor }, power: { value: LIGHT },
        },
        vertexShader: `uniform mat4 textureMatrix; varying vec4 vRef; varying vec2 vUv; varying vec3 vWorld;
          void main(){ vUv=uv; vRef=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform vec3 color; uniform sampler2D tDiffuse, grain, light; uniform float power; varying vec4 vRef; varying vec2 vUv; varying vec3 vWorld;
          #include <common>
          void main(){
            vec3 g=texture2D(grain, vWorld.xz*.36).rgb, base=color*g*texture2D(light,vUv).rgb*power;
            vec2 p=vRef.xy/vRef.w; vec3 m=vec3(0.); float n=0.;
            for(int i=-2;i<=2;i++) for(int j=-3;j<=3;j++){ float k=exp(-float(i*i)*.35-float(j*j)*.2); m+=min(texture2D(tDiffuse,p+vec2(float(i)*.0035,float(j)*.008),2.5).rgb,vec3(2.))*k; n+=k; }
            vec3 v=normalize(cameraPosition-vWorld); float f=.045+.5*pow(1.-max(v.y,0.),3.2);
            gl_FragColor=vec4(mix(base,m/n,f*(.72+.5*g.r-.3)),1.);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      },
    });
    const t = r.getRenderTarget().texture; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    return r;
  }, []);
  useEffect(() => { const k = 432 / Math.max(1, size.height); floor.getRenderTarget().setSize(Math.round(size.width * k), 432); }, [floor, size]);
  useEffect(() => () => floor.dispose(), [floor]);
  return <primitive object={floor} position={[0, 0, MID]} rotation-x={-Math.PI / 2} />;
}

/** Walls, floor, ceiling, joinery and raised logo. */
export function StoreRoom() {
  const { parts, nodes, maps, env } = getRoom();
  const mirror = useMemo(() => window.matchMedia('(pointer: fine)').matches, []);
  const made = useMemo(() => {
    const oak = tiled(maps['oak-map'], 8 * .9, 8 * .9), lit = (color: string, map?: THREE.Texture) => new THREE.MeshBasicMaterial({ color, map: map ?? null, ...glow(maps.fixtures) });
    const mats: Record<string, THREE.Material> = {
      oak: lit('#f6ecdf', oak), white: lit('#efece5'), black: lit('#2b2b2d'), navy: lit('#2b3751'), cream: lit('#e9dfca'), grey: lit('#9a9c9e'), teal: lit('#5fa6a1'),
      logo: new THREE.MeshStandardMaterial({ color: '#17171a', roughness: .6, envMap: env, envMapIntensity: .3 }),
    };
    return {
      shell: SHELL.map((s) => ({ ...s, geo: panel(...s.size), mat: new THREE.MeshBasicMaterial({ color: s.tone, map: tiled(maps[`${s.grain}-map`], s.size[0] / 2.2, s.size[1] / 2.2), ...glow(maps[s.id]) }) })),
      floor: { geo: panel(W, D), mat: new THREE.MeshBasicMaterial({ color: FLOOR, map: tiled(maps['floor-map'], W / 2.8, D / 2.8), ...glow(maps.floor) }) },
      fittings: Object.keys(parts).map((k) => ({ k, node: nodes[k], mat: mats[k.split('_')[0]] ?? mats.white })),
      early: poster(['YOU’RE', 'EARLY.', 'GOOD.'], '#17181b', '#f6f2ea'), crew: productPoster('IN SESSION'),
    };
  }, [parts, nodes, maps, env]);
  return (
    <>
      {made.shell.map((s) => <mesh key={s.id} position={s.at} rotation={s.turn} geometry={s.geo} material={s.mat} />)}
      {mirror ? <MirrorFloor /> : <mesh position={[0, 0, MID]} rotation-x={-Math.PI / 2} geometry={made.floor.geo} material={made.floor.mat} />}
      {made.fittings.map(({ k, node, mat }) => <mesh key={k} geometry={node.geometry} material={mat} position={node.position} scale={node.scale} />)}
      {[-1.15, 1.15].map((x) => <mesh key={x} position={[x, H - .004, .6]} rotation-x={Math.PI / 2}><planeGeometry args={[.26, 6.4]} /><meshBasicMaterial color={[3, 2.95, 2.85]} /></mesh>)}
      <Poster map={made.early} z={.28} size={[.86, 1.19]} />
      <Poster map={made.crew} z={4.36} size={[.74, 1.02]} />
    </>
  );
}
