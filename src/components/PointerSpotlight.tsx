import { useEffect } from "react";

/**
 * Ein einziger Listener für alle Karten mit `data-spotlight`: schreibt die
 * Zeigerposition als --x/--y auf die Karte unter dem Zeiger, gebündelt in
 * einem Frame. Das Licht am Rand zeichnet CSS (index.css). Nur bei Maus
 * und Trackpad aktiv.
 */
export default function PointerSpotlight() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return undefined;

    let target: HTMLElement | null = null;
    let rect: DOMRect | null = null;
    let lastX = 0;
    let lastY = 0;
    let raf = 0;

    const write = () => {
      raf = 0;
      if (!target) return;
      rect ??= target.getBoundingClientRect();
      target.style.setProperty("--x", `${lastX - rect.left}px`);
      target.style.setProperty("--y", `${lastY - rect.top}px`);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-spotlight]") ?? null;
      if (el !== target) {
        target = el;
        rect = null;
      }
      if (!target) return;
      lastX = e.clientX;
      lastY = e.clientY;
      if (!raf) raf = requestAnimationFrame(write);
    };
    // Beim Scrollen wandert die Karte: Rechteck beim nächsten Frame neu lesen.
    const onScroll = () => {
      rect = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return null;
}
