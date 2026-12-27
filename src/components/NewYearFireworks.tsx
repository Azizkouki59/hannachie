"use client";

import { useEffect, useRef } from "react";
import { FIREWORKS_EVENT, type FireworksRequest } from "@/lib/newYear";

/**
 * Silvester-Feuerwerk hinter dem Hero-Inhalt (Canvas 2D, eigener Chunk).
 *
 * - Startet einmal pro Sitzung nach dem Laden der Seite (load + Leerlauf),
 *   damit LCP und die Hero-Animationen nicht warten müssen.
 * - Läuft nur während einer Show; danach steht die Schleife still.
 * - Pausiert außerhalb des Bildes und im Hintergrund-Tab.
 * - Wird bei "Bewegung reduzieren" gar nicht geladen (siehe NewYear.tsx).
 */

type Phase = "countdown" | "celebrate";
type BurstKind = "peony" | "ring" | "willow";

type Rocket = { x: number; y: number; vx: number; vy: number; g: number; palette: readonly string[]; kind: BurstKind };
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  drag: number;
  gravity: number;
  size: number;
  color: string;
  crackle: boolean;
};
type Flash = { x: number; y: number; life: number };
/** Sichtbarer Ausschnitt des Heros in Canvas-Koordinaten. */
type Region = { top: number; bottom: number };
type Launch = { at: number; region: Region; origin?: { x: number; y: number }; flight: number };
type LaunchOptions = { origin?: { x: number; y: number }; front?: boolean; flightFrames?: number };

// Markenfarben: Gold, helles Kobalt, warmes Weiß.
const PALETTES = [
  ["#f2bd4b", "#ffd978", "#fff4d6"],
  ["#9db9f5", "#c9d8ff", "#ffffff"],
  ["#fff4d6", "#f2bd4b", "#9db9f5"],
  ["#ffd978", "#ffffff"],
] as const;
const KINDS: readonly BurstKind[] = ["peony", "ring", "peony", "willow"];

const AUTO_FLIGHT_FRAMES = 66; // Steigzeit einer Rakete bei 60 fps (~1,1 s)
const TAP_FLIGHT_FRAMES = 46; // nach einem Tipp schneller (~0,75 s)
const MAX_DPR = 1.5;
const MAX_PENDING = 14;
const IDLE_FRAMES_BEFORE_STOP = 28;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

type Engine = { launch: (count: number, spacingMs: number, options?: LaunchOptions) => void; dispose: () => void };

function createGlow(): HTMLCanvasElement {
  const size = 64;
  const glow = document.createElement("canvas");
  glow.width = glow.height = size;
  const g = glow.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, "rgba(255,244,214,0.9)");
    grad.addColorStop(0.35, "rgba(242,189,75,0.35)");
    grad.addColorStop(1, "rgba(242,189,75,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return glow;
}

