"use client";

import type { Metadata } from "next";
import { ExternalLink, Star } from "lucide-react";
import ContactCta from "@/components/ContactCta";
import { PageHeader } from "@/components/ui";
import { GoogleReviewsSection } from "@/components/GoogleReviewsSection";
import { business } from "@/data/site";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { buildRouteMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRouteMetadata("/kundenbewertungen");

export default function Kundenbewertungen() {
  const { place, ratingFormatted } = useGoogleLivePlace();
  const mapsReviewsUri =
    place.reviewsUri || place.googleMapsUri || business.mapsReviewsUrl;

  return (
    <>
      <PageHeader
        title={`Kundenbewertungen (${place.userRatingCount})`}
        intro={`Aktuell ${ratingFormatted} von 5 Sternen aus ${place.userRatingCount} echten Google-Bewertungen für ${business.name} in ${business.city}.`}
      />

      {/* Clean, Calm Rating Summary Strip (No 3D Prism) */}
      <section className="border-b border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 py-4">
        <div className="container-page flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-lg sm:text-xl font-bold text-primary dark:text-white tabular-nums">
              <Star size={18} className="fill-amber-400 text-amber-400 shrink-0" aria-hidden="true" />
              <span dir="ltr" translate="no" className="notranslate">
                {ratingFormatted} / 5,0
              </span>
            </span>
            <span className="text-xs sm:text-sm text-ink-muted tabular-nums">
              Basierend auf {place.userRatingCount}{" "}
              <span translate="no" className="notranslate">
                Google
              </span>
              -Rezensionen in{" "}
              <span translate="no" className="notranslate">
                {business.city}
              </span>
            </span>
          </div>

          <a
            href={mapsReviewsUri}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-primary dark:text-slate-100 hover:border-accent/50 transition-colors"
          >
            <span>
              Auf{" "}
              <span translate="no" className="notranslate">
                Google Maps
              </span>{" "}
              ansehen
            </span>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>
      </section>

      <GoogleReviewsSection showViewAllLink={false} mode="full" />
      <ContactCta />
    </>
  );
}
