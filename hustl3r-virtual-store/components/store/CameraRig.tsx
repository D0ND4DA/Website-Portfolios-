import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { PRODUCTS } from '@/data/products';
import { EYE, EYE_TALL_Z, YAW_LIMIT, ZONES, wallCentre } from '@/lib/layout';
import { damp, easeInOutCubic, live, prefersStill } from '@/lib/motion';
import { useStore, type View } from '@/store/useStore';

const MOVE = .9; // seconds between the room and a wall

/** The shopper's head: turns on the spot in the room, and steps up to a wall when a category is picked. */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const rig = useRef({ view: 'store' as View, t: MOVE, pos: new THREE.Vector3(...EYE), yaw: 0, from: new THREE.Vector3(...EYE), fromYaw: 0, shiftX: 0, shiftY: 0, clock: 0, frames: 0, gap: 2 });
  const goal = useRef(new THREE.Vector3()).current;

  useEffect(() => { live.scroll = useStore.getState().selected; camera.rotation.order = 'YXZ'; }, [camera]);

  useFrame(({ size }, rawDt) => {
    const r = rig.current, dt = Math.min(rawDt, .1), { view, selected, detail } = useStore.getState();
    const aspect = size.width / size.height, tall = aspect < .9;
    const fov = tall ? 58 : 45;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const half = Math.tan((fov * Math.PI) / 360);

    if (view !== r.view) {
      if (view === 'store') live.yaw = Math.min(YAW_LIMIT[1], Math.max(YAW_LIMIT[0], r.yaw)); // step back still facing that wall
      r.view = view; r.t = prefersStill() ? MOVE : 0; r.from.copy(r.pos); r.fromYaw = r.yaw;
      live.scroll = selected; live.yawSpeed = 0; live.turn = 0; live.touched = true;
    }

    let yaw: number;
    if (view === 'store') {
      if (!live.dragging) {
        live.yaw += live.yawSpeed * dt; live.yawSpeed *= Math.exp(-2.6 * dt);
        const inside = Math.min(YAW_LIMIT[1], Math.max(YAW_LIMIT[0], live.yaw));
        if (inside !== live.yaw) { live.yaw = damp(live.yaw, inside, 9, dt); live.yawSpeed *= .8; }
      }
      if (!live.touched && !prefersStill()) { r.clock += dt; live.yaw = Math.sin(r.clock * .22) * .13; }
      goal.set(EYE[0], EYE[1], tall ? EYE_TALL_Z : EYE[2]); yaw = live.yaw;
      r.shiftX = r.shiftY = 0;
    } else {
      const zone = ZONES[view], items = PRODUCTS[view];
      if (!live.dragging) live.scroll = damp(live.scroll, selected, 7, dt);
      const hero = items[Math.min(selected, items.length - 1)].size * zone.heroScale;
      const gap = Math.max(zone.gap, (hero * (detail && tall ? 1.3 : 1.1)) / (2 * half * aspect));
      r.gap = r.t < .05 ? gap : damp(r.gap, gap, 6, dt);
      // With the card open the piece sits left of it, or above it on a phone. Phones also look lower along the rail, clear of the wall logo.
      r.shiftX = damp(r.shiftX, detail && !tall ? gap * half * aspect * .4 : 0, 6, dt);
      r.shiftY = damp(r.shiftY, tall && detail ? -gap * half * .36 : tall && zone.follow === 1 ? -.46 : 0, 6, dt);
      const [cx, cy] = wallCentre(zone, Math.min(items.length - 1, Math.max(0, live.scroll)));
      goal.set(cx + r.shiftX, cy + r.shiftY, zone.slots[0].z + zone.pop + r.gap);
      goal.applyAxisAngle(THREE.Object3D.DEFAULT_UP, zone.yaw).add(new THREE.Vector3(...zone.position));
      yaw = zone.yaw;
    }

    r.t = Math.min(MOVE, r.t + dt);
    const k = easeInOutCubic(r.t / MOVE);
    r.pos.lerpVectors(r.from, goal, k); r.yaw = r.fromYaw + (yaw - r.fromYaw) * k;
    camera.position.copy(r.pos); camera.rotation.set(view === 'store' ? -.035 * k : 0, r.yaw, 0);

    if (++r.frames === 3) useStore.setState({ ready: true });
  });
  return null;
}
