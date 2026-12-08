"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { business, yearsOfExperience } from "@/data/site";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";

type Item = {
  key: string;
  value: string;
  extra?: React.ReactNode;
  label: string;
  href?: string;
};

/**
 * Schmales Stärken-Band unter dem Hero: Google-Bewertung, Erfahrung,
 * alle Marken, ein Ansprechpartner.
 * Desktop: eine ruhige Zeile. Handy: ein langsam laufendes Laufband,
 * damit die Startseite kurz bleibt (bei reduzierter Bewegung von Hand wischbar).
 */
export default function StrengthsBand() {
  const { place } = useGoogleLivePlace();
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(reduceMotion ? 1 : 0);

  // Zahlen zählen einmal hoch, sobald das Band sichtbar ist
  useEffect(() => {
    const el = ref.current;
    if (reduceMotion || !el || typeof IntersectionObserver === "undefined") {
      setProgress(1);
      return;
    }
    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / 1000);
          setProgress(1 - Math.pow(1 - t, 3));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduceMotion]);

  const rating = place.rating || 4.8;
  const items: Item[] = [
    {
      key: "rating",
      value: (rating * progress).toLocaleString("de-DE", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }),
      extra: <Stars rating={rating} />,
      label: `Google, ${place.userRatingCount} Bewertungen`,
      href: "#kundenstimmen",
    },
    {
      key: "years",
      value: String(Math.round(yearsOfExperience * progress)),
      label: `Jahre Erfahrung, seit ${business.founded}`,
    },
    { key: "brands", value: "Alle", label: "Marken, Teile nach E-Nr." },
    { key: "person", value: "1", label: `Ansprechpartner: ${business.owner}` },
  ];

  return (
    <section
      ref={ref}
      aria-label="Warum Hannachi"
      className="bg-kobalt text-white dark:bg-[#0b0f14] overflow-hidden"
    >
      {/* Desktop: eine Zeile */}
      <ul className="container-page hidden lg:grid grid-cols-4">
        {items.map((item, i) => (
          <li key={item.key} className={`py-6 ${i > 0 ? "border-l border-white/15 pl-8" : ""} pr-6`}>
            <StrengthItem item={item} />
          </li>
        ))}
      </ul>

      {/* Handy & Tablet: Laufband (Liste doppelt, damit es nahtlos läuft) */}
      <div
        className={`lg:hidden py-3.5 ${reduceMotion ? "overflow-x-auto" : ""}`}
      >
        <div
          className={`flex w-max ${reduceMotion ? "" : "animate-brand-ticker"}`}
          style={reduceMotion ? undefined : { animationDuration: "26s" }}
        >
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy === 1 ? true : undefined}
              className="flex shrink-0 items-center"
            >
              {items.map((item) => (
                <li key={item.key} className="flex items-center pl-6 pr-6 border-r border-white/15">
                  <StrengthItem item={item} compact tabbable={copy === 0} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

function StrengthItem({
  item,
  compact = false,
  tabbable = true,
}: {
  item: Item;
  compact?: boolean;
  tabbable?: boolean;
}) {
  const content = (
    <span className={`flex items-center ${compact ? "gap-2.5 whitespace-nowrap" : "gap-3.5"}`}>
      <span
        translate="no"
        className={`type-display tabular-nums leading-none text-white ${
          compact ? "text-[26px]" : "text-[40px]"
        }`}
      >
        {item.value}
      </span>
      <span className="flex flex-col gap-1">
        {item.extra}
        <span className={`font-semibold leading-snug text-white/85 ${compact ? "text-[14px]" : "text-[15px]"}`}>
          {item.label}
        </span>
      </span>
    </span>
  );

  return item.href ? (
    <a
      href={item.href}
      tabIndex={tabbable ? undefined : -1}
      className="rounded-[6px] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
    >
      {content}
    </a>
  ) : (
    content
  );
}

/** Fünf Sterne, anteilig gefüllt (4,8 → der letzte zu 80 %). */
function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${rating.toLocaleString("de-DE")} von 5 Sternen`}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        return (
          <span key={i} className="relative inline-block h-3.5 w-3.5" aria-hidden="true">
            <StarShape className="absolute inset-0 h-full w-full text-white/25" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <StarShape className="h-3.5 w-3.5 text-[#f6c544]" />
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
