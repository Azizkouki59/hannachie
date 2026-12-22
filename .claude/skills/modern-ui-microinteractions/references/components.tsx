'use client';
// Production micro-interaction components: motion/react + Tailwind + cn()
import { motion, useMotionValue, useSpring, useTransform, useMotionTemplate, AnimatePresence, animate } from 'motion/react';
import { useRef, useEffect, type ReactNode, type PointerEvent } from 'react';
import { cn } from '@/lib/cn';

const press = { type: 'spring', stiffness: 450, damping: 28, mass: 0.6 } as const;
const magnet = { stiffness: 150, damping: 15, mass: 0.1 };

/* ---------------- MagneticButton ---------------- */
export function MagneticButton({ children, className, strength = 0.35, ...props }:
  { children: ReactNode; className?: string; strength?: number } & React.ComponentProps<'button'>) {
  const ref = useRef<HTMLButtonElement>(null);
  const rect = useRef<DOMRect | null>(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  const sx = useSpring(x, magnet), sy = useSpring(y, magnet);
  const lx = useTransform(sx, (v) => v * 0.45), ly = useTransform(sy, (v) => v * 0.45); // label parallax

  const onEnter = () => { rect.current = ref.current!.getBoundingClientRect(); };     // single read
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || !rect.current) return;
    const r = rect.current;
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => { x.set(0); y.set(0); rect.current = null; };

  return (
    <motion.button ref={ref} style={{ x: sx, y: sy }} transition={press} whileTap={{ scale: 0.96 }}
      onPointerEnter={onEnter} onPointerMove={onMove} onPointerLeave={reset} onBlur={reset}
      className={cn('relative inline-flex min-h-11 items-center justify-center rounded-full px-6 font-medium',
        'bg-neutral-950 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2', className)}
      {...(props as any)}>
      <motion.span style={{ x: lx, y: ly }} className="pointer-events-none">{children}</motion.span>
    </motion.button>
  );
}

/* ---------------- TiltCard with glare ---------------- */
export function TiltCard({ children, className, max = 10 }: { children: ReactNode; className?: string; max?: number }) {
  const rect = useRef<DOMRect | null>(null);
  const px = useMotionValue(0.5), py = useMotionValue(0.5);
  const cfg = { stiffness: 300, damping: 30 };
  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), cfg);
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), cfg);
  const gx = useTransform(px, (v) => `${v * 100}%`), gy = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(500px circle at ${gx} ${gy}, rgb(255 255 255 / 0.22), transparent 45%)`;

  return (
    <motion.div
      onPointerEnter={(e) => { rect.current = e.currentTarget.getBoundingClientRect(); }}
      onPointerMove={(e) => { const r = rect.current; if (!r || e.pointerType !== 'mouse') return;
        px.set((e.clientX - r.left) / r.width); py.set((e.clientY - r.top) / r.height); }}
      onPointerLeave={() => { px.set(0.5); py.set(0.5); }}
      style={{ rotateX, rotateY, transformPerspective: 900, transformStyle: 'preserve-3d' }}
      className={cn('relative rounded-2xl bg-neutral-900 p-8 will-change-transform', className)}>
      <div style={{ transform: 'translateZ(40px)' }}>{children}</div>
      <motion.div aria-hidden style={{ backgroundImage: glare }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] mix-blend-overlay" />
    </motion.div>
  );
}

/* ---------------- Spotlight grid (CSS vars, one listener) ---------------- */
export function SpotlightGrid({ children, className }: { children: ReactNode; className?: string }) {
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    for (const card of e.currentTarget.querySelectorAll<HTMLElement>('[data-spot]')) {
      const r = card.getBoundingClientRect();   // reads batched in one loop, then writes
      card.style.setProperty('--x', `${e.clientX - r.left}px`);
      card.style.setProperty('--y', `${e.clientY - r.top}px`);
    }
  };
  return <div onPointerMove={onMove} className={cn('grid gap-4 sm:grid-cols-3', className)}>{children}</div>;
}
export const SpotCard = ({ children }: { children: ReactNode }) => (
  <div data-spot className="group relative rounded-2xl border border-white/10 bg-neutral-950 p-6
    before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:p-px before:opacity-0
    before:transition-opacity before:duration-300 hover:before:opacity-100
    before:[background:radial-gradient(300px_circle_at_var(--x)_var(--y),rgb(255_255_255/.5),transparent_40%)_border-box]
    before:[mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]">{children}</div>
);

/* ---------------- Animated tabs (layoutId) ---------------- */
export function Tabs({ tabs, active, onChange }: { tabs: string[]; active: string; onChange: (t: string) => void }) {
  return (
    <div role="tablist" className="inline-flex gap-1 rounded-full bg-neutral-100 p-1">
      {tabs.map((t) => (
        <button key={t} role="tab" aria-selected={active === t} onClick={() => onChange(t)}
          className="relative min-h-10 rounded-full px-4 text-sm font-medium text-neutral-600 aria-selected:text-neutral-950">
          {active === t && <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-full bg-white shadow-sm"
            transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }} />}
          <span className="relative">{t}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------------- Toast stack (popLayout) ---------------- */
export function ToastStack({ toasts }: { toasts: { id: string; text: string }[] }) {
  return (
    <ol aria-live="polite" className="fixed bottom-4 right-4 flex w-80 flex-col gap-2">
      <AnimatePresence mode="popLayout" initial={false}>
        {toasts.map((t) => (
          <motion.li key={t.id} layout
            initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, transition: { duration: 0.2, ease: [0.5, 0, 0.75, 0] } }}
            transition={press} className="rounded-xl bg-neutral-950 px-4 py-3 text-sm text-white shadow-lg">
            {t.text}
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}

/* ---------------- Number ticker ---------------- */
export function Ticker({ value, locale = 'de-DE' }: { value: number; locale?: string }) {
  const mv = useMotionValue(0);
  const fmt = new Intl.NumberFormat(locale);
  const text = useTransform(mv, (v) => fmt.format(Math.round(v)));
  useEffect(() => { const c = animate(mv, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1] }); return () => c.stop(); }, [value]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}
