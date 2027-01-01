import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import type { Product } from '@/data/products';
import { RAIL, ZONES, wallCentre } from '@/lib/layout';
import { LOOKS } from '@/lib/looks';
import { getModel } from '@/lib/models';
import { damp, live, prefersStill, spring, type Spring } from '@/lib/motion';
import { useStore } from '@/store/useStore';
import { softShadow } from './parts';

/** One product on its wall. When picked it springs forward, turns to face the shopper and grows. */
export function ProductPiece({ product, index, children }: { product: Product; index: number; children?: ReactNode }) {
  const zone = ZONES[product.category], slot = zone.slots[index], onRail = zone.follow === 1, about = LOOKS[product.id]?.face === 'back' ? Math.PI : 0;
  const group = useRef<THREE.Group>(null), cast = useRef<THREE.Mesh>(null), contact = useRef<THREE.Mesh>(null);
  const pop = useRef<Spring>({ v: 0, s: 0 }), push = useRef(0), hover = useRef(0), turn = useRef(0);

  const { model, inner, rest, size, sits } = useMemo(() => {
    const m = getModel(product), s = m.size.clone().multiplyScalar(zone.scale), how = zone.sits[index];
    const y = how === 'shelf' ? slot.y + s.y / 2 : how === 'hook' ? slot.y - s.y / 2 + .006 : slot.y;
    const inner: [number, number, number] = [-m.centre.x, onRail && LOOKS[product.id] ? (RAIL.y - slot.y - .155) / zone.scale : -m.centre.y, -m.centre.z]; // garments are placed by the neck, so they meet the hanger
    return { model: m, inner, size: s, sits: how, rest: new THREE.Vector3(slot.x, y, slot.z) };
  }, [product, zone, slot, index, onRail]);

  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, .1), { view, selected, detail } = useStore.getState();
    const here = view === product.category, picked = here && selected === index;
    const p = pop.current;
    if (prefersStill()) { p.v = picked ? 1 : 0; p.s = 0; } else spring(p, picked ? 1 : 0, dt);
    const k = p.v, soft = Math.min(1, Math.max(0, k));

    // on the rail, neighbours slide aside to make room
    const d = index - selected;
    push.current = damp(push.current, here && !picked && onRail ? Math.sign(d) * .34 * Math.exp(-(Math.abs(d) - 1) * .55) : 0, 8, dt);
    if (!picked && turn.current) turn.current = THREE.MathUtils.euclideanModulo(turn.current + Math.PI, Math.PI * 2) - Math.PI; // unwind the short way
    turn.current = damp(turn.current, picked && detail ? live.turn : 0, picked && detail ? 14 : 6, dt);

    const [cx, cy] = onRail ? [slot.x, zone.centre[1]] : wallCentre(zone, index);
    const g = group.current!;
    g.position.set(
      rest.x + (cx - rest.x) * k + push.current,
      rest.y + (cy + (onRail ? -.06 : .05) - rest.y) * k,
      rest.z + zone.pop * k + hover.current * .05 * (1 - soft),
    );
    // hung clothes keep the same three-quarter view wherever the shopper stands
    const toward = onRail ? Math.max(-.75, Math.min(.75, Math.atan2(camera.position.x - slot.x, camera.position.z - zone.position[2] - slot.z))) : 0;
    g.rotation.set(zone.heroTurn[0] * k, about + (zone.restTurn + toward) * (1 - k) + zone.heroTurn[1] * k + turn.current, zone.heroTurn[2] * k);
    g.scale.setScalar(1 + (zone.heroScale - 1) * k);

    // the shadow on the wall spreads and softens as the piece comes off it
    const s = cast.current!, across = onRail ? Math.abs(Math.cos(g.rotation.y)) * size.x * .82 + Math.abs(Math.sin(g.rotation.y)) * size.z : size.x;
    const hung = sits === 'hook' ? .28 * size.y : 0; // only the bag itself throws a shadow, not the air inside its strap
    s.position.set(g.position.x + .03 + .12 * k, g.position.y - hung - .05 - .2 * soft, .038 + index * .0003);
    s.scale.set(across * 1.3 * (1 + .35 * soft), size.y * (hung ? .5 : 1.18) * (1 + .3 * soft), 1);
    (s.material as THREE.MeshBasicMaterial).opacity = (onRail ? .17 : .3) - .08 * soft;
    if (contact.current) (contact.current.material as THREE.MeshBasicMaterial).opacity = .62 * (1 - Math.min(1, soft * 3));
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
      <mesh ref={cast} renderOrder={1}>
        <planeGeometry />
        <meshBasicMaterial map={softShadow()} transparent depthWrite={false} />
      </mesh>
      {sits === 'shelf' && (
        <mesh ref={contact} renderOrder={1} position={[slot.x, slot.y + .0015, slot.z]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[size.x * 1.16, size.z * 1.3]} />
          <meshBasicMaterial map={softShadow()} transparent depthWrite={false} />
        </mesh>
      )}
      <group
        ref={group}
        onClick={pick}
        onPointerOver={(e) => { e.stopPropagation(); hover.current = 1; document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { hover.current = 0; document.body.style.cursor = ''; }}
      >
        <group scale={zone.scale}><primitive object={model.object} position={inner} /></group>
        {/* a plain box catches the pointer, so hovering never has to test thousands of triangles */}
        <mesh visible={false}><boxGeometry args={[onRail ? size.x * .8 : size.x, size.y, size.z]} /></mesh>
        {children}
      </group>
    </>
  );
}
