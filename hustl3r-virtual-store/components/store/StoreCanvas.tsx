'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useState, type ReactNode } from 'react';
import * as THREE from 'three';

import { EYE } from '@/lib/layout';
import { loadModels } from '@/lib/models';
import { live } from '@/lib/motion';
import { useStore } from '@/store/useStore';
import { BagWall } from './BagWall';
import { CameraRig } from './CameraRig';
import { CapWall } from './CapWall';
import { ClothingWall } from './ClothingWall';
import { ShoeWall } from './ShoeWall';
import { StoreRoom } from './StoreRoom';

/** Waits for the models, then shows the shop. */
function Loaded({ children }: { children: ReactNode }) {
  const gl = useThree((s) => s.gl), [ready, setReady] = useState(false);
  useEffect(() => {
    let on = true;
    const fonts = Promise.race([document.fonts.load('900 40px Archivo').catch(() => []), new Promise((r) => setTimeout(r, 2500))]);
    Promise.all([loadModels(gl, (progress) => useStore.setState({ progress })), fonts])
      .then(() => on && setReady(true))
      .catch((e) => { console.error(e); useStore.setState({ failed: true }); });
    return () => { on = false; };
  }, [gl]);
  return ready ? children : null;
}

export function StoreCanvas() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1, powerPreference: 'high-performance' }}
      camera={{ fov: 45, near: .05, far: 40, position: EYE }}
      onPointerMissed={() => { if (!live.dragging) useStore.getState().setDetail(false); }}
      onCreated={({ gl }) => gl.setClearColor('#f4f1ec')}
    >
      <Loaded>
        <CameraRig />
        {/* Only the products use live light: one warm key from the ceiling track, high and to one side so folds read. */}
        <pointLight position={[-1.5, 3.7, .6]} intensity={1.8} decay={0} color="#fff8ee" />
        <pointLight position={[2.4, 3.2, 3.6]} intensity={.45} decay={0} color="#eef2ff" />
        <StoreRoom />
        <ClothingWall />
        <ShoeWall />
        <BagWall />
        <CapWall />
      </Loaded>
    </Canvas>
  );
}