function createEngine(canvas: HTMLCanvasElement): Engine | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const host = canvas.parentElement ?? canvas;
  const glow = createGlow();

  let w = 0;
  let h = 0;
  let visible = true;
  let raf = 0;
  let last = 0;
  let idleFrames = 0;
  const rockets: Rocket[] = [];
  const sparks: Spark[] = [];
  const flashes: Flash[] = [];
  let queue: Launch[] = [];

  // Größe nur hier lesen, nie im Frame.
  const measure = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    w = host.clientWidth;
    h = host.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const halt = () => {
    canvas.classList.remove("is-front");
    cancelAnimationFrame(raf);
    raf = 0;
    rockets.length = 0;
    sparks.length = 0;
    flashes.length = 0;
    queue = [];
    ctx.clearRect(0, 0, w, h);
  };

  const fire = ({ region, origin, flight }: Launch) => {
    const span = region.bottom - region.top;
    let tx: number;
    let ty: number;
    if (origin) {
      // Nach einem Tipp: rund um den Gruß, im sichtbaren Teil.
      tx = clamp(origin.x + rand(-150, 150), 20, w - 20);
      ty = clamp(origin.y - rand(20, 200), region.top + 24, region.bottom - 90);
    } else {
      // Am Desktop steht rechts die Porträtkarte: dort wäre das Feuerwerk verdeckt.
      tx = w * (w >= 1024 ? rand(0.05, 0.55) : rand(0.1, 0.9));
      ty = region.top + span * rand(0.12, 0.4);
    }
    const x0 = clamp(tx + rand(-60, 60), 10, w - 10);
    const y0 = region.bottom + 8;
    const frames = flight * rand(0.9, 1.1);
    const dist = Math.max(40, y0 - ty);
    // Gleichmäßig abbremsen, Scheitelpunkt genau am Ziel.
    rockets.push({
      x: x0,
      y: y0,
      vx: (tx - x0) / frames,
      vy: (-2 * dist) / frames,
      g: (2 * dist) / (frames * frames),
      palette: pick(PALETTES),
      kind: pick(KINDS),
    });
  };

  const explode = (r: Rocket) => {
    const willow = r.kind === "willow";
    const count = Math.round((w < 640 ? 42 : 64) * (r.kind === "ring" ? 0.8 : 1));
    const base = clamp(w / 300, 3, 4.4);
    flashes.push({ x: r.x, y: r.y, life: 1 });
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.08, 0.08);
      const speed =
        r.kind === "ring" ? base * rand(0.92, 1) : willow ? base * rand(0.3, 0.85) : base * Math.sqrt(rand(0.08, 1));
      sparks.push({
        x: r.x,
        y: r.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: willow ? rand(0.0065, 0.009) : rand(0.011, 0.017),
        drag: willow ? 0.955 : 0.972,
        gravity: willow ? 0.028 : 0.045,
        size: willow ? 1.6 : rand(1.6, 2.4),
        color: willow ? "#f2bd4b" : r.palette[i % r.palette.length],
        crackle: !willow && Math.random() < 0.35,
      });
    }
  };

  const frame = (now: number) => {
    const dt = Math.min(3, (now - last) / 16.667 || 1);
    last = now;

    while (queue.length && queue[0].at <= now) fire(queue.shift()!);

    // Vorheriges Bild nur abschwächen: ergibt die Leuchtspuren, Canvas bleibt transparent.
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.74, dt)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    ctx.lineCap = "round";
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "#ffe6a8";
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      const px = r.x;
      const py = r.y;
      r.vy += r.g * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      if (r.vy >= -0.4) {
        explode(r);
        rockets.splice(i, 1);
      }
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      const radius = 30 + (1 - f.life) * 26;
      ctx.globalAlpha = 0.55 * f.life;
      ctx.drawImage(glow, f.x - radius, f.y - radius, radius * 2, radius * 2);
      f.life -= 0.09 * dt;
      if (f.life <= 0) flashes.splice(i, 1);
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      const drag = Math.pow(s.drag, dt);
      s.vx *= drag;
      s.vy = s.vy * drag + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= s.decay * dt;
      if (s.life <= 0) {
        sparks[i] = sparks[sparks.length - 1];
        sparks.pop();
        continue;
      }
      if (s.crackle && s.life < 0.5 && Math.random() < 0.45) continue; // Knistern
      ctx.globalAlpha = Math.min(1, s.life * 1.25) * 0.9;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }

    if (rockets.length || sparks.length || flashes.length || queue.length) {
      idleFrames = 0;
    } else if (++idleFrames > IDLE_FRAMES_BEFORE_STOP) {
      // Show vorbei: Spuren sind ausgeblendet, Schleife anhalten.
      ctx.clearRect(0, 0, w, h);
      canvas.classList.remove("is-front");
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  };

  const launch = (count: number, spacingMs: number, options: LaunchOptions = {}) => {
    if (!visible || document.hidden || w === 0) return;
    if (queue.length + rockets.length >= MAX_PENDING) return;
    // Sichtbarer Teil des Heros: am Handy ist er höher als der Bildschirm
    // und nach einem Tipp oft schon ein Stück nach oben gescrollt.
    const rect = canvas.getBoundingClientRect();
    const top = clamp(-rect.top, 0, h);
    const region = { top, bottom: clamp(window.innerHeight - rect.top, Math.min(top + 220, h), h) };
    const origin = options.origin ? { x: options.origin.x - rect.left, y: options.origin.y - rect.top } : undefined;
    const flight = options.flightFrames ?? AUTO_FLIGHT_FRAMES;
    // Nach einem Tipp vor dem Inhalt, sonst wäre es hinter Karte und Buttons verdeckt.
    if (options.front) canvas.classList.add("is-front");
    const now = performance.now();
    for (let i = 0; i < count; i++) {
      queue.push({ at: now + i * spacingMs + rand(0, spacingMs * 0.45), region, origin, flight });
    }
    queue.sort((a, b) => a.at - b.at);
    if (!raf) {
      last = now;
      idleFrames = 0;
      raf = requestAnimationFrame(frame);
    }
  };

  const ro = new ResizeObserver(measure);
  ro.observe(host);
  measure();

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) halt();
  });
  io.observe(canvas);

  const onVisibility = () => {
    if (document.hidden) halt();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    launch,
    dispose: () => {
      halt();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}

export default function NewYearFireworks({ phase, year }: { phase: Phase; year: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const prevPhaseRef = useRef<Phase | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createEngine(canvas);
    if (!engine) return;
    engineRef.current = engine;
    const onRequest = (event: Event) => {
      const detail = (event as CustomEvent<FireworksRequest>).detail;
      engine.launch(detail?.rockets ?? 3, 220, { origin: detail?.origin, front: true, flightFrames: TAP_FLIGHT_FRAMES });
    };
    window.addEventListener(FIREWORKS_EVENT, onRequest);
    return () => {
      window.removeEventListener(FIREWORKS_EVENT, onRequest);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const key = `hannachi:fireworks:${year}:${phase}`;
    const markSeen = () => {
      try {
        sessionStorage.setItem(key, "1");
      } catch {
        /* Speicher gesperrt: dann eben bei jedem Besuch */
      }
    };

    // Seite war um Mitternacht offen: das große Feuerwerk.
    const isMidnight = prevPhaseRef.current === "countdown" && phase === "celebrate";
    prevPhaseRef.current = phase;
    if (isMidnight) {
      markSeen();
      engine.launch(14, 330);
      return;
    }

    let seen = false;
    try {
      seen = sessionStorage.getItem(key) === "1";
    } catch {
      /* ignore */
    }
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (seen || saveData) return;

    let cancelled = false;
    let idleId = 0;
    let timer = 0;
    const start = () => {
      if (cancelled) return;
      // Nach den Einstiegsanimationen des Heros.
      timer = window.setTimeout(() => {
        if (cancelled) return;
        markSeen();
        engine.launch(7, 420);
      }, 900);
    };
    const afterLoad = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(start, { timeout: 1500 });
      } else {
        timer = window.setTimeout(start, 300);
      }
    };
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", afterLoad);
      if (idleId && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timer);
    };
  }, [phase, year]);

  return <canvas ref={canvasRef} aria-hidden="true" className="new-year-fireworks" />;
}
