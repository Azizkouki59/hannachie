"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { business, yearsOfExperience } from "@/data/site";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";

/**
 * Hannachis Stärken direkt unter dem Hero: Google-Bewertung, Erfahrung,
 * alle Fabrikate und ein persönlicher Ansprechpartner. Die Zahlen zählen
 * einmal hoch, sobald das Band sichtbar wird (nicht bei reduzierter Bewegung).
 */
export default function StrengthsBand() {
  const { place } = useGoogleLivePlace();
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      setProgress(1);
      return;
    }
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setProgress(1);
      return;
    }
    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const start = performance.now();
        const duration = 1100;
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          setProgress(1 - Math.pow(1 - t, 3));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduceMotion]);

  const rating = place.rating || 4.8;
  const ratingShown = (rating * progress).toLocaleString("de-DE", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const yearsShown = Math.round(yearsOfExperience * progress);

  return (
    <section
      ref={ref}
      aria-labelledby="strengths-heading"
      className="bg-kobalt text-white dark:bg-[#0b0f14]"
    >
      <h2 id="strengths-heading" className="sr-only">
        Warum Hannachi
      </h2>
      <div className="container-page">
        <ul className="grid grid-cols-2 lg:grid-cols-4">
          <Strength
            href="#kundenstimmen"
            value={ratingShown}
            unit={<Stars rating={rating} />}
            label="Google-Bewertung"
            text={`Aus ${place.userRatingCount} Bewertungen von Kunden aus der Region.`}
            index={0}
          />
          <Strength
            value={String(yearsShown)}
            unit="Jahre"
            label="Erfahrung"
            text={`Seit ${business.founded} persönlich in ${business.city} für Sie da.`}
            index={1}
          />
          <Strength
            value="Alle"
            unit="Marken"
            label="Original-Ersatzteile"
            text="Exakt nach der E-Nr. auf dem Typenschild bestimmt."
            index={2}
          />
          <Strength
            value="1"
            unit="Ansprechpartner"
            label={business.owner}
            text="Ehrliche Beratung, ohne versteckte Kosten."
            index={3}
          />
        </ul>
      </div>
    </section>
  );
}

function Strength({
  value,
  unit,
  label,
  text,
  href,
  index,
}: {
  value: string;
  unit: React.ReactNode;
  label: string;
  text: string;
  href?: string;
  index: number;
}) {
  // Haarlinien: auf dem Handy ein 2×2-Raster, ab Desktop vier Spalten
  const borders = [
    "border-b lg:border-b-0",
    "border-b border-l lg:border-b-0",
    "lg:border-l",
    "border-l",
  ][index];

  const body = (
    <>
      <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
        <span
          className="type-display tabular-nums text-[44px] sm:text-[56px] lg:text-[64px] leading-none text-white"
          translate="no"
        >
          {value}
        </span>
        <span className="text-[15px] sm:text-[17px] font-semibold text-white/85">{unit}</span>
      </span>
      <span
        translate={index === 3 ? "no" : undefined}
        className={`mt-4 block text-[16px] sm:text-[17px] font-semibold text-white ${index === 3 ? "notranslate" : ""}`}
      >
        {label}
      </span>
      <span className="mt-1.5 block max-w-[30ch] text-[14.5px] sm:text-[15px] leading-relaxed text-white/70">
        {text}
      </span>
    </>
  );

  const cell = `flex flex-col border-white/15 py-8 sm:py-12 lg:py-14 ${
    index % 2 === 1 ? "pl-5 sm:pl-8" : "pr-5 sm:pr-8"
  } lg:px-8 lg:first:pl-0 lg:last:pr-0 ${borders}`;

  return href ? (
    <li className={cell}>
      <a
        href={href}
        className="group flex flex-col rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        {body}
        <span className="mt-4 text-[14.5px] font-semibold text-white underline decoration-white/40 underline-offset-4 group-hover:decoration-white">
          Bewertungen lesen
        </span>
      </a>
    </li>
  ) : (
    <li className={cell}>{body}</li>
  );
}

/** Fünf Sterne, anteilig gefüllt (4,8 → der letzte zu 80 %). */
function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating.toLocaleString("de-DE")} von 5 Sternen`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        return (
          <span key={i} className="relative inline-block h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true">
            <StarShape className="absolute inset-0 h-full w-full text-white/25" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <StarShape className="h-[18px] w-[18px] sm:h-5 sm:w-5 text-[#f6c544]" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

function StarShape({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} fill="currentColor" aria-hidden="true">
      <path d="M10 1.5l2.6 5.5 6 .8-4.4 4.2 1.1 6L10 15.1 4.7 18l1.1-6L1.4 7.8l6-.8L10 1.5z" />
    </svg>
  );
}
