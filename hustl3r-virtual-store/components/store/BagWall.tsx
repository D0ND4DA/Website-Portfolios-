import { PRODUCTS } from '@/data/products';
import { ZONES } from '@/lib/layout';
import { Box, Shadow } from './parts';
import { ProductPiece } from './ProductPiece';

const SHELVES = [.4, 1.18]; // top surface of each shelf

export function BagWall() {
  const zone = ZONES.bags;
  return (
    <group position={zone.position} rotation-y={zone.yaw}>
      <Shadow at={[.05, .95, .006]} size={[3.5, 2.3]} opacity={.32} />
      <Shadow floor at={[0, .006, .3]} size={[3.6, 1.1]} opacity={.45} />
      <Box wooden at={[0, .97, .02]} size={[3.06, 1.74, .03]} />
      {[-1.53, -.5, .5, 1.53].map((x) => <Box key={x} wooden at={[x, .93, .24]} size={[.045, 1.86, .46]} />)}
      {[.1, ...SHELVES, 1.86].map((y) => (
        <group key={y}>
          <Box wooden at={[0, y - .02, .24]} size={[3.1, .04, .46]} />
          {y > .1 && <Shadow at={[0, y - .13, .037]} size={[3.3, .34]} opacity={.3} />}
        </group>
      ))}
      {zone.slots.slice(0, 3).map((s) => (
        <mesh key={s.x} position={[s.x, s.y + .262, .05]} rotation-x={Math.PI / 2}><cylinderGeometry args={[.014, .014, .1, 14]} /><meshStandardMaterial color="#222222" /></mesh>
      ))}
      {PRODUCTS.bags.map((p, i) => <ProductPiece key={p.id} product={p} index={i} />)}
    </group>
  );
}
