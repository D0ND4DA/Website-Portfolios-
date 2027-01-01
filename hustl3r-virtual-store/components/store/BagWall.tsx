import { PRODUCTS } from '@/data/products';
import { ZONES } from '@/lib/layout';
import { ProductPiece } from './ProductPiece';

export function BagWall() {
  const zone = ZONES.bags;
  return (
    <group position={zone.position} rotation-y={zone.yaw}>
      {PRODUCTS.bags.map((p, i) => <ProductPiece key={p.id} product={p} index={i} />)}
    </group>
  );
}
