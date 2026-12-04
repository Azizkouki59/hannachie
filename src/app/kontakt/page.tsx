"use client";
import type { Metadata } from "next";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import RepairForm from "@/components/RepairForm";
import AvailabilityBadge from "@/components/AvailabilityBadge";
import GoogleMapsEmbed, { type ContactMapViewMode } from "@/components/GoogleMapsEmbed";
import { PageHeader } from "@/components/ui";
import { business } from "@/data/site";
import { triggerHapticFeedback } from "@/lib/haptics";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { buildRouteMetadata } from "@/lib/seo";
import { updateUrlSearchParams } from "@/shims/next-navigation";

export const metadata: Metadata = buildRouteMetadata("/kontakt");

const deviceBySlug: Record<string, string> = {
  waschmaschinen: "Waschmaschine",
  waschmaschine: "Waschmaschine",
  geschirrspueler: "Geschirrspüler",
  kuehlschraenke: "Kühlschrank / Gefriergerät",
  kuehlschrank: "Kühlschrank / Gefriergerät",
  backoefen: "Backofen / Herd",
  backofen: "Backofen / Herd",
  herd: "Backofen / Herd",
  trockner: "Wäschetrockner",
  waeschetrockner: "Wäschetrockner",
  waschtrockner: "Wäschetrockner",
  induktion: "Ceranfeld / Induktion",
  ceranfeld: "Ceranfeld / Induktion",
  dunstabzug: "Dunstabzugshaube",
  dunstabzugshaube: "Dunstabzugshaube",
  dunstabzugshauben: "Dunstabzugshaube",
  mikrowelle: "Mikrowelle",
  mikrowellen: "Mikrowelle",
  kaffee: "Kaffeevollautomat",
  kaffeevollautomat: "Kaffeevollautomat",
  kaffeevollautomaten: "Kaffeevollautomat",
  platine: "Elektronik / Platine",
  platinen: "Elektronik / Platine",
  elektronik: "Elektronik / Platine",
  steuerungsplatinen: "Elektronik / Platine",
  anderes: "",
};

function parseMapModeParam(mode?: string): ContactMapViewMode | null {
  const normalized = mode?.trim().toLowerCase();
  if (normalized === "pin") return "pin";
  if (normalized === "service-area") return "service-area";
  return null;
}

