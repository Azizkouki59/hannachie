# R3F blueprints

## A. One-clock: R3F driven by gsap.ticker (sync with Lenis/ScrollTrigger)
```tsx
'use client';
import { Canvas, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect } from 'react';

function GsapClock() {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    const tick = (time: number) => advance(time * 1000);   // advance expects ms timestamp
    gsap.ticker.add(tick);              // add AFTER lenis.raf so the scene reads this frame's scroll
    return () => gsap.ticker.remove(tick);
  }, [advance]);
  return null;
}
export const Scene = () => (
  <Canvas frameloop="never" dpr={[1, 2]}><GsapClock />{/* … */}</Canvas>
);
```
Scroll → camera: read `lenis.animatedScroll` (or a ScrollTrigger progress stored in a ref) inside `useFrame`, then damp: `camera.position.y = THREE.MathUtils.damp(camera.position.y, target, 6, delta)`. With `maath`: `easing.damp3(camera.position, [x, y, z], 0.25, delta)`.

## B. 10 000-instance field with pointer repulsion
```tsx
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';

const COUNT = 10_000;
const dummy = new THREE.Object3D();
const _pointer = new THREE.Vector3();

export function Field() {
  const ref = useRef<THREE.InstancedMesh>(null!);
  const { viewport } = useThree();
  const data = useMemo(() => {
    const base = new Float32Array(COUNT * 3), phase = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      base[i * 3] = (Math.random() - 0.5) * 20;
      base[i * 3 + 1] = (Math.random() - 0.5) * 12;
      base[i * 3 + 2] = (Math.random() - 0.5) * 6;
      phase[i] = Math.random() * Math.PI * 2;
    }
    return { base, phase };
  }, []);

  useLayoutEffect(() => {
    ref.current.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const c = new THREE.Color();
    for (let i = 0; i < COUNT; i++) ref.current.setColorAt(i, c.setHSL(0.6 + Math.random() * 0.1, 0.6, 0.55));
    ref.current.instanceColor!.needsUpdate = true;
  }, []);

  useFrame(({ pointer, clock }) => {
    const t = clock.elapsedTime;
    _pointer.set((pointer.x * viewport.width) / 2, (pointer.y * viewport.height) / 2, 0);
    const { base, phase } = data;
    for (let i = 0; i < COUNT; i++) {
      const ix = i * 3;
      let x = base[ix], y = base[ix + 1] + Math.sin(t + phase[i]) * 0.15, z = base[ix + 2];
      const dx = x - _pointer.x, dy = y - _pointer.y, d2 = dx * dx + dy * dy;
      if (d2 < 4) { const f = (1 - d2 / 4) * 0.8; const inv = 1 / Math.sqrt(d2 + 1e-4); x += dx * inv * f; y += dy * inv * f; }
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(0.04 + 0.02 * Math.sin(t * 2 + phase[i]));
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={0.4} metalness={0.1} />
    </instancedMesh>
  );
}
```
CPU cost ≈ 0.6–1.2 ms per frame on an M1. For 50 k+ move it into the vertex shader, using `onBeforeCompile` or a `shaderMaterial` with `instanceMatrix` + a per-instance `aPhase` attribute (`InstancedBufferAttribute`).

## C. Glass hero (MeshTransmissionMaterial) with mobile tier
```tsx
import { MeshTransmissionMaterial, Environment, Text } from '@react-three/drei';
const isMobile = typeof window !== 'undefined' && matchMedia('(max-width: 768px)').matches;

export function GlassHero() {
  return (
    <>
      <Text position={[0, 0, -1.5]} fontSize={1.2} color="#111">STUDIO</Text>{/* something to refract */}
      <mesh>
        <torusKnotGeometry args={[1, 0.35, 256, 48]} />
        <MeshTransmissionMaterial
          samples={isMobile ? 4 : 10} resolution={isMobile ? 384 : 1024}
          transmission={1} thickness={0.8} roughness={0.05} ior={1.45}
          chromaticAberration={isMobile ? 0 : 0.06} anisotropicBlur={isMobile ? 0 : 0.1}
          distortion={0.2} distortionScale={0.3} temporalDistortion={0.08} backside={false} />
      </mesh>
      <Environment preset="city" background={false} />
    </>
  );
}
```

## D. Recursive dispose
```ts
import * as THREE from 'three';
export function disposeDeep(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const mat of mats) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
      // ShaderMaterial uniforms
      const u = (mat as THREE.ShaderMaterial).uniforms;
      if (u) for (const k in u) { const val = u[k].value; if (val instanceof THREE.Texture) val.dispose(); }
      mat.dispose();
    }
    if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
  });
}
// Full teardown: disposeDeep(scene); renderTargets.forEach(rt => rt.dispose()); gl.dispose(); gl.forceContextLoss();
```

## E. Frame budget table (target mid-range laptop @ 60 Hz)
| Item | Budget |
|---|---|
| Draw calls | ≤ 100 (mobile ≤ 50); check `gl.info.render.calls` |
| Triangles | ≤ 500 k desktop / 150 k mobile |
| Textures VRAM | ≤ 256 MB desktop / 128 MB mobile |
| Postprocessing passes | ≤ 6 desktop / 3 mobile |
| Shadow maps | 1 light, 1024², `shadows="soft"` only if it is the hero element; otherwise bake (`<ContactShadows frames={1}>` or `AccumulativeShadows`) |
| JS per frame (useFrame total) | ≤ 3 ms |
