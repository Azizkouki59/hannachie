---
name: cinematic-page-transitions
description: Route transition architecture for award-level sites. Use when implementing page transitions with the View Transitions API (same-document and cross-document), Next.js App Router or Astro transitions, Barba.js lifecycles, shared-element morphs between list and detail pages, curtain/clip-path wipes, WebGL transition overlays, or tearing down and re-initializing Lenis, ScrollTrigger and WebGL scenes between routes without leaks or flashes.
---

# Cinematic Page Transitions

## 1. Pick the engine

| Context | Engine | Why |
|---|---|---|
| MPA / static / Astro without router | **Cross-document View Transitions** (`@view-transition { navigation: auto; }`) | Zero JS, works with plain links (Chrome 126+, Safari 18.2+; Firefox: graceful no-op) |
| Astro with client router | `<ClientRouter />` (`astro:transitions`) + `transition:name` / `transition:persist` | Built-in lifecycle events |
| Next.js App Router | **Same-document VT** wrapping `router.push`, or React's `<ViewTransition>` (React canary / Next `experimental.viewTransition`) | Persistent layout keeps Lenis/canvas alive |
| Vanilla multi-page with full control, WebGL overlay | **Barba.js v2** | Explicit leave/enter hooks, sync mode for overlaps |
| React SPA (Vite) | `document.startViewTransition(() => flushSync(() => navigate(to)))` | Synchronous DOM commit inside the callback |

**Universal rules:**
1. **Kill before swap, init after paint.** Old page: `ctx.revert()` (GSAP), dispose GL meshes, stop the Lenis instance or reset its scroll. New page: wait for the DOM, fonts and critical images, *then* create ScrollTriggers and `ScrollTrigger.refresh()`.
2. **Scroll reset happens while the cover hides the page**, never visibly.
3. **Transitions ≤ 1.2 s total**, interruptible, and skipped for `prefers-reduced-motion` (crossfade 150 ms or instant).
4. **Accessibility:** move focus to the new `<h1>` or `main` (`tabindex="-1"`) after enter, and announce the title via an `aria-live` region in SPAs.

## 2. View Transitions API: the mechanics

```js
const vt = document.startViewTransition({ update: () => swapDom(), types: ['slide-left'] }); // types: Chrome 125+
await vt.ready;      // pseudo-tree exists → you can drive it with WAAPI
await vt.finished;   // new state is interactive and animations are done
```
- Snapshot pseudo-elements: `::view-transition-group(name)` (position and size morph), `::view-transition-image-pair`, `-old(name)`, `-new(name)`.
- **Shared element:** give the same `view-transition-name` to the card image on the list page and the hero on the detail page. The name must be **unique per page at snapshot time**: set it only on the clicked card, just before starting (`el.style.viewTransitionName = 'hero'`). Or use `view-transition-name: match-element` (Chrome 137+) or `view-transition-class` to style groups.
- Drive custom curves with CSS:
```css
::view-transition-group(*) { animation-duration: 0.9s; animation-timing-function: cubic-bezier(0.87, 0, 0.13, 1); }
::view-transition-old(root) { animation: 0.6s cubic-bezier(0.5,0,0.75,0) both vt-out; }
::view-transition-new(root) { animation: 0.9s cubic-bezier(0.16,1,0.3,1) 0.15s both vt-in; }
@keyframes vt-out { to { opacity: 0; transform: translateY(-4%) scale(0.98); } }
@keyframes vt-in { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
html:active-view-transition-type(slide-left) { /* per-direction rules */ }
@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none !important; } }
```
- Snapshots are **images**: text inside a morphing group scales like a bitmap. For text, crossfade with different names, or set `::view-transition-image-pair(title) { isolation: auto }` and animate only position.
- Fixed headers: give them their own `view-transition-name: header` so they don't fly with the root snapshot.
- Cross-document: `pageswap` (old page; you can set names using `event.activation.entry.url`) and `pagereveal` (new page; `event.viewTransition`). Add `<link rel="expect" href="#hero" blocking="render">` to avoid revealing before the hero is parsed.

