import { useEffect, useRef, type ReactNode, type PointerEvent } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";

/**
 * Leichte 3D-Neigung mit Lichtreflex, nur für Maus und Trackpad.
 * Motion Values statt React-State: Zeigerbewegungen lösen kein Re-Render aus.
 * Das Rechteck wird einmal pro Hover gelesen, die Bewegung rechnet nur.
 * Auf Touch-Geräten und bei "Bewegung reduzieren" bleibt die Karte ruhig.
 */
const TILT_SPRING = { stiffness: 300, damping: 30 };
const GLARE_SPRING = { stiffness: 200, damping: 28 };

export default function TiltCard({
  children,
  className = "",
  maxTilt = 5,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const reduceMotion = useReducedMotion();
  const enabledRef = useRef(false);
  const rectRef = useRef<DOMRect | null>(null);

  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, TILT_SPRING);
  const rotateY = useSpring(ry, TILT_SPRING);
  const gx = useMotionValue(50);
  const gy = useMotionValue(30);
  const glareTarget = useMotionValue(0);
  const glareOpacity = useSpring(glareTarget, GLARE_SPRING);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${gx}% ${gy}%, rgba(255,255,255,0.22), transparent 60%)`;

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => {
      enabledRef.current = mq.matches && !reduceMotion;
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [reduceMotion]);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!enabledRef.current || e.pointerType === "touch") return;
    // Rechteck einmal pro Hover lesen (beim ersten Move), danach nur rechnen.
    let rect = rectRef.current;
    if (!rect) {
      rect = e.currentTarget.getBoundingClientRect();
      rectRef.current = rect;
      glareTarget.set(1);
    }
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    ry.set((px - 0.5) * 2 * maxTilt);
    rx.set(-(py - 0.5) * 2 * maxTilt);
    gx.set(px * 100);
    gy.set(py * 100);
  };
  const onPointerLeave = () => {
    rectRef.current = null;
    rx.set(0);
    ry.set(0);
    glareTarget.set(0);
  };

  return (
    <motion.div
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      className={`relative ${className}`}
    >
      {children}
      <motion.div
        aria-hidden="true"
        style={{ backgroundImage: glare, opacity: glareOpacity }}
        className="pointer-events-none absolute inset-0 rounded-[10px] mix-blend-overlay"
      />
    </motion.div>
  );
}
