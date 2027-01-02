import { useMemo } from 'react';
import * as THREE from 'three';
import { PRODUCTS } from '@/data/products';
import { RAIL, ZONES } from '@/lib/layout';
import { LOOKS } from '@/lib/looks';
import { getRoom } from '@/lib/models';
import { ProductPiece } from './ProductPiece';

/** Shaped wooden hanger. The hook reaches over the rail; the shoulders sit inside the garment. */
function useHanger() {
  return useMemo(() => {
    const { env, maps } = getRoom();
    const arm = new THREE.CatmullRomCurve3([[-.185, -.1], [-.13, -.07], [-.085, -.044], [-.045, -.016], [0, 0], [.045, -.016], [.085, -.044], [.13, -.07], [.185, -.1]].map(([x, y]) => new THREE.Vector3(x, y, Math.abs(x) * .03)));
    const hook = new THREE.CatmullRomCurve3([[0, 0], [0, .09], [.004, .118], [.026, .136], [.030, .166], [.006, .186], [-.022, .176], [-.03, .152]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
    return {
      arm: new THREE.TubeGeometry(arm, 40, .0095, 12), hook: new THREE.TubeGeometry(hook, 48, .0028, 8),
      bar: new THREE.BoxGeometry(.27, .014, .014).translate(0, .052, 0), clip: new THREE.BoxGeometry(.03, .06, .014),
      wood: new THREE.MeshStandardMaterial({ color: '#d9b183', map: maps['oak-map'], roughness: .5, envMap: env }),
      steel: new THREE.MeshStandardMaterial({ color: '#c9cbce', metalness: 1, roughness: .22, envMap: env }),
    };
  }, []);
}

export function ClothingWall() {
  const zone = ZONES.clothing, h = useHanger();
  return (
    <group position={zone.position} rotation-y={zone.yaw}>
      {PRODUCTS.clothing.map((p, i) => (
        <ProductPiece key={p.id} product={p} index={i}>
          <group position={[0, RAIL.y - zone.slots[i].y - .1715, 0]}>{LOOKS[p.id]?.clips
            ? <><mesh geometry={h.bar} material={h.wood} />{[-.105, .105].map((x) => <mesh key={x} geometry={h.clip} material={h.steel} position={[x, .008, .088]} />)}</>
            : <mesh geometry={h.arm} material={h.wood} />}<mesh geometry={h.hook} material={h.steel} /></group>
        </ProductPiece>
      ))}
    </group>
  );
}
