"use client";

import { lazy, Suspense, useEffect, useState, type MouseEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { Sparkles, Volume2, VolumeX } from "lucide-react";
import { isSoundOn, setSoundOn, unlockAudio } from "@/lib/fireworksSound";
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

/**
 * Gruß auf der Porträtkarte. Ein Tipp startet Feuerwerk und Schlitten mit
 * Ton (Browser erlauben Ton nur nach einem Tipp); der Lautsprecher daneben
 * schaltet ihn stumm und merkt sich das.
 */
export function NewYearChip({ className = "" }: { className?: string }) {
  const ny = useNewYearPhase();
  const reduceMotion = useReducedMotion();
  const [soundOn, setSoundState] = useState(true);
  useEffect(() => setSoundState(isSoundOn()), []);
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
    if (soundOn) unlockAudio();
    const rect = event.currentTarget.getBoundingClientRect();
    const origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    window.dispatchEvent(new CustomEvent<FireworksRequest>(FIREWORKS_EVENT, { detail: { origin, sound: soundOn } }));
  };

  const toggleSound = () => {
    triggerHapticFeedback(20);
    if (!soundOn) unlockAudio();
    setSoundOn(!soundOn);
    setSoundState(!soundOn);
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        aria-label={`${ny.greeting} Feuerwerk starten`}
        data-testid="new-year-chip"
        onClick={startShow}
        className="new-year-chip"
      >
        {content}
      </button>
      <button
        type="button"
        aria-label="Ton zum Feuerwerk"
        aria-pressed={soundOn}
        title={soundOn ? "Ton ausschalten" : "Ton einschalten"}
        data-testid="new-year-sound"
        onClick={toggleSound}
        className="new-year-chip new-year-sound"
      >
        {soundOn ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
      </button>
    </div>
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
