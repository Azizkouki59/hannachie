// physics-sync.ts: Matter.js bodies driving DOM elements. Fixed timestep and interpolation.
import Matter from 'matter-js';
import gsap from 'gsap';

const { Engine, Bodies, Composite, Mouse, MouseConstraint, Body } = Matter;
const STEP = 1000 / 60;

type Item = { el: HTMLElement; body: Matter.Body; w: number; h: number; prev: { x: number; y: number; a: number } };

export function createDomPhysics(container: HTMLElement, selector = '[data-physics]') {
  const engine = Engine.create({ enableSleeping: true, gravity: { x: 0, y: 1, scale: 0.001 } });
  const cr = container.getBoundingClientRect();
  const W = cr.width, H = cr.height, T = 200; // wall thickness

  const walls = [
    Bodies.rectangle(W / 2, H + T / 2, W + T * 2, T, { isStatic: true }),
    Bodies.rectangle(-T / 2, H / 2, T, H * 3, { isStatic: true }),
    Bodies.rectangle(W + T / 2, H / 2, T, H * 3, { isStatic: true }),
  ];

  // Batched reads first.
  const els = [...container.querySelectorAll<HTMLElement>(selector)];
  const rects = els.map((el) => el.getBoundingClientRect());
  const items: Item[] = els.map((el, i) => {
    const r = rects[i];
    const radius = parseFloat(getComputedStyle(el).borderRadius) || 0;
    const x = r.left - cr.left + r.width / 2, y = -r.height - Math.random() * H * 0.8; // spawn above
    const body = Bodies.rectangle(x, y, r.width, r.height, {
      chamfer: { radius: Math.min(radius, r.height / 2) }, restitution: 0.3, friction: 0.4, frictionAir: 0.015,
      angle: (Math.random() - 0.5) * 0.6,
    });
    // Then the writes.
    Object.assign(el.style, { position: 'absolute', left: '0', top: '0', willChange: 'transform' });
    return { el, body, w: r.width, h: r.height, prev: { x, y, a: body.angle } };
  });
  Composite.add(engine.world, [...walls, ...items.map((i) => i.body)]);

  const mouse = Mouse.create(container);
  (mouse.element as HTMLElement).removeEventListener('wheel', (mouse as any).mousewheel); // keep page scroll
  const mc = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } });
  Composite.add(engine.world, mc);

  let acc = 0, running = false;
  const tick = (_t: number, dtMs: number) => {
    acc += Math.min(dtMs, 100);
    let steps = 0;
    while (acc >= STEP && steps < 4) {
      for (const it of items) it.prev = { x: it.body.position.x, y: it.body.position.y, a: it.body.angle };
      Engine.update(engine, STEP); acc -= STEP; steps++;
    }
    const alpha = acc / STEP;                       // interpolate between the last two states
    let allAsleep = true;
    for (const it of items) {
      const b = it.body; if (!b.isSleeping) allAsleep = false;
      const x = it.prev.x + (b.position.x - it.prev.x) * alpha;
      const y = it.prev.y + (b.position.y - it.prev.y) * alpha;
      const a = it.prev.a + (b.angle - it.prev.a) * alpha;
      it.el.style.transform = `translate3d(${x - it.w / 2}px, ${y - it.h / 2}px, 0) rotate(${a}rad)`;
    }
    if (allAsleep && !mc.body) pause();
  };
  const play = () => { if (!running) { running = true; gsap.ticker.add(tick); } };
  const pause = () => { running = false; gsap.ticker.remove(tick); };
  Matter.Events.on(mc, 'startdrag', play);          // wake on interaction

  const kick = (strength = 0.05) => { items.forEach((it) => { Matter.Sleeping.set(it.body, false);
    Body.applyForce(it.body, it.body.position, { x: (Math.random() - 0.5) * strength, y: -strength }); }); play(); };

  return { play, pause, kick, destroy() { pause(); Composite.clear(engine.world, false); Engine.clear(engine);
    Mouse.clearSourceEvents(mouse); items.forEach((i) => (i.el.style.transform = '')); } };
}
// Usage: ScrollTrigger.create({ trigger: container, start: 'top 70%', once: true, onEnter: () => physics.play() });
// Reduced motion: don't create it at all; lay the pills out statically with CSS flex-wrap.
