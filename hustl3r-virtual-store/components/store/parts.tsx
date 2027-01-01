import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { damp } from '@/lib/motion';
import { useStore } from '@/store/useStore';
import { pegboard, softBox, wood } from '@/lib/signs';

/** Signage for the room view. Lifts away while a wall is being shopped, so it never sits behind the header. */
export function RoomSign({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current!;
    g.position.y = damp(g.position.y, useStore.getState().view === 'store' ? 0 : 2.4, 6, Math.min(dt, .1));
    g.visible = g.position.y < 2.3;
  });
  return <group ref={ref}>{children}</group>;
}

type V3 = [number, number, number];
let shared: { soft: THREE.Texture; wood: THREE.Texture } | undefined;
const textures = () => (shared ??= { soft: softBox(), wood: wood() });

/** A blurred contact shadow lying on a wall, or on the floor when `floor` is set. */
export function Shadow({ at, size, opacity = .3, floor }: { at: V3; size: [number, number]; opacity?: number; floor?: boolean }) {
  return (
    <mesh position={at} rotation={floor ? [-Math.PI / 2, 0, 0] : undefined}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={textures().soft} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

export function Box({ at, size, color = '#fbfaf7', wooden }: { at: V3; size: V3; color?: string; wooden?: boolean }) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={wooden ? '#ffffff' : color} map={wooden ? textures().wood : null} roughness={.8} />
    </mesh>
  );
}

/** A flat printed surface: signs, posters, the wall logo. */
export function Print({ map, at, size, clear }: { map: THREE.Texture; at: V3; size: [number, number]; clear?: boolean }) {
  return (
    <mesh position={at}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} transparent={clear} depthWrite={!clear} />
    </mesh>
  );
}

export function FramedPoster({ map, at, size }: { map: THREE.Texture; at: V3; size: [number, number] }) {
  const [x, y] = at, [w, h] = size;
  return (
    <>
      <Shadow at={[x + .03, y - .06, .008]} size={[w + .34, h + .34]} opacity={.34} />
      <Box at={[x, y, .025]} size={[w + .07, h + .07, .05]} color="#1a1a1a" />
      <Print map={map} at={[x, y, .052]} size={size} />
    </>
  );
}

export function Panel({ at, size, pegs, color = '#d9bd98' }: { at: V3; size: [number, number]; pegs?: boolean; color?: string }) {
  const [x, y] = at, [w, h] = size;
  const map = useMemo(() => { if (!pegs) return null; const t = pegboard(); t.repeat.set(w / .1, h / .1); return t; }, [pegs, w, h]);
  return (
    <>
      <Shadow at={[x + .02, y - .07, .006]} size={[w + .4, h + .4]} opacity={.3} />
      <Box at={[x, y, .025]} size={[w, h, .05]} color={color} />
      {map && <Print map={map} at={[x, y, .0515]} size={size} />}
    </>
  );
}