export default function Kontakt({
  searchParams,
}: {
  searchParams: { geraet?: string; symptom?: string; mode?: string };
}) {
  const { place } = useGoogleLivePlace();
  const urlMapMode = parseMapModeParam(searchParams?.mode);

  const [mapViewMode, setMapViewMode] = useState<ContactMapViewMode>(
    urlMapMode ?? "pin"
  );

  useEffect(() => {
    if (urlMapMode) {
      setMapViewMode(urlMapMode);
    }
  }, [urlMapMode]);

  const handleMapViewModeChange = (nextMode: ContactMapViewMode) => {
    triggerHapticFeedback(20);
    setMapViewMode(nextMode);
    updateUrlSearchParams({ mode: nextMode });
  };

  const param = searchParams?.geraet?.trim().toLowerCase();
  let defaultDevice = "";

  if (param && param in deviceBySlug) {
    defaultDevice = deviceBySlug[param];
  } else if (searchParams?.geraet) {
    defaultDevice = searchParams.geraet.trim();
  }

  const defaultMode = searchParams?.mode === "question" ? "question" : "repair";

  return (
    <>
      <PageHeader
        title="Melden Sie sich einfach"
        intro="Sie erreichen Kamal Hannachi direkt, am schnellsten per WhatsApp, telefonisch oder über das kurze Formular."
      />
      <section className="py-16 sm:py-24 bg-surface dark:bg-slate-950">
        <div className="container-page grid gap-6 lg:gap-8 lg:grid-cols-12 lg:items-start">
          {/* Calm, Steady Direct Contact & Location Sidebar (No 3D Tilt) */}
          <aside className="min-w-0 self-start space-y-4 lg:col-span-4 lg:sticky lg:top-[84px]">
            <div className="rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-6 sm:p-7 space-y-5">
              <div>
                <p className="text-[13px] text-ink-muted dark:text-slate-400">
                  Inhaber
                </p>
                <p translate="no" className="notranslate mt-0.5 text-[24px] font-semibold tracking-[-0.02em] text-primary dark:text-white">
                  {business.owner}
                </p>
              </div>

              {/* 1. WhatsApp + Phone Buttons (Big, Clear, Rock-Steady) */}
              <div className="space-y-2.5">
                <a
                  href={business.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => triggerHapticFeedback(35)}
                  className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-4 py-3 text-[17px] text-white transition-colors"
                >
                  <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
                  <span>
                    Per <span translate="no" className="notranslate">WhatsApp</span> schreiben
                  </span>
                </a>

                <a
                  href={place.phoneHref}
                  onClick={() => triggerHapticFeedback(35)}
                  className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-full border border-accent dark:border-accent-light px-4 py-3 text-[17px] text-accent dark:text-accent-light hover:bg-accent hover:text-white transition-colors tabular-nums"
                >
                  <Phone size={15} className="shrink-0" aria-hidden="true" />
                  <span dir="ltr" translate="no" className="notranslate">
                    {place.phoneDisplay}
                  </span>
                </a>

                <p className="text-[11px] text-center text-ink-faint">
                  Freiwilliger Chat via{" "}
                  <span translate="no" className="notranslate">
                    WhatsApp
                  </span>{" "}
                  ·{" "}
                  <Link
                    href="/datenschutz#whatsapp"
                    className="underline underline-offset-2 hover:text-accent"
                  >
                    Datenschutz
                  </Link>
                </p>
              </div>

              {/* Hours & Address */}
              <div className="space-y-3.5 pt-3 border-t border-black/[0.06] dark:border-white/10">
                <ContactItem icon={Clock} title="Erreichbarkeit">
                  <p className="text-xs font-semibold text-primary dark:text-slate-100">
                    Mo–Sa 08:00–18:00 Uhr
                  </p>
                  <p className="text-[11px] text-ink-muted">Termine nach Vereinbarung</p>
                  <AvailabilityBadge tone="light" className="mt-1 text-[11px]" />
                </ContactItem>

                <ContactItem icon={MapPin} title="Standort">
                  <address className="not-italic text-xs leading-relaxed">
                    <span translate="no" className="notranslate font-semibold text-primary dark:text-slate-100">
                      {business.street}
                    </span>
                    <br />
                    <span dir="ltr" translate="no" className="notranslate">
                      {business.zip} {business.city}
                    </span>
                  </address>
                </ContactItem>
              </div>
            </div>

            {/* Clean Location Map Card */}
            <div className="overflow-hidden rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2 border-b border-primary/[0.08] dark:border-white/10 px-4 py-3">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-primary dark:text-slate-100">
                  <MapPin size={14} className="text-accent dark:text-accent-light shrink-0" aria-hidden="true" />
                  <span>
                    Anfahrt ·{" "}
                    <span translate="no" className="notranslate">
                      Osnabrück
                    </span>
                  </span>
                </span>
                <a
                  href={business.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                >
                  <span>
                    <span translate="no" className="notranslate">
                      Google Maps
                    </span>
                  </span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              </div>

              <GoogleMapsEmbed
                className="relative h-[220px] sm:h-[240px] w-full"
                viewMode={mapViewMode}
                onViewModeChange={handleMapViewModeChange}
                title="Hannachi Standort Osnabrück auf Google Maps"
              />
            </div>
          </aside>

          {/* Simple Direct Inquiry Form */}
          <div id="anfrage" className="min-w-0 scroll-mt-24 lg:col-span-8 space-y-6">
            <div className="px-1">
              <h2 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.025em] leading-tight text-primary dark:text-white">
                Kurzformular für Ihre{" "}
                <span translate="no" className="notranslate">
                  WhatsApp
                </span>
                -Anfrage
              </h2>
              <p className="mt-2 text-[17px] text-ink-muted dark:text-slate-300">
                Name, Gerät und Ihr Anliegen genügen. Auf Wunsch können Sie auch kurz Ihren Standort mitgeben.
              </p>
            </div>
            <RepairForm
              defaultDevice={defaultDevice}
              defaultSymptom={searchParams?.symptom || ""}
              defaultMode={defaultMode}
            />
          </div>
        </div>
      </section>
    </>
  );
}

function ContactItem({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Phone;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 items-start">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10 dark:bg-accent/20 text-accent dark:text-accent-light">
        <Icon size={16} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h3 className="text-xs font-semibold text-primary dark:text-slate-100">
          {title}
        </h3>
        <div className="mt-0.5 text-ink-muted text-xs sm:text-sm">{children}</div>
      </div>
    </div>
  );
}
