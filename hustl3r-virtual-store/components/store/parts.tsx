import * as THREE from 'three';
import { ROOM } from '@/lib/layout';
import { softBox } from '@/lib/signs';

let soft: THREE.Texture | undefined;
export const softShadow = () => (soft ??= softBox());

/** A print behind glass, in one of the black frames on the right-hand wall. */
export function Poster({ map, z, size }: { map: THREE.Texture; z: number; size: [number, number] }) {
  return (
    <mesh position={[ROOM.halfWidth - .0372, 1.72, z]} rotation-y={-Math.PI / 2}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} color="#ece8e0" />
    </mesh>
  );
}
