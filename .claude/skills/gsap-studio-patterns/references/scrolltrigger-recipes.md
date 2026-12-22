# ScrollTrigger recipes

## Velocity skew (feels "physical" with Lenis)
```js
const skewTo = gsap.quickTo('.skew', 'skewY', { duration: 0.5, ease: 'power3' });
const clamp = gsap.utils.clamp(-8, 8);
ScrollTrigger.create({ onUpdate: (self) => skewTo(clamp(self.getVelocity() / -400)) });
// returns to 0 automatically because velocity decays and quickTo eases toward it
```

## Progress → CSS custom property (zero JS per-frame styling)
```js
ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true,
  onUpdate: (s) => sec.style.setProperty('--p', s.progress.toFixed(4)) });
```
```css
.sec .bg { transform: translate3d(0, calc((var(--p) - 0.5) * -20%), 0) scale(1.1); }
.sec .title { opacity: clamp(0, calc(var(--p) * 4 - 0.4), 1); }
```
Write `--p` on the section, not on `:root`, to limit the style recalc scope.

## Pinned stacking cards
```js
const cards = gsap.utils.toArray<HTMLElement>('.stack-card');
cards.forEach((card, i) => {
  if (i === cards.length - 1) return;
  gsap.to(card, { scale: 0.9, autoAlpha: 0.4, ease: 'none',
    scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top top', scrub: 0.6 } });
  ScrollTrigger.create({ trigger: card, start: 'top top', endTrigger: cards.at(-1), end: 'top top', pin: true, pinSpacing: false });
});
```

## Scrubbed image sequence (canvas, ~120 frames)
- Preload with `createImageBitmap(await (await fetch(src)).blob())`, which decodes off the main thread.
- Tween a proxy object `{ f: 0 }` to `frames - 1` with `snap: 'f'`, `scrub: 0.5`, and in `onUpdate` call `ctx.drawImage(bitmaps[proxy.f], …)`.
- Use AVIF/WebP at ~1280 w. Total budget ≤ 6 MB on mobile; otherwise use a `<video>` with `currentTime` scrubbing (needs an all-keyframe encode: `-g 1`).

## Section snap (fullpage-like but scroll-native)
```js
ScrollTrigger.create({ snap: { snapTo: (v) => gsap.utils.snap(1 / (sections.length - 1), v), delay: 0.05, duration: { min: 0.25, max: 0.6 }, ease: 'expo.inOut' } });
```

## Refresh hygiene checklist
- Lazy images without dimensions → wrong `start`. Always set `width`/`height` or `aspect-ratio`.
- Accordions/tabs changing height → call `ScrollTrigger.refresh()` after the transition ends.
- Use `ScrollTrigger.sort()` after creating triggers out of DOM order.
- Inside iframes/modals with their own scroller: set `scroller: el` on each trigger, or `ScrollTrigger.defaults({ scroller })`.
