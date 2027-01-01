import { useMemo } from 'react';
import { PRODUCTS } from '@/data/products';
import { ZONES } from '@/lib/layout';
import { poster } from '@/lib/signs';
import { FramedPoster, Panel } from './parts';
import { ProductPiece } from './ProductPiece';
import { shoePosterArt } from './ShoeWall';

export function CapWall() {
  const zone = ZONES.caps;
  const print = useMemo(() => poster(['CLASS IS', 'IN SESSION'], shoePosterArt(), '#ece7dd', '#151515'), []);
  return (
    <group position={zone.position} rotation-y={zone.yaw}>
      <Panel pegs at={[0, 1.6, 0]} size={[2.7, 1.7]} color="#d4b58e" />
      <FramedPoster map={print} at={[1.95, 1.72, 0]} size={[.86, 1.19]} />
      {PRODUCTS.caps.map((p, i) => <ProductPiece key={p.id} product={p} index={i} />)}
    </group>
  );
}
