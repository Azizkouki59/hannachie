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
import { useEffectiveContact, useHoursSummary } from "@/lib/useSiteStatus";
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
  const contact = useEffectiveContact(place.phoneDisplay, place.phoneHref);
  const hoursSummary = useHoursSummary();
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
        title="Sprechen Sie uns an."
        intro="Direkt bei Kamal Hannachi in Osnabrück. Per WhatsApp, Telefon oder Kurzformular."
      />
      <section className="section border-t border-rule dark:border-white/10 bg-surface dark:bg-slate-900/40">
        <div className="container-page grid gap-6 lg:gap-8 lg:grid-cols-12 lg:items-start">
          {/* Calm, Steady Direct Contact & Location Sidebar (No 3D Tilt) */}
          <aside className="min-w-0 self-start space-y-4 lg:col-span-4 lg:sticky lg:top-[96px]">
            <div className="panel space-y-5">
              <div>
                <p className="type-meta text-ink-muted dark:text-slate-400">
                  Inhaber
                </p>
                <p translate="no" className="notranslate type-heading mt-0.5 text-[24px] text-ink dark:text-white">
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
                  className="btn-whatsapp w-full"
                >
                  <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
                  <span>
                    Per <span translate="no" className="notranslate">WhatsApp</span> schreiben
                  </span>
                </a>

                <a
                  href={contact.phoneHref}
                  onClick={() => triggerHapticFeedback(35)}
                  className="btn-ghost w-full tabular-nums"
                >
                  <Phone size={15} className="shrink-0" aria-hidden="true" />
                  <span dir="ltr" translate="no" className="notranslate">
                    {contact.phoneDisplay}
                  </span>
                </a>

                <p className="text-[13px] text-center text-ink-muted dark:text-slate-400">
                  Freiwilliger Chat via{" "}
                  <span translate="no" className="notranslate">
                    WhatsApp
                  </span>{" "}
                  ·{" "}
                  <Link
                    href="/datenschutz#anfrage"
                    className="underline underline-offset-2 hover:text-accent"
                  >
                    Datenschutz
                  </Link>
                </p>
              </div>

              {/* Hours & Address */}
              <div className="space-y-4 pt-5 border-t border-rule dark:border-white/10">
                <ContactItem icon={Clock} title="Erreichbarkeit">
                  <p className="font-medium text-ink dark:text-slate-100">
                    {hoursSummary}
                  </p>
                  <p>Termine nach Vereinbarung</p>
                  <AvailabilityBadge tone="light" className="mt-1 text-[13px]" />
                </ContactItem>

                <ContactItem icon={MapPin} title="Standort">
                  <address className="not-italic">
                    <span translate="no" className="notranslate font-medium text-ink dark:text-slate-100">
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
            <div className="overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2 border-b border-rule dark:border-white/10 px-4 py-3">
                <span className="flex items-center gap-1.5 text-[14px] font-medium text-ink dark:text-slate-100">
                  <MapPin size={14} className="text-ink-faint shrink-0" aria-hidden="true" />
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
                  className="inline-flex items-center gap-1 text-[14px] font-medium text-accent dark:text-accent-light hover:underline"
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
              <h2 className="type-heading type-h2 text-ink dark:text-white">
                Kurzformular – direkt per{" "}
                <span translate="no" className="notranslate">
                  WhatsApp
                </span>
              </h2>
              <p className="type-body mt-2 text-ink-muted dark:text-slate-400">
                Name, Telefon, Anliegen – E-Mail optional. Fertig in 30 Sekunden.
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
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface dark:bg-white/10 text-ink dark:text-white">
        <Icon size={16} aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <h3 className="text-[14px] font-semibold text-ink dark:text-slate-100">
          {title}
        </h3>
        <div className="mt-0.5 type-meta text-ink-muted dark:text-slate-400">{children}</div>
      </div>
    </div>
  );
}
