import { useMemo } from 'react';
import { PRODUCTS, findProduct } from '@/data/products';
import { getArt } from '@/lib/art';
import { ZONES } from '@/lib/layout';
import { hangingSign, poster } from '@/lib/signs';
import { Box, FramedPoster, Panel, Print, RoomSign, Shadow } from './parts';
import { ProductPiece } from './ProductPiece';

export function ShoeWall() {
  const zone = ZONES.shoes;
  const sign = useMemo(() => hangingSign('SHOES'), []);
  const print = useMemo(() => poster(['YOU’RE', 'EARLY.', 'GOOD.'], undefined, '#151515', '#ffffff'), []);
  return (
    <group position={zone.position} rotation-y={zone.yaw}>
      <Panel at={[0, 1.5, 0]} size={[2.66, 2.24]} />
      {zone.slots.map((s, i) => {
        const top = s.y - .158;
        return (
          <group key={i}>
            <Shadow at={[s.x + .02, top - .09, .056]} size={[.84, .3]} opacity={.36} />
            <Box at={[s.x, top - .015, .15]} size={[.64, .03, .2]} />
          </group>
        );
      })}
      <RoomSign>
      {[-.5, .5].map((x) => <Box key={x} at={[x, 3.5, .3]} size={[.008, .8, .008]} color="#333333" />)}
      <Shadow at={[.05, 2.93, .008]} size={[1.7, .62]} opacity={.2} />
      <Box at={[0, 2.98, .3]} size={[1.34, .335, .035]} color="#151515" />
      <Print map={sign} at={[0, 2.98, .319]} size={[1.34, .335]} />
      </RoomSign>
      <FramedPoster map={print} at={[2.05, 1.72, 0]} size={[.9, 1.25]} />
      {PRODUCTS.shoes.map((p, i) => <ProductPiece key={p.id} product={p} index={i} />)}
    </group>
  );
}

export const shoePosterArt = () => getArt(findProduct('shoe-high-red')!).map.image as CanvasImageSource;
