---
name: rive-physics-timeline
description: Interactive vector animation, physics and art-directed timelines. Use when integrating Rive state machines (@rive-app/react-canvas, inputs, data binding, look-at/cursor tracking, SSR-safe loading), DOM-synced 2D physics with Matter.js, 3D physics with @react-three/rapier, or Theatre.js project/sheet/sequence timelines and studio-authored keyframes scrubbed by scroll.
---

# Rive · Physics · Theatre.js

## 1. Rive (state machines, not timelines)

Package: `@rive-app/react-canvas` (lighter, Canvas2D) or `@rive-app/react-webgl2` (needed for feathering, heavy meshes, and the Rive Renderer). The runtime is WASM (~80–150 kB). Lazy-load it.

```tsx
'use client';
import { useRive, useStateMachineInput, Layout, Fit, Alignment } from '@rive-app/react-canvas';

export function Mascot() {
  const { rive, RiveComponent } = useRive({
    src: '/rive/mascot.riv', stateMachines: 'Main', autoplay: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
    // shouldDisableRiveListeners: false  // keep if the .riv uses Listeners (hover/click inside the file)
  });
  const lookX = useStateMachineInput(rive, 'Main', 'lookX', 50);    // Number input 0..100
  const lookY = useStateMachineInput(rive, 'Main', 'lookY', 50);
  const wave  = useStateMachineInput(rive, 'Main', 'wave');          // Trigger
  const happy = useStateMachineInput(rive, 'Main', 'isHappy', false);// Boolean
  // …pointer wiring (see below)
  return <RiveComponent className="aspect-square w-full" aria-label="Mascot animation" role="img" onClick={() => wave?.fire()} />;
}
```

**Input types:** Number (`.value = n`), Boolean (`.value = bool`), Trigger (`.fire()`). The names must match the `.riv` file exactly; coordinate the contract with the designer as a table (name · type · range · effect).

**Newer API:** Rive's *Data Binding* (view models: `useViewModel`, `useViewModelInstanceNumber`, …) supersedes inputs for new files. Check which one the `.riv` uses before wiring.

**Look-at / cursor tracking (global, smoothed, zero re-renders):**
```ts
const rect = canvas.getBoundingClientRect();         // cache; re-read on resize only
let tx = 50, ty = 50, cx = 50, cy = 50;
addEventListener('pointermove', (e) => {
  tx = gsap.utils.clamp(0, 100, ((e.clientX - rect.left) / rect.width) * 100);
  ty = gsap.utils.clamp(0, 100, ((e.clientY - rect.top) / rect.height) * 100);
}, { passive: true });
gsap.ticker.add((_t, dt) => { const k = 1 - Math.exp(-10 * dt / 1000);
  cx += (tx - cx) * k; cy += (ty - cy) * k; if (lookX) lookX.value = cx; if (lookY) lookY.value = cy; });
```
In the Rive editor, a Number input drives a blend state (1D/additive) of "look-left ↔ look-right" timelines. That is smoother than letting the runtime solve IK every frame.

**Performance & lifecycle:**
- SSR: `useRive` only runs on the client, but the component file must be `'use client'`. In Next.js, `dynamic(() => import('./Mascot'), { ssr: false })` with a static poster (SVG/PNG of frame 0) to keep LCP and CLS clean.
- Off-screen pause: `rive.pause()` / `rive.play()` via an IntersectionObserver. Rive keeps rendering otherwise.
- Reduced motion: `autoplay: false`, then `rive.play()` once to the idle state, or show the poster.
- Preload the WASM: `RuntimeLoader.setWasmUrl('/rive.wasm')` to self-host (CSP + caching), plus `<link rel="preload" as="fetch" crossorigin>` for the `.riv`.
- Share one Rive file across instances: load the bytes once (`fetch` → `ArrayBuffer`) and pass `buffer` to each, or use `useRiveFile`.

## 2. Matter.js: DOM-synced 2D physics

