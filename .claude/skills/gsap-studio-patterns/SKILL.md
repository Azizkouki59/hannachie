---
name: gsap-studio-patterns
description: Production GSAP 3.13+ engineering for React/Next and vanilla. Use when writing or reviewing GSAP timelines, ScrollTrigger (pinning, scrub, horizontal scroll, batch reveals), SplitText line/char masks, Flip layout morphs, Observer-driven marquees, quickTo pointer followers, or fixing GSAP leaks, double-inits under React StrictMode, or refresh/pin-spacing bugs.
---

# GSAP Studio Patterns

All GSAP plugins (SplitText, MorphSVG, ScrollSmoother, etc.) are free since 3.13 and ship in the `gsap` npm package. Register them once at module scope: `gsap.registerPlugin(ScrollTrigger, SplitText, Flip, Observer, useGSAP)`.

## 1. Lifecycle law: everything lives in a context

**React:** use `useGSAP` from `@gsap/react` only, never raw `useEffect`.

```tsx
'use client';
const root = useRef<HTMLDivElement>(null);
useGSAP((ctx, contextSafe) => {
  const mm = gsap.matchMedia();
  mm.add({
    desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
    mobile: '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
    reduce: '(prefers-reduced-motion: reduce)',
  }, (c) => {
    const { desktop, reduce } = c.conditions!;
    if (reduce) { gsap.set('.reveal', { autoAlpha: 1 }); return; }
    // selector text is scoped to root automatically
    gsap.from('.reveal', { yPercent: 20, autoAlpha: 0, stagger: { amount: 0.4 }, ease: 'expo.out',
      scrollTrigger: { trigger: '.reveal', start: 'top 85%', once: true } });
    if (desktop) { /* pin, horizontal etc. */ }
    return () => { /* optional custom cleanup; tweens/STs auto-revert */ };
  });
}, { scope: root, dependencies: [locale], revertOnUpdate: true });
```

- **StrictMode double-mount** is safe: the first context is reverted before the second runs. Never guard with `useRef(false)` "did init" hacks; they break the revert.
- **Event handlers** that create tweens *after* mount must be wrapped: `const onEnter = contextSafe(() => gsap.to(...))`, or they leak outside the context.
- **Vanilla/route systems:** `const ctx = gsap.context(() => {...}, scopeEl)`; on leave call `ctx.revert()`. It kills tweens and ScrollTriggers, restores inline styles and removes pin spacers. `ctx.kill()` only kills without restoring.
- `gsap.matchMedia()` auto-reverts a branch when its query stops matching. Resize across breakpoints re-runs cleanly. Inside `useGSAP`, matchMedia is collected by the context.

## 2. ScrollTrigger engineering

**Defaults that prevent 80% of bugs:**
```js
ScrollTrigger.config({ ignoreMobileResize: true }); // URL-bar show/hide doesn't refresh
ScrollTrigger.defaults({ markers: false });
document.fonts.ready.then(() => ScrollTrigger.refresh()); // text reflow changes start/end
```

