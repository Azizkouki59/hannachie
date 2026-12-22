# Motion performance audit protocol

## Measure (not guess)
1. DevTools Performance panel, CPU 4× throttle, record the scroll through the whole page. Look for:
   - red frames, purple "Layout" or "Recalculate Style" inside rAF (thrash);
   - long "Composite Layers" (too many layers or huge layers);
   - "Forced reflow" warnings: the stack shows the offending read.
2. Rendering panel: Paint flashing (nothing should flash during a scroll-only animation), Layer borders, Frame rendering stats.
3. Lighthouse mobile plus the Web Vitals extension: LCP < 2.5 s, INP < 200 ms, CLS < 0.1 (aim for 0).
4. Real device: a mid Android (≈ Pixel 6a class) and an iPhone at 120 Hz ProMotion. Desktop-only testing lies.

## Drop-in long-frame monitor (dev only)

```js
// Long Animation Frames API (Chrome 123+): attributes jank to scripts.
if (import.meta.env.DEV && PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')) {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.duration < 50) continue;
      const top = [...e.scripts].sort((a, b) => b.duration - a.duration)[0];
      console.warn(`[LoAF] ${e.duration.toFixed(0)}ms`, top?.sourceURL, top?.sourceFunctionName, `blocking ${e.blockingDuration}ms`);
    }
  }).observe({ type: 'long-animation-frame', buffered: true });
}
```

```js
// rAF frame-time histogram (dev): count frames over budget during a scripted scroll.
let last = performance.now(), over = 0, n = 0;
gsap.ticker.add(() => { const t = performance.now(); if (t - last > 18) over++; n++; last = t; });
setInterval(() => { console.log(`frames>18ms: ${over}/${n}`); over = n = 0; }, 2000);
```

## Checklist
- [ ] One rAF (gsap.ticker) drives Lenis, ScrollTrigger and GL.
- [ ] No `getBoundingClientRect`/`offsetTop`/`scrollHeight` inside tick or scroll callbacks.
- [ ] `ScrollTrigger.refresh()` only after fonts (`document.fonts.ready`) and above-the-fold images decode.
- [ ] Every timeline is created in a `gsap.context`/`useGSAP` scope and reverted on unmount/route leave.
- [ ] GL: DPR clamped to ≤ 2 (≤ 1.5 on low-end), off-screen meshes skipped, textures ≤ 2048 and power-of-two where mipmapped.
- [ ] `will-change` present only during animation.
- [ ] Reduced-motion branch tested (macOS: Accessibility → Display → Reduce motion).
- [ ] No-JS render shows all content (CSS gate `html.js`).
- [ ] Hero text is LCP-eligible and visible without waiting for JS.