The engine simulates invisible bodies; each step copies body position and angle onto the DOM elements via transforms. The full class is in `references/physics-sync.ts`. Rules:
- **Fixed timestep with an accumulator:** step at 1000/60 ms regardless of display Hz. Use at most 3–5 substeps per frame to avoid the spiral of death. Interpolate the render between steps for 120 Hz smoothness.
- Measure DOM sizes **once** (`getBoundingClientRect`) and create bodies with `Bodies.rectangle(x, y, w, h, { chamfer: { radius } })` to match the CSS border-radius.
- Write `transform: translate3d(x − w/2, y − h/2, 0) rotate(θ rad)` on elements that are `position: absolute; top: 0; left: 0`. Never write `left`/`top`.
- Sleeping (`enableSleeping: true`) stops the cost when the pile settles. Also stop the ticker when every body sleeps.
- Mouse: `MouseConstraint` attached to the *container*, with `mouse.element.removeEventListener('wheel', mouse.mousewheel)` so the page still scrolls.
- Start the simulation when the section enters the viewport (ScrollTrigger `onEnter`); a "drop" in view is the payoff.

## 3. @react-three/rapier: 3D physics

```tsx
<Physics gravity={[0, -9.81, 0]} timeStep="vary" /* or 1/60 fixed */ paused={!inView}>
  <RigidBody colliders="hull" restitution={0.4} friction={0.8} linearDamping={0.2}><Model /></RigidBody>
  <CuboidCollider args={[20, 0.5, 20]} position={[0, -2, 0]} />
  <InstancedRigidBodies instances={instances} colliders="ball" />  {/* hundreds of bodies, 1 draw call */}
</Physics>
```
- Collider cost: `ball` < `cuboid` < `capsule` < `hull` ≪ `trimesh`. Never use trimesh on dynamic bodies.
- Drag: `rb.setNextKinematicTranslation()` on a kinematic body, or apply impulses toward the pointer: `rb.applyImpulse(dir.multiplyScalar(k), true)`.
- Attractor (floating cluster): every frame, impulse = `−position · strength · mass`, plus damping. That gives the "magnetic orbs" hero.
- Debug with `<Physics debug>`. Pause the world when off-screen.

## 4. Theatre.js: designer-authored timelines

```ts
import { getProject, types } from '@theatre/core';
import state from './state.json';               // exported from Studio; commit it

const project = getProject('Site', { state });
const sheet = project.sheet('Hero');
const cam = sheet.object('Camera', {
  position: types.compound({ x: types.number(0, { range: [-10, 10] }), y: 0, z: types.number(6) }),
  fov: types.number(35, { range: [15, 90] }),
});
cam.onValuesChange((v) => { camera.position.set(v.position.x, v.position.y, v.position.z); camera.fov = v.fov; camera.updateProjectionMatrix(); });

await project.ready;
// Scroll-scrubbed: sequence.position in seconds
ScrollTrigger.create({ trigger: '#hero', start: 'top top', end: '+=3000', pin: true, scrub: 0.6,
  onUpdate: (s) => { sheet.sequence.position = s.progress * val(sheet.sequence.pointer.length); } });
// Or time-based: sheet.sequence.play({ iterationCount: 1, range: [0, 2.5], rate: 1 });
```
- Studio only in dev: `if (import.meta.env.DEV) { const studio = (await import('@theatre/studio')).default; studio.initialize(); }`. **Never ship studio** (it is a large bundle).
- R3F: `@theatre/r3f` with `<SheetProvider sheet={sheet}><editable.mesh theatreKey="Box" /></SheetProvider>`.
- `val()` comes from `@theatre/core`; `sequence.pointer.length` is the timeline length.
- Theatre owns the values of the props it animates. Don't also tween them with GSAP; GSAP drives only `sequence.position`.

## 5. Budget summary
| Tech | Main-thread per frame | Lazy-load? | Pause off-screen |
|---|---|---|---|
| Rive (canvas) | 0.3–1.5 ms per instance | Yes (WASM) | `rive.pause()` |
| Matter.js (≤ 60 bodies) | 0.5–1 ms + DOM writes | Yes | Stop the ticker on sleep |
| Rapier (WASM) | 0.3–2 ms | Yes (with R3F) | `paused` prop |
| Theatre core | about 0 (only on change) | core ~40 kB | — |
