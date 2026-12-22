# Framework recipes

## Next.js App Router: same-document VT with a persistent layout
```tsx
'use client';
// components/TransitionLink.tsx
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { startTransition } from 'react';

export function TransitionLink({ href, children, sharedName, ...rest }: React.ComponentProps<typeof Link> & { sharedName?: string }) {
  const router = useRouter();
  return (
    <Link href={href} {...rest} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || !document.startViewTransition) return; // native behavior
      e.preventDefault();
      const el = e.currentTarget.querySelector<HTMLElement>('[data-vt]');
      if (el && sharedName) el.style.viewTransitionName = sharedName;
      document.startViewTransition(() => new Promise<void>((resolve) => {
        startTransition(() => router.push(String(href)));
        // resolve when the new route has committed: a client component in the new page calls window.__vtDone()
        (window as any).__vtDone = resolve;
        setTimeout(resolve, 1500); // safety net
      }));
    }}>{children}</Link>
  );
}
// In the destination page (client): useLayoutEffect(() => { (window as any).__vtDone?.(); }, []);
```
- Alternatively, enable `experimental: { viewTransition: true }` in `next.config` and use React's `<ViewTransition name="hero">` component around shared elements. React then calls startViewTransition for transitions it manages (check the current docs; the API is still experimental).
- Lenis + ScrollTrigger live in `app/layout.tsx` (persistent). On `usePathname()` change: `lenis.scrollTo(0, { immediate: true })`, then on the next frame `ScrollTrigger.refresh()`. Each page owns its `useGSAP` scope, so unmount reverts it automatically.
- `template.tsx` (unlike `layout.tsx`) re-mounts per navigation: use it for enter animations of page content.

## Astro
```astro
---
import { ClientRouter } from 'astro:transitions';
---
<head><ClientRouter fallback="animate" /></head>
<img src={cover} transition:name={`cover-${slug}`} />
<canvas id="gl" transition:persist />   <!-- WebGL survives navigation -->
```
```js
document.addEventListener('astro:before-swap', () => { pageCtx?.revert(); gl.clearPlanes(); });
document.addEventListener('astro:after-swap', () => { lenis.scrollTo(0, { immediate: true }); });
document.addEventListener('astro:page-load', () => { pageCtx = initPage(document.querySelector('main')); ScrollTrigger.refresh(); });
```
- Custom animation: `transition:animate={{ old: { name: 'vt-out', duration: '0.6s', easing: 'cubic-bezier(0.5,0,0.75,0)' }, new: { name: 'vt-in', duration: '0.9s', easing: 'cubic-bezier(0.16,1,0.3,1)' } }}`.
- Without ClientRouter (MPA): `@view-transition { navigation: auto; }` in global CSS plus `transition:name` → native cross-document VT.

## React SPA (React Router / custom)
```ts
import { flushSync } from 'react-dom';
export function navigateWithVT(navigate: (to: string) => void, to: string) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return navigate(to);
  document.startViewTransition(() => flushSync(() => navigate(to)));  // DOM must be committed synchronously
}
```
React Router v7: `<Link viewTransition>` / `navigate(to, { viewTransition: true })` built in; use `useViewTransitionState(to)` to set `view-transition-name` only on the clicked item.

## Cross-document (MPA) with per-link shared names
```js
// old page
addEventListener('pageswap', (e) => {
  if (!e.viewTransition) return;
  const url = new URL(e.activation.entry.url);
  document.querySelector(`[data-slug="${url.pathname.split('/').pop()}"] img`)?.style.setProperty('view-transition-name', 'hero');
});
// new page
addEventListener('pagereveal', async (e) => {
  if (!e.viewTransition) return;
  document.querySelector('.detail-hero')?.style.setProperty('view-transition-name', 'hero');
  await e.viewTransition.finished;
  document.querySelector('.detail-hero')?.style.removeProperty('view-transition-name');
});
```
