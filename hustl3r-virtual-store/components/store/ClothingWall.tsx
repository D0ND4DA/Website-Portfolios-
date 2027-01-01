import { useMemo } from 'react';
import { PRODUCTS } from '@/data/products';
import { RAIL, ZONES } from '@/lib/layout';
import { wallLogo } from '@/lib/signs';
import { Print, RoomSign, Shadow } from './parts';
import { ProductPiece } from './ProductPiece';

const METAL = <meshStandardMaterial color="#b9bab9" metalness={.35} roughness={.35} />;

/** Wooden hanger whose hook reaches the rail. Origin is the centre of the garment. */
function Hanger({ size }: { size: number }) {
  const neck = size * .372;
  return (
    <group position={[0, neck, -.02]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * .1, -.022, 0]} rotation-z={s * 1.25}>
          <capsuleGeometry args={[.014, .19, 4, 10]} />
          <meshStandardMaterial color="#c79a62" roughness={.6} />
        </mesh>
      ))}
      <mesh position={[0, .07, 0]}><cylinderGeometry args={[.005, .005, .14, 8]} />{METAL}</mesh>
      <mesh position={[0, .168, 0]} rotation-z={-.9}><torusGeometry args={[.03, .005, 8, 24, 4.1]} />{METAL}</mesh>
    </group>
  );
}

export function ClothingWall() {
  const zone = ZONES.clothing, logo = useMemo(wallLogo, []);
  return (
    <group position={zone.position} rotation-y={zone.yaw}>
      <RoomSign><Print map={logo} clear at={[0, 2.92, .012]} size={[4.5, 1.125]} /></RoomSign>
      <Shadow at={[.04, RAIL.y - .1, .01]} size={[RAIL.half * 2 + .2, .16]} opacity={.16} />
      <mesh position={[0, RAIL.y, RAIL.z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[.019, .019, RAIL.half * 2, 20]} />{METAL}</mesh>
      {[-1, 0, 1].map((s) => (
        <group key={s} position={[s * (RAIL.half - .1), RAIL.y, 0]}>
          <mesh position={[0, 0, RAIL.z / 2]} rotation-x={Math.PI / 2}><cylinderGeometry args={[.013, .013, RAIL.z, 14]} />{METAL}</mesh>
          <mesh position={[0, 0, .012]} rotation-x={Math.PI / 2}><cylinderGeometry args={[.05, .05, .024, 24]} />{METAL}</mesh>
        </group>
      ))}
      <Shadow floor at={[0, .005, RAIL.z + .1]} size={[RAIL.half * 2 + .6, 1]} opacity={.2} />
      {PRODUCTS.clothing.map((p, i) => <ProductPiece key={p.id} product={p} index={i}><Hanger size={p.size} /></ProductPiece>)}
    </group>
  );
}
