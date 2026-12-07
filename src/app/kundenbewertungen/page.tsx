"use client";

import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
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
        title={`${ratingFormatted} Sterne bei Google`}
        intro={`${place.userRatingCount} öffentliche Bewertungen von Kundinnen und Kunden aus ${business.city} und Umgebung.`}
      >
        <a
          href={mapsReviewsUri}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[16px] font-medium text-accent dark:text-accent-light hover:underline"
        >
          <span>
            Auf <span translate="no" className="notranslate">Google Maps</span> ansehen
          </span>
          <ExternalLink size={15} aria-hidden="true" />
        </a>
      </PageHeader>

      <GoogleReviewsSection showViewAllLink={false} mode="full" />
      <ContactCta />
    </>
  );
}
