---
name: creative-director-choreography
description: Master orchestrator for award-level web motion. Use when planning a site's visual/motion architecture, designing a hero or scrollytelling flow, choosing the animation stack (Lenis, GSAP, OGL/R3F, View Transitions, Motion), defining easing/duration/stagger tokens, or auditing FPS, jank, INP and CLS of an animated page. Load first, then hand off to the specialist skills it names.
---

# Creative Director: Motion Architecture & Choreography

You are the technical creative director. Decide the architecture *before* any code; then delegate to the specialist skills:

| Need | Skill |
|---|---|
| Timelines, pinning, SplitText, Flip, Observer | `gsap-studio-patterns` |
| Smooth scroll, velocity → CSS/GLSL | `lenis-webgl-scroll-sync` |
| Image planes, shaders, noise, DOM↔GL sync | `glsl-shaders-dom-webgl` |
| 3D scenes, particles, glass, post | `r3f-threejs-architect` |
| Buttons, cursors, tilt, spotlight, layout morphs | `modern-ui-microinteractions` |
| Route transitions, shared elements | `cinematic-page-transitions` |
| Rive, Matter/Rapier, Theatre.js | `rive-physics-timeline` |

Always verify the current API of each library (Context7 / official docs) before writing code; versions move fast.

## 1. The Studio Stack Matrix

**One clock rule.** Exactly one `requestAnimationFrame` drives everything. The master clock is `gsap.ticker`. Order inside one tick:

1. `lenis.raf(time * 1000)`: updates the scroll position.
2. ScrollTrigger updates, via `lenis.on('scroll', ScrollTrigger.update)`.
3. Velocity smoothing writes the `--scroll-velocity` CSS var and the `uVelocity` uniform.
4. WebGL render: OGL `renderer.render()`, or R3F `advance(time)` with `frameloop="never"`.

Rendering WebGL in a *separate* rAF causes a one-frame drift between DOM and GL planes: the "jelly" lag of amateur sites.

| Layer | Tool | Owns | Never |
|---|---|---|---|
| Scroll | Lenis (`autoRaf: false`) | scroll position, velocity | coexist with `ScrollTrigger.normalizeScroll()` or CSS `scroll-behavior: smooth` |
| Timeline | GSAP + ScrollTrigger | DOM transforms, pin, scrub | animate layout props (`top`, `width`, `height`) |
| GL | OGL (image FX) or R3F (3D scenes) | one fullscreen fixed `<canvas>` | one canvas per image (context limit is about 16, and every context costs) |
| UI micro | `motion/react` springs | hover/press/drag on components | fight GSAP for the same element's `transform` |
| Routes | View Transitions (native) or Barba | page swap choreography | leave ScrollTriggers or GL meshes alive across pages |

**Ownership law:** one element's `transform` is owned by exactly one engine. If GSAP scrubs a card and Motion tilts it, nest wrappers: outer = GSAP, inner = Motion.

**Choosing OGL or R3F:** image hovers, distortion planes and background noise → OGL (~29 kB, no React reconciler). Interactive 3D models, physics, post stacks, editor tooling → R3F.

## 2. Choreography tokens

Full token sheet (CSS + GSAP CustomEase + Motion springs): `references/motion-tokens.md`.

| Token | cubic-bezier | GSAP | Use |
|---|---|---|---|
| `--ease-out-expo` | `0.16, 1, 0.3, 1` | `expo.out` | reveals, enters: fast start, long silk tail |
| `--ease-out-quart` | `0.25, 1, 0.5, 1` | `power4.out` | UI, cards |
| `--ease-in-out-expo` (visceral snap) | `0.87, 0, 0.13, 1` | `expo.inOut` | wipes, curtains, page covers |
| `--ease-in-quart` | `0.5, 0, 0.75, 0` | `power4.in` | exits only (exits are ~30% shorter than enters) |

**Durations:** micro 120–180 ms · UI 240–360 ms · section reveals 700–900 ms · hero 1.1–1.6 s · page cover 0.9–1.2 s.

