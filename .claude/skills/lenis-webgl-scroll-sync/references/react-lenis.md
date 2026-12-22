# Lenis in React / Next.js App Router

```tsx
'use client';
import { ReactLenis, type LenisRef } from 'lenis/react';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<LenisRef>(null);
  useEffect(() => {
    const lenis = ref.current?.lenis;
    if (!lenis) return;
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(raf); lenis.off('scroll', ScrollTrigger.update); };
  }, []);
  return (
    <ReactLenis root ref={ref} options={{ autoRaf: false, lerp: 0.1, anchors: true }}>
      {children}
    </ReactLenis>
  );
}
```

- Mount once in `app/layout.tsx`, wrapping `{children}`. Persistent layouts keep Lenis alive across routes, so reset per route:

```tsx
'use client';
import { usePathname } from 'next/navigation';
import { useLenis } from 'lenis/react';
export function RouteScrollReset() {
  const lenis = useLenis();
  const path = usePathname();
  useEffect(() => { lenis?.scrollTo(0, { immediate: true }); requestAnimationFrame(() => ScrollTrigger.refresh()); }, [path, lenis]);
  return null;
}
```

- Subscribe to scroll in components: `useLenis(({ scroll, velocity, progress }) => {...}, [deps])`. It runs every scroll frame; do refs and quickSetters there, never `setState`.
- Reduced motion: render children without `ReactLenis` when `matchMedia('(prefers-reduced-motion: reduce)')` matches (check in an effect to stay SSR-safe, defaulting to native).
- SSR: Lenis touches `window` only in effects, so it is safe in client components. Don't import it in server components.
