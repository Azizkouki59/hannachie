"use client";

import { lazy, Suspense, useEffect, useState, type MouseEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { triggerHapticFeedback } from "@/lib/haptics";
import { FIREWORKS_EVENT, getNewYearPhase, msUntilNextMidnight, type FireworksRequest, type NewYearPhase } from "@/lib/newYear";

/*
 * Silvester / Neujahr: Gruß, Feuerwerk und Schlitten, nur vom 26.12. bis 6.1.
 * Alles hängt vom Datum im Browser ab und erscheint erst nach dem Laden,
 * an Stellen ohne Layout-Verschiebung (Karte, Leiste mit fester Höhe).
 * Außerhalb des Zeitraums wird der Feuerwerk-Code gar nicht geladen.
 */

const NewYearFireworks = lazy(() => import("@/components/NewYearFireworks"));

/** Aktuelle Phase; springt um Mitternacht selbst um (z. B. 31.12. → 1.1.). */
export function useNewYearPhase(): NewYearPhase | null {
  const [phase, setPhase] = useState<NewYearPhase | null>(null);
  useEffect(() => {
    let timer = 0;
    const update = () => {
      const now = new Date();
      setPhase(getNewYearPhase(now));
      timer = window.setTimeout(update, msUntilNextMidnight(now) + 500);
    };
    update();
    return () => window.clearTimeout(timer);
  }, []);
  return phase;
}

/** Feuerwerk und Schlitten im Hero, vor dem Inhalt, ohne Klicks abzufangen. */
export function NewYearHeroLayer() {
  const ny = useNewYearPhase();
  const reduceMotion = useReducedMotion();
  if (!ny || reduceMotion !== false) return null;
  return (
    <Suspense fallback={null}>
      <NewYearFireworks phase={ny.phase} year={ny.year} />
    </Suspense>
  );
}

/** Gruß auf der Porträtkarte. Ein Tipp startet Feuerwerk und Schlitten noch einmal, ohne Ton. */
export function NewYearChip({ className = "" }: { className?: string }) {
  const ny = useNewYearPhase();
  const reduceMotion = useReducedMotion();
  if (!ny) return null;

  const content = (
    <>
      <Sparkles size={15} aria-hidden="true" className="new-year-chip-icon shrink-0 text-gold" />
      <span>{ny.greeting}</span>
    </>
  );

  if (reduceMotion !== false) {
    return <p className={`new-year-chip ${className}`}>{content}</p>;
  }

  const startShow = (event: MouseEvent<HTMLButtonElement>) => {
    triggerHapticFeedback(35);
    const rect = event.currentTarget.getBoundingClientRect();
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    window.dispatchEvent(new CustomEvent<FireworksRequest>(FIREWORKS_EVENT, { detail: { origin } }));
  };

  return (
    <button
      type="button"
      aria-label={`${ny.greeting} Feuerwerk starten`}
      data-testid="new-year-chip"
      onClick={startShow}
      className={`new-year-chip ${className}`}
    >
      {content}
    </button>
  );
}

/** Gruß in der Leiste ganz oben (ab Tablet-Breite, am Handy fehlt der Platz). */
export function NewYearBandGreeting() {
  const ny = useNewYearPhase();
  if (!ny) return null;
  return (
    <p className="hidden md:flex shrink-0 items-center gap-1.5 pr-3 text-[13.5px] font-semibold text-gold">
      <Sparkles size={14} aria-hidden="true" className="shrink-0" />
      {ny.greeting}
    </p>
  );
}
