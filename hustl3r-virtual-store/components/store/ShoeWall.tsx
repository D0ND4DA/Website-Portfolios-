import { PRODUCTS } from '@/data/products';
import { ZONES } from '@/lib/layout';
import { ProductPiece } from './ProductPiece';

export function ShoeWall() {
  const zone = ZONES.shoes;
  return (
    <group position={zone.position} rotation-y={zone.yaw}>
      {PRODUCTS.shoes.map((p, i) => <ProductPiece key={p.id} product={p} index={i} />)}
    </group>
  );
}
