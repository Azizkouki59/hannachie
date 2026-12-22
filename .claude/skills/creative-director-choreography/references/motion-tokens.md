# Motion tokens (copy into a project)

## CSS

```css
:root {
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-out-quart: cubic-bezier(0.25, 1, 0.5, 1);
  --ease-out-back: cubic-bezier(0.34, 1.56, 0.64, 1);   /* +~10% overshoot */
  --ease-in-out-expo: cubic-bezier(0.87, 0, 0.13, 1);  /* visceral snap */
  --ease-in-quart: cubic-bezier(0.5, 0, 0.75, 0);
  --dur-micro: 160ms; --dur-ui: 300ms; --dur-reveal: 800ms; --dur-hero: 1400ms;
}
@media (prefers-reduced-motion: reduce) {
  :root { --dur-micro: 1ms; --dur-ui: 120ms; --dur-reveal: 200ms; --dur-hero: 200ms; }
}
/* CSS spring via linear() (Chrome 113+, Safari 17.2+, Firefox 112+) — no JS. */
:root { --ease-spring: linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1); }
```

Generate custom `linear()` springs from (stiffness, damping, mass) with a tool such as the "linear() easing generator", rather than hand-writing them.

## GSAP

```js
import { CustomEase } from 'gsap/CustomEase';
gsap.registerPlugin(CustomEase);
CustomEase.create('studio', '0.16,1,0.3,1');   // = expo-ish out, the house curve
CustomEase.create('snap', '0.87,0,0.13,1');
gsap.defaults({ ease: 'studio', duration: 0.9 });
```

## Spring physics: choosing constants deliberately

Damped harmonic oscillator `m·x'' + c·x' + k·x = 0`.
- Natural frequency `ω₀ = √(k/m)` (rad/s). Damping ratio `ζ = c / (2√(k·m))`.
- `ζ < 1` overshoots, `ζ = 1` is critically damped (fastest, no overshoot), `ζ > 1` is sluggish.
- Settle time to about 2%: `t ≈ 4 / (ζ·ω₀)`.
- Overshoot fraction: `exp(−πζ / √(1−ζ²))`.

| Preset | k | c | m | ζ | ω₀ | settle | overshoot |
|---|---|---|---|---|---|---|---|
| micro-press | 450 | 28 | 0.6 | 0.85 | 27.4 | ~0.17 s | ~0.6% |
| UI default | 300 | 30 | 1 | 0.87 | 17.3 | ~0.27 s | ~0.4% |
| playful | 260 | 14 | 1 | 0.43 | 16.1 | ~0.58 s | ~22% |
| layout morph | 380 | 38 | 1 | 0.97 | 19.5 | ~0.21 s | ~0% |
| heavy/luxury | 120 | 22 | 1.2 | 0.92 | 10.0 | ~0.43 s | ~0.2% |

Rule: interactive feedback should be ζ 0.8–1.0 (no wobble on repeated presses). Reserve ζ < 0.6 for brand moments.

## Frame-rate-independent smoothing (use everywhere instead of naive lerp)

```js
// naive lerp(a, b, 0.1) runs 2x faster at 120 Hz than at 60 Hz. Use exponential damping:
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt)); // dt in seconds
// lambda ≈ 8 is a soft follow, 15 snappy, 25 near-instant. Equivalent of lerp 0.1 @60fps ≈ lambda 6.3.
```