- **Create triggers top-to-bottom in DOM order**, or set `refreshPriority` (higher = earlier). Pins above shift the positions of everything below; out-of-order creation gives wrong `start` values.
- `start: 'top 80%'` = trigger's top meets 80% down the viewport. Use functions for dynamic values: `end: () => '+=' + el.scrollWidth` together with `invalidateOnRefresh: true`.
- **scrub:** `scrub: true` is a hard lock (jittery with touchpads). `scrub: 0.6` means the playhead takes 0.6 s to catch up: the studio-standard smoothing. With Lenis, use 0.4–0.8 (Lenis already smooths; don't double it to 2).
- **Pinning:** `pin: true, anticipatePin: 1` pre-applies the pin a frame earlier to avoid the "jump" on fast scroll. `pinSpacing: false` only when the next section intentionally overlaps. Never pin an element whose ancestor has `transform` (it breaks `position: fixed`); pin a wrapper instead, or set `pinReparent: true` as the last resort.
- Do not animate the pinned element's own transform with a scrub on the *same* trigger; animate its children.

**Horizontal scroll section (canonical):**
```js
const panels = gsap.utils.toArray<HTMLElement>('.panel');
const track = gsap.to(panels, {
  xPercent: -100 * (panels.length - 1), ease: 'none',     // ease none: 1:1 with scroll
  scrollTrigger: { trigger: '.h-wrap', pin: true, anticipatePin: 1, scrub: 0.6,
    snap: { snapTo: 1 / (panels.length - 1), duration: { min: 0.2, max: 0.5 }, ease: 'power2.inOut' },
    end: () => '+=' + (document.querySelector('.h-track')!.scrollWidth - innerWidth),
    invalidateOnRefresh: true },
});
// child animations that react to horizontal position:
panels.forEach((p) => gsap.from(p.querySelector('.title'), { yPercent: 100,
  scrollTrigger: { trigger: p, containerAnimation: track, start: 'left 70%', toggleActions: 'play none none reverse' } }));
```
`containerAnimation` triggers can't be pinned or snapped themselves, and their tween must use `ease: 'none'`.

**Batch reveals (hundreds of items, one observer):**
```js
gsap.set('.card', { autoAlpha: 0, y: 40 });
ScrollTrigger.batch('.card', {
  interval: 0.1, batchMax: 8, start: 'top 90%',
  onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, stagger: 0.06, ease: 'expo.out', duration: 0.9, overwrite: true }),
  onLeaveBack: (els) => gsap.set(els, { autoAlpha: 0, y: 40, overwrite: true }),
});
```

Velocity-based skew, plus progress → CSS var: `references/scrolltrigger-recipes.md`.

## 3. SplitText (3.13 rewrite)

```js
SplitText.create('.headline', {
  type: 'lines, words', mask: 'lines', linesClass: 'line', aria: 'auto',
  autoSplit: true, // re-splits when fonts load or the width changes; RETURN the animation from onSplit
  onSplit(self) {
    return gsap.from(self.lines, { yPercent: 105, rotate: 3, duration: 1.1, ease: 'expo.out', stagger: { amount: 0.3 } });
  },
});
```
- `autoSplit` + returning the tween lets SplitText kill and recreate it on re-split, while keeping progress.
- Split *after* `document.fonts.ready` if not using autoSplit; a fallback font gives different line breaks.
- Char splits on long copy cost a lot of DOM: 500 chars = 500 nodes. Use chars only for display type of ≤ 40 characters.
- Revert after one-shot reveals (`self.revert()` in `onComplete`) to restore selectable, reflowable text.

## 4. Flip: layout morph without layout animation

```js
const state = Flip.getState('.item', { props: 'borderRadius,backgroundColor', simple: true });
container.classList.toggle('grid--list');          // any DOM/class change, even reparenting
Flip.from(state, { duration: 0.7, ease: 'expo.inOut', absolute: true, nested: true, scale: true,
  stagger: { amount: 0.15 },
  onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1 }),
  onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.8 }) });
```
- `absolute: true` takes items out of flow during the flip, so a grid/flex reflow can't fight it. Use it with care inside scrolled containers.
- `scale: true` animates scale instead of width/height; that's cheaper, but text distorts mid-flight. Use it for media, not for paragraphs.
- Shared element across routes: `Flip.getState` before the route swap → `Flip.from` after the new DOM mounts, using `data-flip-id` to match. See `cinematic-page-transitions`.

## 5. Observer + quickTo: input-driven motion

**quickTo** builds a reusable setter with no new tween per event:
```js
const xTo = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' });
const yTo = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
```

**Velocity-reactive infinite marquee:** wheel, touch and drag all feed `timeScale`. Full implementation with `horizontalLoop`-style seamless wrapping: `references/marquee-observer.md`. The core idea:
```js
const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 30, repeat: -1 }); // track = content duplicated ×2
const speed = gsap.quickTo(loop, 'timeScale', { duration: 0.6, ease: 'power3' });
Observer.create({ target: window, type: 'wheel,touch,pointer',
  onChangeY: (self) => { const v = gsap.utils.clamp(-6, 6, self.velocityY / 300); speed(v === 0 ? 1 : v); },
  onStop: () => speed(Math.sign(loop.timeScale()) || 1), onStopDelay: 0.15 });
```

## 6. Performance & correctness rules
- `overwrite: 'auto'` on hover tweens (or `true` for "latest wins"), so repeated enter/leave doesn't stack tweens.
- Use `autoAlpha` instead of `opacity` for hidden-state toggles: it also sets `visibility`, so hidden items aren't clickable or focusable.
- `force3D: 'auto'` (the default) promotes layers during the tween and demotes them after. Don't set `will-change` on hundreds of items.
- Write with `gsap.set` / `quickSetter` (`gsap.quickSetter(el, 'css')`) in rAF loops, not `el.style`, so batching and units stay consistent.
- Avoid `ScrollTrigger.refresh()` in loops; call `ScrollTrigger.refresh()` once after images load (`img.decode()` promises), or listen once to `load`.
- `gsap.ticker.fps(…)` is never needed; `lagSmoothing(0)` only when synced with Lenis (see `lenis-webgl-scroll-sync`).
- Debug: `ScrollTrigger.getAll().length` on route change should return to the baseline. If it grows, something leaks.
