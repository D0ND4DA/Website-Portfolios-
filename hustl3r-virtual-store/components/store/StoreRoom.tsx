import { useMemo } from 'react';
import { ROOM } from '@/lib/layout';
import { dottedWall } from '@/lib/signs';
import { Box, Shadow } from './parts';

const depth = ROOM.back - ROOM.front, mid = (ROOM.back + ROOM.front) / 2, width = ROOM.halfWidth * 2, H = ROOM.height;
const WALLS: { at: [number, number, number]; yaw: number; w: number; tone: string }[] = [
  { at: [0, H / 2, ROOM.front], yaw: 0, w: width, tone: '#ffffff' },
  { at: [ROOM.halfWidth, H / 2, mid], yaw: -Math.PI / 2, w: depth, tone: '#f9f7f4' },
  { at: [-ROOM.halfWidth, H / 2, mid], yaw: Math.PI / 2, w: depth, tone: '#f9f7f4' },
  { at: [0, H / 2, ROOM.back], yaw: Math.PI, w: width, tone: '#f4f1ec' },
];

/** The empty shop: walls, floor, ceiling, lights and a bench. */
export function StoreRoom() {
  const maps = useMemo(() => WALLS.map(({ w }) => { const t = dottedWall(); t.repeat.set(w / .22, H / .22); return t; }), []);
  return (
    <>
      {WALLS.map(({ at, yaw, w, tone }, i) => (
        <group key={i} position={at} rotation-y={yaw}>
          <mesh><planeGeometry args={[w, H]} /><meshBasicMaterial map={maps[i]} color={tone} /></mesh>
          <Shadow at={[0, -H / 2, .003]} size={[w + 1, 1.6]} opacity={.08} />
          <Shadow at={[0, H / 2, .003]} size={[w + 1, 1.3]} opacity={.06} />
          <Shadow at={[w / 2, 0, .003]} size={[1.5, H + 1]} opacity={.05} />
          <Shadow at={[-w / 2, 0, .003]} size={[1.5, H + 1]} opacity={.05} />
          <Box at={[0, -H / 2 + .05, .01]} size={[w, .1, .02]} color="#f3f0ea" />
          <group position={[0, -H / 2 + .004, .2]}><Shadow floor at={[0, 0, 0]} size={[w + 1, 1.9]} opacity={.13} /></group>
        </group>
      ))}
      <mesh position={[0, 0, mid]} rotation-x={-Math.PI / 2}><planeGeometry args={[width, depth]} /><meshBasicMaterial color="#d9d7d2" /></mesh>
      <mesh position={[0, H, mid]} rotation-x={Math.PI / 2}><planeGeometry args={[width, depth]} /><meshBasicMaterial color="#faf8f5" /></mesh>

      {[-2.6, 2.6].map((x) => (
        <group key={x}>
          <Box at={[x, H - .07, -.8]} size={[.05, .04, 5.4]} color="#2a2a2a" />
          {[-2.9, -1.5, -.1, 1.3].map((z) => (
            <mesh key={z} position={[x, H - .2, z]} rotation-x={-.5}><cylinderGeometry args={[.055, .055, .2, 20]} /><meshStandardMaterial color="#2a2a2a" roughness={.6} /></mesh>
          ))}
        </group>
      ))}

      <group position={[0, 0, -.9]}>
        <Shadow floor at={[.05, .006, .02]} size={[2.5, 1.15]} opacity={.42} />
        <Box wooden at={[0, .42, 0]} size={[1.9, .07, .5]} />
        {[-.78, .78].map((x) => <Box key={x} at={[x, .19, 0]} size={[.05, .38, .42]} color="#222222" />)}
      </group>
    </>
  );
}
