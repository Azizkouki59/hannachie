# Velocity-reactive seamless marquee

```ts
import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
gsap.registerPlugin(Observer);

export function createMarquee(track: HTMLElement, { baseDuration = 30, maxBoost = 6 } = {}) {
  // 1. Duplicate content until track ≥ 2× viewport so xPercent:-50 wraps seamlessly.
  const original = [...track.children];
  while (track.scrollWidth < innerWidth * 2) original.forEach((n) => track.appendChild(n.cloneNode(true)));
  // Make clones inert for a11y.
  [...track.children].slice(original.length).forEach((n) => (n as HTMLElement).setAttribute('aria-hidden', 'true'));

  const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: baseDuration, repeat: -1 });
  // Negative timeScale plays backwards. quickTo eases the change: no snapping.
  const setSpeed = gsap.quickTo(loop, 'timeScale', { duration: 0.6, ease: 'power3' });
  let dir = 1;

  const obs = Observer.create({
    target: window, type: 'wheel,touch,pointer', tolerance: 4,
    onChangeY(self) {
      dir = self.deltaY > 0 ? 1 : -1;
      const boost = gsap.utils.clamp(1, maxBoost, Math.abs(self.velocityY) / 250);
      setSpeed(dir * boost);
    },
    onStop: () => setSpeed(dir), onStopDelay: 0.12,
  });

  // Pause when off-screen.
  const io = new IntersectionObserver(([e]) => (e.isIntersecting ? loop.resume() : loop.pause()));
  io.observe(track);

  // Hover slow-down (UX: lets users read)
  track.addEventListener('pointerenter', () => setSpeed(dir * 0.2));
  track.addEventListener('pointerleave', () => setSpeed(dir));

  return () => { obs.kill(); io.disconnect(); loop.kill(); };
}
```

**Reduced motion:** don't start `loop`; set `track.style.overflowX = 'auto'` so the content stays reachable.

**Why `xPercent` rather than `x`:** it stays correct after resize without recomputing pixel distances.

**With Lenis:** `Observer` listens to wheel/touch input, not scroll position, so it works with or without Lenis. Use `lenis.velocity` instead if the marquee must follow the *smoothed* scroll exactly.
