---
name: lenis-webgl-scroll-sync
description: Smooth-scroll architecture with Lenis synchronized to GSAP ScrollTrigger and WebGL. Use when adding or debugging Lenis, wiring gsap.ticker as the single clock, piping scroll velocity into CSS (--scroll-velocity) and shader uniforms (uVelocity), fixing DOM/WebGL drift, nested scrollers, anchor links, modals that must lock scroll, or iOS/touch smooth-scroll issues.
---

# Lenis ⇄ GSAP ⇄ WebGL: one clock, zero drift

Package: `lenis` (the old `@studio-freight/lenis` is deprecated). Import `lenis/dist/lenis.css`, which provides the `html.lenis` and `[data-lenis-prevent]` rules.

## 1. The canonical bootstrap

```ts
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

export function createSmoothScroll() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return null;                       // native scroll; ScrollTrigger works as-is

  const lenis = new Lenis({
    lerp: 0.1,                 // per-frame interpolation (0.08 = heavier, more "luxury"; 0.12 = snappier)
    // OR duration: 1.2, easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)) — pick ONE model
    smoothWheel: true,
    syncTouch: false,          // keep native touch momentum (iOS feels wrong when emulated)
    wheelMultiplier: 1, touchMultiplier: 1.5,
    autoRaf: false,            // CRITICAL: GSAP's ticker drives it
    anchors: { offset: -80 },  // smooth #hash links with a fixed-header offset
    prevent: (node) => node.closest('[data-lenis-prevent]') !== null,
  });

  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time: number) => lenis.raf(time * 1000);   // gsap time is in seconds, lenis wants ms
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);   // never "skip" time after a tab switch → no scroll jump/desync

  return { lenis, destroy() { gsap.ticker.remove(raf); lenis.destroy(); } };
}
```

**Why `lagSmoothing(0)`:** by default GSAP pretends little time passed after a long frame (more than 500 ms). Lenis's position then lags behind ScrollTrigger's position for several frames, which shows as a visible jump. With 0, the timing stays honest and both systems stay locked.

**Never combine:** CSS `scroll-behavior: smooth` (the Lenis CSS resets it), `ScrollTrigger.normalizeScroll()`, ScrollSmoother, or a second rAF loop calling `lenis.raf`.

## 2. Velocity pipeline (CSS + GLSL)

Raw `lenis.velocity` is noisy (pixels per frame, sign = direction) and spikes on trackpads. Smooth it with frame-rate-independent damping, then fan it out:

```ts
let vSmooth = 0;
const lambda = 8.0;                          // ≈ lerp 0.08–0.12 @60fps feel; frame-rate independent
const vMax = 40;                             // clamp → normalized −1..1
const root = document.querySelector<HTMLElement>('[data-velocity-scope]')!; // NOT :root (style scope)

gsap.ticker.add((_t, deltaMs) => {
  const dt = Math.min(deltaMs / 1000, 1 / 20);   // clamp huge dt after tab switch
  const target = gsap.utils.clamp(-vMax, vMax, lenis.velocity) / vMax;
  vSmooth += (target - vSmooth) * (1 - Math.exp(-lambda * dt));
  if (Math.abs(vSmooth) < 1e-4) vSmooth = 0;      // let it rest → stop style writes
  root.style.setProperty('--scroll-velocity', vSmooth.toFixed(4));
  material.uniforms.uVelocity.value = vSmooth;    // OGL: program.uniforms.uVelocity.value
});
```
- If you literally want "lerp 0.08", per frame: `vSmooth += (target - vSmooth) * 0.08`. It is correct only at a fixed 60 Hz. At 120 Hz it is twice as fast. The exponential form above is the frame-rate-safe equivalent (`lambda = −ln(1−0.08) × 60 ≈ 5.0`).
- Register this ticker callback **after** the Lenis one (ticker order = add order) so it reads this frame's velocity.

CSS consumers (pure compositor work):
```css
.media { transform: skewY(calc(var(--scroll-velocity, 0) * -4deg)) scale(calc(1 + abs(var(--scroll-velocity, 0)) * 0.04)); }
/* abs() in CSS: Chrome 134+/Safari 15.4+/Firefox 118+. Fallback: max(v, -1 * v) */
```

Shader consumers: `uVelocity` drives vertex bend `pos.y += sin(uv.x * PI) * uVelocity * k`, RGB shift amount, and noise amplitude. See `glsl-shaders-dom-webgl`.

## 3. DOM ⇄ WebGL position sync (no drift)

- Read the *same* scroll value GL and DOM see this frame: `lenis.scroll` (or `lenis.animatedScroll`) inside the ticker. **Never** use `window.scrollY` in a separate rAF.
- Cache rects on resize only: `docTop = rect.top + lenis.scroll`. Per frame: `y = docTop - lenis.scroll`.
- Render GL in the same ticker tick after updating positions (`renderer.render` / R3F `advance`).
- The canvas is `position: fixed; inset: 0; pointer-events: none`. The DOM `<img>` stays in flow with `opacity: 0` once its GL twin is ready (keep it for a11y, SEO and layout).

Full plane-sync class: `glsl-shaders-dom-webgl/references/dom-gl-sync.ts`.

## 4. Operational recipes

| Situation | Do |
|---|---|
| Modal / menu open | `lenis.stop()`, and `lenis.start()` on close. Add `data-lenis-prevent` on the modal's scroll body. |
| Nested scroll area (code block, map, chat) | `data-lenis-prevent` (or `-wheel`/`-touch` variants) |
| Programmatic scroll | `lenis.scrollTo(target, { offset: -80, duration: 1.2, easing, lock: true, onComplete })` |
| Route change (SPA) | `lenis.scrollTo(0, { immediate: true })` **before** the new page paints, then `ScrollTrigger.refresh()` after mount |
| Content height changes | Lenis auto-resizes via ResizeObserver (`autoResize: true` default); call `ScrollTrigger.refresh()` yourself |
| Horizontal site | `orientation: 'horizontal', gestureOrientation: 'both'` |
| Position: sticky | Works natively (Lenis scrolls the real document, no transform hijack) |
| iframe/embeds swallowing wheel | `pointer-events: none` until click, or `data-lenis-prevent` |

React wrapper (`lenis/react` → `<ReactLenis root options={{ autoRaf: false }} ref={…}>`) plus the ticker hookup: `references/react-lenis.md`.

## 5. Debug checklist
- Jitter on pinned sections → a second rAF is calling `lenis.raf`, or `scrub: true` (use 0.4–0.8).
- GL planes lag by one frame → GL is rendered in its own rAF, or positions are read from `scrollY`.
- Jump after a tab switch → `lagSmoothing(0)` is missing.
- Anchor links jump instantly → use `anchors: true`, or intercept and call `lenis.scrollTo`.
- iOS rubber-band fights the scroll → keep `syncTouch: false`. The 100 svh vs 100 vh change causes refresh loops, so set `ScrollTrigger.config({ ignoreMobileResize: true })`.
