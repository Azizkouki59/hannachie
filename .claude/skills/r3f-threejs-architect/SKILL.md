---
name: r3f-threejs-architect
description: React Three Fiber / Three.js scene architecture for production sites. Use when building or optimizing R3F scenes, drei helpers, postprocessing stacks, InstancedMesh or GPU particle systems (10k+), MeshTransmissionMaterial glass, GLTF loading/compression, SSR-safe Canvas in Next.js, frame-loop control, or fixing re-render storms, GPU memory leaks and dispose bugs.
---

# R3F / Three.js Architect

Stack: `three`, `@react-three/fiber` (v9 for React 19), `@react-three/drei`, `@react-three/postprocessing`. Check the current versions with Context7 before writing APIs; drei props change between majors.

## 1. React ↔ render loop law

- **Never `setState` in `useFrame`.** That is 60–120 React renders per second. Mutate refs: `ref.current.rotation.y += delta * 0.5`.
- **Use `delta`, never fixed increments.** Frame rate varies (60/120/144 Hz).
- **Don't create objects in `useFrame`** (`new Vector3()` causes GC churn). Hoist scratch objects to module scope: `const _v = new THREE.Vector3()`.
- **Read external state transiently:** `useStore.getState()` (zustand) or refs inside `useFrame`, not reactive selectors that re-render the tree.
- Use `useFrame((state, delta) => {...}, priority)`. A non-zero priority means *you* own rendering: call `state.gl.render(scene, camera)` yourself. Postprocessing's `EffectComposer` already handles this.
- **Static scenes:** `<Canvas frameloop="demand">` + `invalidate()` on change. **Synced with GSAP/Lenis:** `frameloop="never"` and call `advance(timeMs)` from `gsap.ticker`. This is the one-clock rule, in `references/scene-blueprints.md`.

## 2. Canvas setup (SSR-safe, budgeted)

```tsx
// components/Scene.tsx ('use client')
<Canvas
  dpr={[1, 2]}                                  // clamp: never render at DPR 3
  gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: true }}
  camera={{ position: [0, 0, 6], fov: 35, near: 0.1, far: 100 }}
  flat={false} linear={false}                   // keep sRGB output + ACES tone mapping by default
  eventSource={wrapperRef}                      // events from the DOM wrapper → canvas can be pointer-events:none
  eventPrefix="client"
>
  <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(2)} flipflops={3} onFallback={() => setDpr(1)} />
  <AdaptiveDpr pixelated={false} />
  <Suspense fallback={null}><Experience /></Suspense>
  <Preload all />
</Canvas>
```
- `antialias: false` when using postprocessing; use SMAA or FXAA in the composer, or `multisampling={4}` on `EffectComposer` (WebGL2).
- **Next.js App Router:** `const Scene = dynamic(() => import('./Scene'), { ssr: false, loading: () => <Poster /> })`, called from a client component. The `<Poster />` is a static image of the scene, so LCP and CLS never depend on WebGL. Reserve the box with `aspect-ratio`.
- **Vite SPA:** `lazy(() => import('./Scene'))` + Suspense, mounted after `requestIdleCallback` or when an IntersectionObserver fires.

## 3. Instancing & particles

**InstancedMesh (10 k meshes, 1 draw call):** the full component is in `references/scene-blueprints.md`. Key rules:
- Set matrices once with a scratch `Object3D` (`dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix)`), then `mesh.instanceMatrix.needsUpdate = true`.
- If animating every frame on the CPU, set `mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)` and keep the per-instance JS work under 1 ms. 10 k × trig ≈ 0.5 ms. Beyond 50 k, move the motion into the vertex shader (`gl_InstanceID` or an `aInstanceOffset` attribute + `uTime`).
- Call `mesh.computeBoundingSphere()` after placing instances, or set `frustumCulled = false`. Otherwise the whole set disappears when the base geometry's sphere leaves the view.
- Per-instance color: `setColorAt` + `instanceColor.needsUpdate = true`.
- **GPU particles (100 k–1 M):** `THREE.Points` with a custom `ShaderMaterial`. Position from attribute + `curlNoise(pos * f + uTime)` in the vertex shader (`glsl-shaders-dom-webgl/references/glsl-snippets.glsl`). Size attenuation: `gl_PointSize = uSize * uPixelRatio * (1.0 / -mvPosition.z)`. For simulation that needs state, use a GPGPU ping-pong (`GPUComputationRenderer`) with position and velocity textures.

## 4. MeshTransmissionMaterial (drei) tuning

The most expensive material in the ecosystem: it renders the scene again into a buffer per material.

