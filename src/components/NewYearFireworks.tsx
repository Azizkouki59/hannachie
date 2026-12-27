"use client";

import { useEffect, useRef } from "react";
import SantaSleigh from "@/components/SantaSleigh";
import { createSynth } from "@/components/newYearSound";
import { armAudio } from "@/lib/fireworksSound";
import { FIREWORKS_EVENT, type FireworksRequest } from "@/lib/newYear";

/**
 * Silvester-Show im Hero (Canvas 2D + Schlitten als SVG, eigener Chunk).
 *
 * Ablauf der großen Show (rund 10 s): Raketen, dann fliegt der Schlitten
 * mit Goldstaub vorbei, Finale und zum Schluss die Jahreszahl aus Funken.
 *
 * - Startet einmal pro Sitzung nach dem Laden der Seite (load + Leerlauf),
 *   damit LCP und die Hero-Animationen nicht warten müssen.
 *   Mit Ton, sobald der Browser ihn erlaubt (meist ab der ersten Berührung).
 * - Ein Tipp auf den Gruß startet Raketen und Schlitten noch einmal, ohne Ton.
 * - Läuft nur während einer Show; danach steht die Schleife still.
 * - Endet außerhalb des Bildes und im Hintergrund-Tab.
 * - Wird bei "Bewegung reduzieren" gar nicht geladen (siehe NewYear.tsx).
 */

type Phase = "countdown" | "celebrate";
type ShowKind = "auto" | "tap" | "midnight";
type BurstKind = "peony" | "ring" | "willow" | "double" | "crossette";
type Point = { x: number; y: number };
/** Sichtbarer Ausschnitt des Heros in Canvas-Koordinaten. */
type Region = { top: number; bottom: number };

type Rocket = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  palette: readonly string[];
  kind: BurstKind;
  sound: boolean;
};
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
  split: boolean;
};
type YearSpark = { sx: number; sy: number; tx: number; ty: number; born: number; color: string; phase: number };
type Flash = { x: number; y: number; life: number; size: number };
type Flight = {
  start: number;
  duration: number;
  /** Schellen stehen noch aus (Ton evtl. erst während des Flugs erlaubt). */
  bellsDue: boolean;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  top: number;
  arc: number;
  width: number;
  height: number;
};
type Cue = { at: number; run: (now: number) => void };
type ShowOptions = { year: number; origin?: Point; sound?: boolean };
type Stage = { canvas: HTMLCanvasElement; veil: HTMLElement; santa: HTMLElement };
/** show() meldet, ob die Show wirklich begonnen hat. */
type Engine = { show: (kind: ShowKind, options: ShowOptions) => boolean; dispose: () => void };

// Markenfarben: Gold, helles Kobalt, warmes Weiß.
const PALETTES = [
  ["#f2bd4b", "#ffd978", "#fff4d6"],
  ["#9db9f5", "#c9d8ff", "#ffffff"],
  ["#fff4d6", "#f2bd4b", "#9db9f5"],
  ["#ffd978", "#ffffff"],
] as const;
const YEAR_COLORS = ["#ffd978", "#f2bd4b", "#ffd978", "#fff4d6"] as const;
const DUST_COLORS = ["#ffd978", "#f2bd4b", "#f2bd4b"] as const;
const KINDS: readonly BurstKind[] = ["peony", "double", "willow", "peony", "crossette", "ring"];

const AUTO_FLIGHT_FRAMES = 62; // Steigzeit einer Rakete bei 60 fps (~1 s)
const TAP_FLIGHT_FRAMES = 44; // nach einem Tipp schneller
const MAX_SPARKS = 1500;
const MAX_WAITING = 12; // Schutz gegen Dauertippen
const MAX_DPR = 1.5;
const IDLE_FRAMES_BEFORE_STOP = 28;

const YEAR_ASSEMBLE_MS = 900;
const AUTO_SHOW_MS = 12000; // danach wird auf keine Berührung mehr gewartet
const YEAR_RELEASE_MS = 2800;

