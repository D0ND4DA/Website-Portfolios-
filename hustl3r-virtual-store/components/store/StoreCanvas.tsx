'use client';

import { Canvas } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import { loadArt } from '@/lib/art';
import { EYE } from '@/lib/layout';
import { live } from '@/lib/motion';
import { useStore } from '@/store/useStore';
import { BagWall } from './BagWall';
import { CameraRig } from './CameraRig';
import { CapWall } from './CapWall';
import { ClothingWall } from './ClothingWall';
import { ShoeWall } from './ShoeWall';
import { StoreRoom } from './StoreRoom';

export function StoreCanvas() {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let on = true;
    const faces = ["800 40px Archivo", "italic 900 40px Archivo"].map((f) => document.fonts.load(f).catch(() => []));
    const fonts = Promise.race([Promise.all(faces), new Promise((r) => setTimeout(r, 2500))]);
    Promise.all([loadArt((progress) => useStore.setState({ progress })), fonts])
      .then(() => on && setLoaded(true))
      .catch((e) => console.error(e));
    return () => { on = false; };
  }, []);

  return (
    <Canvas
      flat
      dpr={[1, 2]}
      camera={{ fov: 45, near: .05, far: 40, position: EYE }}
      onPointerMissed={() => { if (!live.dragging) useStore.getState().setDetail(false); }}
      onCreated={({ gl }) => gl.setClearColor('#f4f1ec')}
    >
      {loaded && (
        <>
          <CameraRig />
          <hemisphereLight args={['#ffffff', '#d9cfc0', 2.1]} />
          <pointLight position={[0, 3.7, .2]} intensity={1.75} decay={0} color="#fff6e8" />
          <StoreRoom />
          <ClothingWall />
          <ShoeWall />
          <BagWall />
          <CapWall />
        </>
      )}
    </Canvas>
  );
}