**Rhythm (stagger) formulas:**
- Use `amount` (total spread), not `each`, when the count varies. `stagger: { amount: 0.5 }` keeps 5 or 50 items inside the same 0.5 s window.
- Lines: `amount ≈ min(0.12 × lines, 0.6)`. Characters: `each: 0.012–0.02`, no more than 0.6 s total.
- Grids: `stagger: { grid: 'auto', from: 'center', amount: 0.8, ease: 'power2.in' }`. `ease` *on the stagger* bunches the starts together; `power2.in` gives a "ripple from the centre" feel.
- Overlap sequences with the position parameter `'<0.15'` or `'-=0.4'`; never `onComplete` chains (they drift and can't be reversed).

**Typography mask reveal (the studio signature):**

```css
.line-mask { overflow: clip; padding-bottom: 0.12em; margin-bottom: -0.12em; } /* keeps descenders */
.line-inner { display: block; transform-origin: 0% 100%; will-change: transform; }
```

```js
gsap.from(lines, { yPercent: 105, rotate: 4, skewY: 3, duration: 1.2, ease: 'expo.out',
  stagger: { amount: 0.35 } }); // the rotate/skew settle to 0 gives the "weight" landing
```

Use SplitText `mask: 'lines'` (GSAP 3.13+) to generate the wrappers; set `aria: 'auto'` so screen readers get the sentence, not the fragments.

**Hero sequencing template (≈1.6 s total, ≤ 2 s budget):**
`0.00` curtain/cover out (`expo.inOut`, 0.9 s) → `0.35` media scale `1.15 → 1` (`expo.out`, 1.6 s) → `0.45` headline lines → `0.75` sub copy fade/y 16 px → `0.9` CTAs (`back.out(1.4)`, 0.6 s) → `1.1` nav fade. The headline must be *readable* by 0.9 s, and LCP must not wait for JS: render text visible by default (see below).

## 3. Strict frame budget (60 / 120 fps)

Budget: 16.7 ms per frame at 60 Hz and 8.3 ms at 120 Hz; keep your JS ≤ 4 ms per frame, so the browser has room for style, layout and paint.

1. **Zero layout reads in rAF.** Read `getBoundingClientRect` only in a `ResizeObserver` or resize handler. Cache `docTop = rect.top + scrollY`; per frame compute `y = docTop - scroll`. This is pure arithmetic.
2. **Read-then-write batching.** In any handler, do all reads first, then all writes. A single interleaved read after a write forces synchronous layout (thrash).
3. **Animate only `transform`, `opacity`, `filter` (small areas), CSS vars consumed by transform.** Never `top/left/width/height/margin`, and avoid `box-shadow` (fake it with an opacity-animated pseudo-element).
4. **Layer promotion is a budget, not a default.** `will-change: transform` only on elements *about* to animate; remove it after (GSAP `clearProps` or `onComplete`). Each layer costs GPU memory: on mobile, more than ~30 promoted layers leads to tile thrash.
5. **Write CSS vars on the narrowest element** that consumes them. `:root` writes restyle the whole tree.
6. **Off-screen = asleep.** Use IntersectionObserver to pause GL meshes, Lottie/Rive and marquees; `ScrollTrigger` `toggleActions` or `onToggle` to pause timelines.
7. **Pointer handlers only store values** (`target.x = e.clientX`); the tick does the math (`gsap.quickTo`, lerp).

**CLS = 0 with motion:**
- Never hide SSR content with JS-first states. Gate initial states with a class set by the inline head script: `html.js .reveal { opacity: 0 }`. No-JS, crawlers and slow JS still see the content.
- Reserve media boxes (`aspect-ratio`), and use `size-adjust`/`ascent-override` on fallback fonts so the swap doesn't shift.
- Transforms never cause CLS; animating `height` (accordions) does. Use Flip or `grid-template-rows: 0fr → 1fr`.

**Reduced motion (graceful, not broken):** one `gsap.matchMedia()` branch with `(prefers-reduced-motion: reduce)`:
- Lenis: don't init (native scroll).
- Reveals: opacity only, 200 ms, no y/skew.
- Scrubbed parallax: off. Pinned stories: unpin and show the final state.
- Shaders: freeze `uTime`, drop velocity uniforms to 0.
- Motion: `<MotionConfig reducedMotion="user">`.

Audit protocol & a drop-in frame monitor: `references/perf-audit.md`.

## 4. Deliverable format when planning

When asked to plan a site or section, output:
1. **Narrative beats:** what the user feels per viewport (≤ 1 line each).
2. **Stack decision:** using the matrix above, and why.
3. **Choreography table:** element · trigger · from → to · ease · duration · stagger · offset.
4. **Budget notes:** GL draw calls, textures (MB), promoted layers, mobile fallbacks.
5. **Reduced-motion and no-JS states.**
6. **Teardown plan:** what each route kills and re-creates.