// Bezugspunkte in der Schlitten-Zeichnung (viewBox 360 × 110).
const SLEIGH_VIEW = { width: 360, height: 110 };
const RUNNER_END: Point = { x: 14, y: 89 };
const HOOVES: Point = { x: 220, y: 72 };

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function createGlow(): HTMLCanvasElement {
  const size = 96;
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

function createEngine({ canvas, veil, santa }: Stage): Engine | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const host = canvas.parentElement ?? canvas;
  const glow = createGlow();
  const synth = createSynth();

  let w = 0;
  let h = 0;
  let visible = true;
  let raf = 0;
  let last = 0;
  let idleFrames = 0;
  let flight: Flight | null = null;
  let cues: Cue[] = [];
  const rockets: Rocket[] = [];
  const sparks: Spark[] = [];
  const yearSparks: YearSpark[] = [];
  const flashes: Flash[] = [];

  const panOf = (x: number) => (w ? (x / w) * 2 - 1 : 0);

  const addSpark = (spark: Spark) => {
    if (sparks.length < MAX_SPARKS) sparks.push(spark);
  };

  const measure = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    w = host.clientWidth;
    h = host.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const landSanta = () => {
    flight = null;
    santa.classList.remove("is-flying");
    santa.style.transform = "";
  };

  const halt = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    cues = [];
    rockets.length = 0;
    sparks.length = 0;
    yearSparks.length = 0;
    flashes.length = 0;
    if (flight) landSanta();
    veil.classList.remove("is-on");
    ctx.clearRect(0, 0, w, h);
    synth.silence();
  };

  /* ── Raketen ─────────────────────────────────────────────────────── */

  const fire = (region: Region, flightFrames: number, sound: boolean, origin?: Point) => {
    let tx: number;
    let ty: number;
    if (origin) {
      // Nach einem Tipp: rund um den Gruß, im sichtbaren Teil.
      tx = clamp(origin.x + rand(-170, 170), 20, w - 20);
      ty = clamp(origin.y - rand(20, 210), region.top + 40, region.bottom - 90);
    } else {
      tx = w * rand(0.08, 0.92);
      ty = region.top + (region.bottom - region.top) * rand(0.1, 0.42);
    }
    const x0 = clamp(tx + rand(-70, 70), 10, w - 10);
    const y0 = region.bottom + 8;
    const frames = flightFrames * rand(0.9, 1.1);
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
      sound,
    });
    if (sound) synth.whoosh(panOf(x0));
  };

  const burst = (x: number, y: number, kind: BurstKind, palette: readonly string[]) => {
    const willow = kind === "willow";
    const small = w < 640;
    const count = kind === "crossette" ? (small ? 14 : 20) : small ? 54 : 88;
    const base = clamp(w / 260, 3.5, 5.6);
    flashes.push({ x, y, life: 1, size: 1 });
    for (let i = 0; i < count; i++) {
      const inner = kind === "double" && i % 3 === 0;
      const angle = (i / count) * Math.PI * 2 + rand(-0.06, 0.06);
      let speed = base * Math.sqrt(rand(0.08, 1));
      if (kind === "ring" || kind === "crossette") speed = base * rand(0.9, 1);
      else if (kind === "double") speed = base * (inner ? rand(0.42, 0.5) : rand(0.94, 1));
      else if (willow) speed = base * rand(0.3, 0.9);
      addSpark({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: willow ? rand(0.006, 0.0085) : rand(0.0105, 0.016),
        drag: willow ? 0.957 : 0.972,
        gravity: willow ? 0.03 : 0.045,
        size: willow ? 1.8 : rand(1.8, 2.7),
        color: willow ? "#f2bd4b" : kind === "double" ? palette[inner ? 1 : 0] : palette[i % palette.length],
        crackle: !willow && kind !== "crossette" && Math.random() < 0.35,
        split: kind === "crossette",
      });
    }
  };

  /** Kreuzrakete: jeder Funke teilt sich unterwegs in vier. */
  const splitSpark = (s: Spark) => {
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + 0.4;
      addSpark({
        ...s,
        vx: s.vx * 0.3 + Math.cos(angle) * 1.7,
        vy: s.vy * 0.3 + Math.sin(angle) * 1.7,
        life: 0.75,
        decay: rand(0.014, 0.02),
        size: 1.8,
        crackle: true,
        split: false,
      });
    }
  };

  /* ── Schlitten ───────────────────────────────────────────────────── */

  const startFlight = (now: number, region: Region, size: { width: number; height: number }, sound: boolean) => {
    if (flight) return;
    const span = region.bottom - region.top;
    const duration = clamp((w + size.width) / (w < 640 ? 0.115 : 0.235), 4800, 7400);
    flight = {
      start: now,
      duration,
      bellsDue: sound,
      x0: -size.width - 12,
      x1: w + 12,
      y0: region.top + span * 0.4,
      y1: region.top + Math.max(6, span * 0.03),
      top: region.top,
      arc: span * (w < 1024 ? 0.06 : 0.1),
      ...size,
    };
    santa.classList.add("is-flying");
  };

  const stepFlight = (now: number, dt: number) => {
    if (!flight) return;
    const f = flight;
    const t = (now - f.start) / f.duration;
    if (t >= 1) {
      landSanta();
      return;
    }
    const remaining = f.duration - (now - f.start);
    if (f.bellsDue && remaining > 1500) f.bellsDue = !synth.bells(remaining, -0.9 + 1.8 * t, 0.9);
    const x = f.x0 + (f.x1 - f.x0) * t;
    const y = Math.max(f.top + 4, f.y0 + (f.y1 - f.y0) * t - f.arc * Math.sin(Math.PI * t));
    const slope = f.y1 - f.y0 - f.arc * Math.PI * Math.cos(Math.PI * t);
    // Die Zeichnung steigt schon an, deshalb nur ein Teil der Bahnneigung.
    const angle = Math.atan2(slope, f.x1 - f.x0) * 0.5;
    santa.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${angle.toFixed(4)}rad)`;

    // Punkt der Zeichnung → Canvas (Drehung um die Mitte des Elements).
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const toCanvas = (p: Point): Point => {
      const lx = (p.x / SLEIGH_VIEW.width - 0.5) * f.width;
      const ly = (p.y / SLEIGH_VIEW.height - 0.5) * f.height;
      return { x: x + f.width / 2 + lx * cos - ly * sin, y: y + f.height / 2 + lx * sin + ly * cos };
    };
    const dust = (from: Point, spreadX: number, speed: number) =>
      addSpark({
        x: from.x + rand(-spreadX, spreadX),
        y: from.y + rand(-3, 3),
        vx: -rand(0.2, speed),
        vy: rand(-0.35, 0.5),
        life: 1,
        decay: rand(0.008, 0.016),
        drag: 0.97,
        gravity: 0.012,
        size: rand(1.3, 2.5),
        color: pick(DUST_COLORS),
        crackle: true,
        split: false,
      });
    const runner = toCanvas(RUNNER_END);
    const amount = Math.max(1, Math.round((w < 640 ? 3 : 5) * dt));
    for (let i = 0; i < amount; i++) dust(runner, 5, 1.3);
    if (Math.random() < 0.5 * dt) dust(toCanvas(HOOVES), f.width * 0.24, 0.7);
  };

  /* ── Jahreszahl aus Funken ───────────────────────────────────────── */

  /** Zielpunkte aus der gerenderten Zahl lesen (einmal, vor der Show). */
  const planYear = (heroRect: DOMRect, region: Region, year: number) => {
    const heading = host.querySelector<HTMLElement>("#hero-heading");
    const headingRect = heading?.getBoundingClientRect();
    const family = heading ? getComputedStyle(heading).fontFamily : "system-ui, sans-serif";
    const gap = headingRect ? headingRect.top - heroRect.top - region.top : 0;

    // Desktop: im freien Himmel über der Überschrift. Handy: groß in der Mitte,
    // der Text dahinter tritt solange zurück, damit die Zahl lesbar ist.
    const inSky = Boolean(headingRect) && gap >= 120;
    const fontSize = inSky ? Math.min(gap * 0.72, 160) : Math.min(w * 0.36, 180);
    const font = `800 ${Math.round(fontSize)}px ${family}`;
    const sheet = document.createElement("canvas");
    const g = sheet.getContext("2d", { willReadFrequently: true });
    if (!g) return null;
    g.font = font;
    sheet.width = Math.ceil(g.measureText(String(year)).width) + 8;
    sheet.height = Math.ceil(fontSize * 1.1);
    g.font = font; // Größenänderung setzt den Kontext zurück
    g.textBaseline = "middle";
    g.fillText(String(year), 4, sheet.height / 2);

    const centerX = inSky && headingRect ? headingRect.left - heroRect.left + sheet.width / 2 : w / 2;
    // Am Handy über dem Textblock, die Anruf- und WhatsApp-Knöpfe bleiben frei.
    const callButton = host.querySelector<HTMLElement>('a[href^="tel:"]')?.getBoundingClientRect();
    const span = region.bottom - region.top;
    const copyHeight = callButton ? callButton.top - heroRect.top - region.top : 0;
    const veilHeight = copyHeight > fontSize ? Math.min(copyHeight, span) : span * 0.55;
    const centerY = region.top + (inSky ? gap : veilHeight) / 2;
    const { data } = g.getImageData(0, 0, sheet.width, sheet.height);
    const step = Math.max(4, Math.round(fontSize / 28));
    const points: Point[] = [];
    for (let py = 0; py < sheet.height; py += step) {
      for (let px = 0; px < sheet.width; px += step) {
        if (data[(py * sheet.width + px) * 4 + 3] > 140) {
          points.push({
            x: centerX - sheet.width / 2 + px + rand(-0.9, 0.9),
            y: centerY - sheet.height / 2 + py + rand(-0.9, 0.9),
          });
        }
      }
    }
    const veilArea = inSky ? null : { top: region.top, height: veilHeight };
    return { x: centerX, y: centerY, points, veilArea };
  };

  const burstYear = (now: number, plan: NonNullable<ReturnType<typeof planYear>>, sound: boolean) => {
    flashes.push({ x: plan.x, y: plan.y, life: 1, size: 3 });
    if (plan.veilArea) {
      veil.style.top = `${plan.veilArea.top}px`;
      veil.style.height = `${plan.veilArea.height}px`;
      veil.classList.add("is-on");
      cues.push({ at: now + YEAR_RELEASE_MS, run: () => veil.classList.remove("is-on") });
      cues.sort((a, b) => a.at - b.at);
    }
    burst(plan.x, plan.y, "ring", PALETTES[0]);
    for (const p of plan.points) {
      yearSparks.push({
        sx: plan.x + rand(-6, 6),
        sy: plan.y + rand(-6, 6),
        tx: p.x,
        ty: p.y,
        born: now + rand(0, 160),
        color: pick(YEAR_COLORS),
        phase: rand(0, Math.PI * 2),
      });
    }
    if (sound) synth.boom(panOf(plan.x), 1.3);
  };

  /* ── Bildschleife ────────────────────────────────────────────────── */

  const frame = (now: number) => {
    const dt = clamp((now - last) / 16.667, 0.2, 3);
    last = now;

    while (cues.length && cues[0].at <= now) cues.shift()!.run(now);

    // Vorheriges Bild nur abschwächen: ergibt die Leuchtspuren, Canvas bleibt transparent.
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.76, dt)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    stepFlight(now, dt);

    ctx.lineCap = "round";
    ctx.lineWidth = 2;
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
        burst(r.x, r.y, r.kind, r.palette);
        if (r.sound) synth.boom(panOf(r.x), rand(0.6, 1));
        rockets.splice(i, 1);
      }
    }

    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      const radius = (46 + (1 - f.life) * 40) * f.size;
      ctx.globalAlpha = 0.6 * f.life;
      ctx.drawImage(glow, f.x - radius, f.y - radius, radius * 2, radius * 2);
      f.life -= 0.08 * dt;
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
      const splitting = s.split && s.life < 0.6;
      if (splitting) splitSpark(s);
      if (splitting || s.life <= 0) {
        sparks[i] = sparks[sparks.length - 1];
        sparks.pop();
        continue;
      }
      if (s.crackle && s.life < 0.55 && Math.random() < 0.45) continue; // Knistern
      ctx.globalAlpha = Math.min(1, s.life * 1.3) * 0.95;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }

    const yearSize = w < 640 ? 2.6 : 3;
    for (let i = yearSparks.length - 1; i >= 0; i--) {
      const s = yearSparks[i];
      const age = now - s.born;
      if (age < 0) continue;
      if (age > YEAR_RELEASE_MS) {
        addSpark({
          x: s.tx,
          y: s.ty,
          vx: rand(-0.5, 0.5),
          vy: rand(-0.6, 0.2),
          life: 0.9,
          decay: rand(0.011, 0.019),
          drag: 0.975,
          gravity: 0.035,
          size: yearSize * 0.8,
          color: s.color,
          crackle: true,
          split: false,
        });
        yearSparks[i] = yearSparks[yearSparks.length - 1];
        yearSparks.pop();
        continue;
      }
      const k = age < YEAR_ASSEMBLE_MS ? 1 - Math.pow(1 - age / YEAR_ASSEMBLE_MS, 4) : 1;
      ctx.globalAlpha = k < 1 ? 0.95 : 0.78 + 0.22 * Math.sin(age * 0.011 + s.phase);
      ctx.fillStyle = s.color;
      ctx.fillRect(
        s.sx + (s.tx - s.sx) * k - yearSize / 2,
        s.sy + (s.ty - s.sy) * k - yearSize / 2,
        yearSize,
        yearSize
      );
      if (k === 1 && i % 5 === 0) {
        ctx.globalAlpha = 0.07;
        ctx.drawImage(glow, s.tx - 15, s.ty - 15, 30, 30);
      }
    }

    if (cues.length || rockets.length || sparks.length || yearSparks.length || flashes.length || flight) {
      idleFrames = 0;
    } else if (++idleFrames > IDLE_FRAMES_BEFORE_STOP) {
      // Show vorbei: Spuren sind ausgeblendet, Schleife anhalten.
      ctx.clearRect(0, 0, w, h);
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  };

  /* ── Regie ───────────────────────────────────────────────────────── */

  const show = (kind: ShowKind, { year, origin: tapPoint, sound = false }: ShowOptions) => {
    if (!visible || document.hidden || w === 0) return false;
    if (cues.length + rockets.length > MAX_WAITING) return false;

    // Alle Layout-Werte einmal vor der Show lesen, nie im Bild.
    const rect = canvas.getBoundingClientRect();
    const size = { width: santa.offsetWidth, height: santa.offsetHeight };
    const top = clamp(-rect.top, 0, h);
    const region = { top, bottom: clamp(window.innerHeight - rect.top, Math.min(top + 220, h), h) };
    const origin = tapPoint ? { x: tapPoint.x - rect.left, y: tapPoint.y - rect.top } : undefined;
    const start = performance.now();
    const cue = (afterMs: number, run: Cue["run"]) => cues.push({ at: start + afterMs, run });
    const volley = (afterMs: number, count: number, spacing: number, frames: number) => {
      for (let i = 0; i < count; i++) {
        cue(afterMs + i * spacing + rand(0, spacing * 0.45), () => fire(region, frames, sound, origin));
      }
    };
    const sleigh = (afterMs: number) => cue(afterMs, (now) => startFlight(now, region, size, sound));
    const finale = (afterMs: number) => {
      const plan = planYear(rect, region, year);
      if (plan) cue(afterMs, (now) => burstYear(now, plan, sound));
    };

    if (kind === "tap") {
      volley(0, 6, 200, TAP_FLIGHT_FRAMES);
      sleigh(350);
      volley(2300, 4, 420, TAP_FLIGHT_FRAMES);
    } else if (kind === "auto") {
      volley(0, 5, 330, AUTO_FLIGHT_FRAMES);
      sleigh(1300);
      volley(2600, 4, 620, AUTO_FLIGHT_FRAMES);
      volley(5600, 4, 90, AUTO_FLIGHT_FRAMES);
      finale(7100);
    } else {
      volley(0, 10, 260, AUTO_FLIGHT_FRAMES);
      sleigh(1300);
      volley(3400, 6, 420, AUTO_FLIGHT_FRAMES);
      volley(6200, 6, 80, AUTO_FLIGHT_FRAMES);
      finale(7700);
    }
    cues.sort((a, b) => a.at - b.at);
    if (!raf) {
      last = start;
      idleFrames = 0;
      raf = requestAnimationFrame(frame);
    }
    return true;
  };

  const ro = new ResizeObserver(measure);
  ro.observe(host);
  measure();

  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible && raf) halt();
  });
  io.observe(canvas);

  const onVisibility = () => {
    if (document.hidden && raf) halt();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    show,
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
  const veilRef = useRef<HTMLDivElement>(null);
  const santaRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const prevPhaseRef = useRef<Phase | null>(null);
  const yearRef = useRef(year);

  useEffect(() => {
    yearRef.current = year;
  }, [year]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const veil = veilRef.current;
    const santa = santaRef.current;
    if (!canvas || !veil || !santa) return;
    const engine = createEngine({ canvas, veil, santa });
    if (!engine) return;
    engineRef.current = engine;
    const onRequest = (event: Event) => {
      const detail = (event as CustomEvent<FireworksRequest>).detail;
      engine.show("tap", { year: yearRef.current, origin: detail?.origin });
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

    // Seite war um Mitternacht offen: das große Feuerwerk. Mit Ton nur,
    // wenn der Besucher ihn vorher durch einen Tipp freigeschaltet hat.
    const isMidnight = prevPhaseRef.current === "countdown" && phase === "celebrate";
    prevPhaseRef.current = phase;
    if (isMidnight) {
      if (engine.show("midnight", { year })) markSeen();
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

    // Schon jetzt auf Berührungen achten: oft kommt eine (Cookie-Hinweis) vor der Show.
    const disarmAudio = armAudio();
    let cancelled = false;
    let idleId = 0;
    let timer = 0;
    const start = () => {
      if (cancelled) return;
      // Im Hintergrund geöffneter Tab (am Handy häufig): erst beim Ansehen starten.
      if (document.hidden) {
        document.addEventListener("visibilitychange", start, { once: true });
        return;
      }
      // Nach den Einstiegsanimationen des Heros.
      timer = window.setTimeout(() => {
        if (!cancelled && engine.show("auto", { year, sound: true })) markSeen();
        timer = window.setTimeout(disarmAudio, AUTO_SHOW_MS);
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
      disarmAudio();
      window.removeEventListener("load", afterLoad);
      document.removeEventListener("visibilitychange", start);
      if (idleId && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      window.clearTimeout(timer);
    };
  }, [phase, year]);

  return (
    <>
      <div ref={veilRef} aria-hidden="true" className="ny-veil" />
      <canvas ref={canvasRef} aria-hidden="true" className="new-year-fireworks" />
      <SantaSleigh ref={santaRef} />
    </>
  );
}
