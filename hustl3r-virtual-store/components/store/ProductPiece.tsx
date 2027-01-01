import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import type { Product } from '@/data/products';
import { getArt } from '@/lib/art';
import { ZONES, wallCentre } from '@/lib/layout';
import { damp, live, prefersStill, spring, type Spring } from '@/lib/motion';
import { useStore } from '@/store/useStore';

/** One product on its wall. When picked it springs forward, turns to face the shopper and grows. */
export function ProductPiece({ product, index, children }: { product: Product; index: number; children?: ReactNode }) {
  const zone = ZONES[product.category], slot = zone.slots[index], art = getArt(product);
  const group = useRef<THREE.Group>(null), shade = useRef<THREE.Mesh>(null);
  const pop = useRef<Spring>({ v: 0, s: 0 }), push = useRef(0), hover = useRef(0), turn = useRef(0);

  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, .1), { view, selected, detail } = useStore.getState();
    const here = view === product.category, picked = here && selected === index;
    const p = pop.current;
    if (prefersStill()) { p.v = picked ? 1 : 0; p.s = 0; } else spring(p, picked ? 1 : 0, dt);
    const k = p.v, soft = Math.min(1, Math.max(0, k));

    // on the rail, neighbours slide aside to make room
    const d = index - selected;
    push.current = damp(push.current, here && !picked && zone.follow === 1 ? Math.sign(d) * .34 * Math.exp(-(Math.abs(d) - 1) * .55) : 0, 8, dt);
    if (picked && detail && !live.dragging) live.turn = damp(live.turn, 0, 4, dt);
    turn.current = damp(turn.current, picked && detail ? live.turn : 0, 14, dt);

    const [cx, cy] = zone.follow === 1 ? [slot.x, zone.centre[1]] : wallCentre(zone, index);
    const g = group.current!;
    g.position.set(
      slot.x + (cx - slot.x) * k + push.current,
      slot.y + (cy + (zone.follow === 1 ? -.02 : .05) - slot.y) * k,
      slot.z + zone.pop * k + hover.current * .05 * (1 - soft),
    );
    // hung clothes keep the same three-quarter view wherever the shopper stands
    const toward = zone.follow === 1 ? Math.max(-.75, Math.min(.75, Math.atan2(camera.position.x - slot.x, camera.position.z - zone.position[2] - slot.z))) : 0;
    g.rotation.set(zone.heroTurn[0] * k, (zone.restTurn + toward) * (1 - k) + zone.heroTurn[1] * k + turn.current, zone.heroTurn[2] * k);
    g.scale.setScalar(1 + (zone.heroScale - 1) * k);

    // the shadow on the wall spreads and softens as the piece comes off it
    const s = shade.current!, width = Math.abs(Math.cos(g.rotation.y));
    s.position.set(g.position.x + .03 + .1 * k, g.position.y - .05 - .16 * soft - slot.z * .12, .012 + index * .0004);
    s.scale.set(product.size * 1.32 * Math.max(.3, width) * (1 + .35 * soft), product.size * 1.32 * (1 + .3 * soft), 1);
    (s.material as THREE.MeshBasicMaterial).opacity = zone.follow === 1 ? .2 + .04 * soft : .4 - .16 * soft;
  });

  const pick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (live.dragging || e.delta > 6) return;
    const s = useStore.getState();
    if (s.view !== product.category) s.go(product.category, index);
    else if (s.selected === index) s.setDetail(!s.detail);
    else s.select(index);
  };

  return (
    <>
      <mesh ref={shade} renderOrder={1}>
        <planeGeometry />
        <meshBasicMaterial map={art.shadow} transparent depthWrite={false} />
      </mesh>
      <group
        ref={group}
        onClick={pick}
        onPointerOver={(e) => { e.stopPropagation(); hover.current = 1; document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { hover.current = 0; document.body.style.cursor = ''; }}
      >
        <mesh renderOrder={2} geometry={art.body} scale={[product.size, product.size, 1]}>
          <meshStandardMaterial map={art.map} transparent alphaTest={.06} roughness={.92} side={THREE.DoubleSide} />
        </mesh>
        {children}
      </group>
    </>
  );
}