| Prop | Hero (desktop) | Mobile | Notes |
|---|---|---|---|
| `samples` | 10 | 4 | Refraction samples; the biggest cost knob |
| `resolution` | 1024 | 256–512 | Transmission buffer size |
| `transmission` | 1 | 1 | |
| `thickness` | 0.3–1.5 | same | In world units; scale with the model size |
| `roughness` | 0–0.15 | ≤ 0.1 | Higher roughness = blur = more cost |
| `ior` | 1.2–1.5 | same | Glass 1.5, water 1.33 |
| `chromaticAberration` | 0.03–0.1 | 0 | Extra samples |
| `anisotropicBlur` | 0.1 | 0 | |
| `distortion` / `distortionScale` / `temporalDistortion` | 0.2 / 0.3 / 0.1 | 0 | Animated noise; turn it off when idle |
| `backside` | true only for thick solids | false | Doubles the cost |
| `transmissionSampler` | true if > 1 transmissive mesh | — | Shares Three's built-in buffer |

- Something must be *behind* the glass to refract. A plain background makes glass look grey. Put a gradient, text or an `Environment` with `background={false}` behind it.
- `<Environment preset="city" />` or a small HDR (≤ 1k, `.hdr` → convert to `.ktx2`/`.exr`): reflections sell the glass.

## 5. Postprocessing (pmndrs)

```tsx
<EffectComposer multisampling={0} enableNormalPass={false}>
  <Bloom mipmapBlur intensity={0.6} luminanceThreshold={0.85} luminanceSmoothing={0.2} />
  <ChromaticAberration offset={[0.0006, 0.0006]} radialModulation modulationOffset={0.3} />
  <Noise premultiply opacity={0.04} />
  <Vignette offset={0.3} darkness={0.6} />
  <SMAA />
  <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
</EffectComposer>
```
- pmndrs merges effects into as few passes as possible. Prefer it over three's `EffectComposer` chain.
- Selective bloom: raise the emissive above the threshold (`emissiveIntensity` above 1, `toneMapped={false}`) rather than using the slow `SelectiveBloom`.
- Each full-screen pass costs fill rate: at DPR 2 on a 1440p display that is about 15 M pixels per pass. Budget about 4 passes on mobile.

## 6. Assets

- GLTF: `gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress ktx2` (or draco). Load with `useGLTF(url, true /*draco*/, true /*meshopt*/)` and `useKTX2`. Generate typed JSX with `npx gltfjsx model.glb -t -T` (the `-T` flag transforms and compresses).
- Budgets: hero model ≤ 1.5 MB transferred, ≤ 100 k triangles, ≤ 4 textures at 2k in KTX2 (UASTC for normals, ETC1S for color).
- `useGLTF.preload(url)` at module scope for above-the-fold scenes.

## 7. Disposal

R3F auto-disposes objects *it created* when they unmount (`dispose={null}` opts out, e.g. for cached GLTF shared between routes). You must dispose manually:
- Anything created imperatively (`new THREE.WebGLRenderTarget`, `new THREE.Texture`, geometries made in `useMemo`).
- On full canvas teardown (route change in an SPA that keeps the canvas mounted), traverse and dispose. The recursive `disposeDeep()` is in `references/scene-blueprints.md`.
- Verify: `gl.info.memory.geometries` / `.textures` and `gl.info.render.calls` in a dev overlay (`r3f-perf`, or drei `<Stats />`). After 10 route round-trips the numbers must be flat.

## 8. Spline integration (designer scenes in a dev pipeline)

Two ways in; choose by whether the scene must share a renderer with your own R3F content.

| Need | Package | Cost |
|---|---|---|
| Drop-in scene, designer owns interactions | `@splinetool/react-spline` (`/next` entry for an SSR placeholder) | Spline's own runtime + its own WebGL context |
| Spline geometry/materials inside **your** `<Canvas>` | `@splinetool/r3f-spline`: `const { nodes, materials } = useSpline(url)` | One context; you own lights, post, loop |

Rules:
- **Never two WebGL contexts in view.** If the page already has an R3F canvas, use `useSpline` and render `<mesh geometry={nodes.Body.geometry} material={materials.Glass} />` inside it, so it gets your postprocessing, DPR clamp and `frameloop` control.
- **Load late:** the runtime and `.splinecode` are heavy. Mount on intersection (`rootMargin: '200px'`) behind a poster image of the first frame (same aspect ratio, so CLS = 0). Never let it block LCP.
- **Drive it from code, not timelines baked twice:** `onLoad={(app) => { appRef.current = app }}` then `app.findObjectByName('Knob')`, `app.emitEvent('mouseHover', 'Knob')`, `app.setVariable('progress', p)` from your ScrollTrigger `onUpdate`. One source of truth for scroll progress.
- **Export discipline (ask the designer):** merge static meshes, bake lighting into textures, cap texture size at 1024–2048, remove hidden objects, and turn off Spline's own page-scroll events when GSAP/Lenis owns scroll.
- **Mobile:** swap to the poster (or a short `<video>` loop) below a GPU tier / when `navigator.hardwareConcurrency ≤ 4`; Spline scenes are rarely tuned for mid-range Android.
