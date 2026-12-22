---
name: modern-ui-microinteractions
description: Premium UI micro-interactions with motion/react (Framer Motion successor) and Tailwind v3/v4. Use when building magnetic buttons, custom cursors, 3D tilt cards, cursor spotlight/glow borders, press/hover springs, shared-element layout morphs (layoutId), animated tabs, toasts and lists with AnimatePresence, number tickers, or when choosing spring constants and making interactions accessible and 60fps.
---

# Modern UI Micro-interactions

Package: `motion` → `import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useMotionTemplate, MotionConfig } from 'motion/react'`. The old `framer-motion` import still works but is legacy.

## 1. Physics constants (memorize)

| Use | `type: 'spring'` config | Feel |
|---|---|---|
| Press / tap feedback | `{ stiffness: 450, damping: 28, mass: 0.6 }` | ζ≈0.85, settles in ~170 ms, no wobble on spam-clicks |
| Magnetic follow | `{ stiffness: 150, damping: 15, mass: 0.1 }` | Fast, slightly loose |
| Cursor follower | `{ stiffness: 500, damping: 40, mass: 0.5 }` | Tight trail |
| Tilt card | `{ stiffness: 300, damping: 30 }` | Smooth, no jitter |
| Layout morph (layoutId) | `{ type: 'spring', bounce: 0.15, duration: 0.5 }` | The duration/bounce form is easier to art-direct |
| Modal / sheet | `{ type: 'spring', bounce: 0, duration: 0.4 }` | Critically damped |

The math (ζ = c / 2√(km), settle ≈ 4/(ζω₀)) is in `creative-director-choreography/references/motion-tokens.md`. Rule: anything repeatable stays at ζ ≥ 0.75.

Global defaults: `<MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 450, damping: 28, mass: 0.6 }}>` at the root. With `reducedMotion="user"`, transform and layout animations are disabled for users who prefer reduced motion, while opacity and color are kept.

## 2. Motion values: the zero-render pipeline

`useMotionValue` updates **never re-render React**. Chain them:
```tsx
const x = useMotionValue(0);                         // raw pointer
const sx = useSpring(x, { stiffness: 150, damping: 15, mass: 0.1 });
const rotate = useTransform(sx, [-100, 100], [-8, 8], { clamp: true });
const glow = useMotionTemplate`radial-gradient(400px at ${mx}px ${my}px, rgb(255 255 255 / 0.12), transparent 70%)`;
<motion.div style={{ x: sx, rotate, backgroundImage: glow }} />
```
- Pass motion values to `style`, not to `animate`. Values in `animate` go through React.
- Pointer handlers: read `getBoundingClientRect()` **once on pointerenter** and cache it; on pointermove do arithmetic only.
- `useTransform(() => a.get() * b.get())` (function form) combines several values.
- Subscribe without rendering: `useMotionValueEvent(value, 'change', cb)`.

## 3. Component patterns (full code in `references/components.tsx`)

- **MagneticButton**: the wrapper translates toward the pointer by `(p − center) · 0.35`; the inner label moves `· 0.15` for parallax depth. Release snaps back with a spring. Disable on `(hover: none)` and on keyboard focus.
- **TiltCard**: `rotateX = −(py − 0.5) · 2 · maxDeg`, `rotateY = (px − 0.5) · 2 · maxDeg`, with maxDeg 8–12. `transformPerspective: 900`. Glare layer: `useMotionTemplate` radial gradient at the pointer, `mix-blend-mode: overlay`. Children get `translateZ(40px)` with `transform-style: preserve-3d` for real depth.
- **Spotlight border (CSS vars, no JS frame loop):** set `--x`/`--y` on pointermove, and paint the border with `background: radial-gradient(… at var(--x) var(--y)) border-box` together with a `mask` composite. Works for any grid of cards with one listener on the parent.
- **Custom cursor**: `useSpring` on x/y, scale up over `[data-cursor="hover"]` (event delegation), `mix-blend-mode: difference`. Hide it on touch (`@media (hover: none)`). Never hide the native cursor without a fallback.
- **Animated tabs**: the active pill is `<motion.span layoutId="tab-pill" />` inside the active tab. `layoutId` animates between positions automatically. Wrap groups in `<LayoutGroup id="nav">` when multiple instances exist on a page.
- **Toast / list stack**: `<AnimatePresence mode="popLayout" initial={false}>`. `popLayout` pops exiting items out of layout immediately, so siblings re-flow with `layout` animation *while* the exit plays. The exiting child must forward its ref (`forwardRef`, or React 19 ref-as-prop) for popLayout to work.
- **Number ticker**: `animate(mv, to, { duration: 1.2, ease: [0.16, 1, 0.3, 1] })` + `useTransform(mv, v => fmt.format(v))` rendered as `<motion.span>{text}</motion.span>`. Use `font-variant-numeric: tabular-nums` so the width doesn't jitter.

## 4. Layout animation rules
- `layout` animates size and position using transforms (FLIP), which is cheap. Children get distorted, so put `layout` on the children too (or `layout="position"` for text) to counter-scale.
- `border-radius` and `box-shadow` are corrected automatically only when set via `style` (not CSS classes) on layout elements.
- Avoid `layout` on elements inside scrolling containers without `layoutScroll` on the scroller, and on fixed elements without `layoutRoot`.
- `AnimatePresence` children need stable unique `key`s; never use the index.

## 5. Tailwind integration

```ts
// lib/cn.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
```
- **v4** (CSS-first): define tokens in `@theme { --ease-out-expo: cubic-bezier(0.16,1,0.3,1); --animate-shine: shine 2.4s linear infinite; }`. They become `ease-out-expo` and `animate-shine` utilities automatically. Use `@custom-variant pointer-fine (@media (hover: hover) and (pointer: fine));` for hover-only effects.
- **v3**: `theme.extend.transitionTimingFunction['out-expo']` and `keyframes`/`animation` in `tailwind.config`.
- Use Tailwind for static and hover CSS transitions (`transition-[transform,opacity] duration-300 ease-out-expo`), and motion for physics and pointer interactions. Never put both on the same property of the same element.
- `motion.create(Link)` / `motion.create(Button)` wraps your own components (it replaces `motion(Component)`).

## 6. Accessibility & input checklist
- Every pointer effect has a keyboard equivalent or is purely decorative. Focus styles are never removed: use `focus-visible:ring-2`.
- Hover effects go behind `(hover: hover) and (pointer: fine)`; touch gets tap feedback (`whileTap={{ scale: 0.97 }}`) only.
- Hit areas stay ≥ 44×44 px even when the visual is smaller (pseudo-element padding).
- Magnetic and tilt effects must never move a control out from under a pointer that is mid-click: cap translation at ≤ 30% of the element size.
- INP: handlers do no layout reads and no React state per move. Keep it under 50 ms per interaction.
