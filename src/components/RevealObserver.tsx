"use client";

import { useEffect } from "react";

const SELECTOR = "[data-reveal], [data-reveal-group]";

/**
 * Scroll-Einblendungen für Elemente mit `data-reveal` (einzeln) oder
 * `data-reveal-group` (Kinder nacheinander, Reihenfolge über `--i`).
 *
 * Die Startzustände setzt erst dieses Skript, und nur für Elemente unterhalb
 * des sichtbaren Bereichs. Ohne JavaScript, beim Vorab-Rendern und bei
 * „Bewegung reduzieren“ bleibt also alles sofort sichtbar.
 */
export default function RevealObserver({ routeKey }: { routeKey: string }) {
  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return undefined;
    }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;

    const attrOf = (el: HTMLElement) =>
      el.hasAttribute("data-reveal-group") ? "revealGroup" : "reveal";

    const observer = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          obs.unobserve(el);
          el.dataset[attrOf(el)] = "visible";
        }
      },
      // Etwas vor dem Rand auslösen, damit auf dem Handy nichts „leer“ hochscrollt
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    const register = () => {
      // Abschnittsüberschriften bekommen automatisch eine weiche Einblendung
      document.querySelectorAll<HTMLElement>("main h2").forEach((h) => {
        if (h.hasAttribute("data-reveal")) return;
        if (h.closest("[data-reveal], [data-reveal-group], [data-no-reveal], [role='dialog']")) return;
        h.setAttribute("data-reveal", "");
        h.setAttribute("data-reveal-style", "heading");
      });
      const cutoff = window.innerHeight * 0.92;
      document.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
        const key = attrOf(el);
        if (el.dataset[key]) return;
        // Schon sichtbar beim Laden: nicht erst verstecken
        if (el.getBoundingClientRect().top < cutoff) {
          el.dataset[key] = "visible";
          return;
        }
        el.dataset[key] = "pending";
        observer.observe(el);
      });
    };

    const raf = window.requestAnimationFrame(register);
    // Nachgeladene Abschnitte (Bewertungen, Formular) später erfassen
    const late = window.setTimeout(register, 1200);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(late);
      observer.disconnect();
    };
  }, [routeKey]);

  return null;
}