Full Next.js, Astro and React-SPA implementations: `references/framework-recipes.md`.

## 3. Barba.js lifecycle (with the Lenis/ScrollTrigger/WebGL teardown)

Hook order: `before → beforeLeave → leave → afterLeave → beforeEnter → enter → afterEnter → after`. `sync: true` runs leave and enter in parallel (overlap transitions).

```js
barba.init({
  preventRunning: true,           // ignore clicks mid-transition
  prevent: ({ el }) => el.closest('[data-no-barba]'),
  transitions: [{
    name: 'curtain',
    async leave({ current }) {
      lenis?.stop();
      await gsap.timeline()
        .to('.curtain', { scaleY: 1, transformOrigin: 'bottom', duration: 0.8, ease: 'expo.inOut' })
        .to(current.container, { autoAlpha: 0, duration: 0.2 }, '-=0.2');
    },
    afterLeave({ current }) {
      pageCtx?.revert();                       // GSAP context of the old page: kills STs, restores styles
      gl?.removePlanes(current.container);     // dispose meshes/textures for old DOM images
    },
    beforeEnter({ next }) {
      lenis?.scrollTo(0, { immediate: true }); // under the curtain
      window.scrollTo(0, 0);
    },
    async enter({ next }) {
      await Promise.all([document.fonts.ready, ...[...next.container.querySelectorAll('img[data-critical]')].map((i) => i.decode().catch(() => {}))]);
      pageCtx = initPage(next.container);      // returns gsap.context; creates STs, GL planes
      ScrollTrigger.refresh();
      await gsap.to('.curtain', { scaleY: 0, transformOrigin: 'top', duration: 0.9, ease: 'expo.inOut' });
      lenis?.start();
      next.container.querySelector('h1')?.focus({ preventScroll: true });
    },
  }],
});
```
- Set `history.scrollRestoration = 'manual'` so the browser doesn't fight your reset.
- Back/forward: Barba fires the same hooks with `trigger === 'back' | 'forward'`. Restore the saved scroll **after** init (keep a map `url → scrollY`).
- Barba only swaps `[data-barba="container"]`. Persistent elements (nav, canvas, cursor) live outside it.

## 4. WebGL transition overlay
One persistent canvas renders a fullscreen quad whose shader mixes `tFrom` and `tTo` with `uProgress` (noise dissolve or a directional wipe; see `noiseReveal` in `glsl-shaders-dom-webgl/references/glsl-snippets.glsl`). For DOM pages, the "from" texture is usually a solid color or the hero image texture already on the GPU. Don't rasterize the DOM with html2canvas (slow, inaccurate). Instead, cover → swap → reveal.

## 5. Shared-element morph without VT (GSAP Flip)
```js
const state = Flip.getState(clickedImg, { props: 'borderRadius' });
await swapDom();                                         // new detail page in DOM
const target = document.querySelector('[data-flip-id="hero"]');
Flip.from(state, { targets: target, duration: 0.9, ease: 'expo.inOut', absolute: true, scale: true });
```
Works in every browser. Use it as the fallback when `!document.startViewTransition`.

## 6. Failure checklist
- Flash of the unstyled new page → the CSS for the new route isn't loaded before the swap. Preload route CSS and await it in the update callback.
- Double ScrollTriggers after navigating → the old context wasn't reverted. `ScrollTrigger.getAll().length` must return to baseline.
- Hero morph jumps → `view-transition-name` is duplicated on the page, or the image `aspect-ratio`/`object-fit` differs between pages. Set `::view-transition-new(hero) { object-fit: cover; }` together with the old one and make the aspect ratios equal.
- GL memory climbs per route → disposal is missing (see the R3F/GLSL skills).
