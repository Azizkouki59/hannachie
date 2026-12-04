"use client";

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  PackageSearch,
} from "lucide-react";
import ContactCta from "@/components/ContactCta";
import ApplianceLogo from "@/components/ApplianceLogo";
import { serviceIcons } from "@/components/Illustrations";
import { useQuickRequest } from "@/components/QuickRequestSheet";
import { PageHeader, ReviewCard } from "@/components/ui";
import { serviceImagesBySlug } from "@/data/images";
import { business, services, sparePartsCategories } from "@/data/site";
import { triggerHapticFeedback } from "@/lib/haptics";
import { buildRouteMetadata } from "@/lib/seo";
import {
  buildWhatsAppDirectUrl,
  formatQuickWhatsAppMessage,
} from "@/utils/whatsapp";

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const s = services.find((x) => x.slug === params.slug);
  if (!s) return {};
  return buildRouteMetadata(`/leistungen/${s.slug}`);
}

export default function ServicePage({ params }: Props) {
  const service = services.find((s) => s.slug === params.slug);
  if (!service) notFound();
  const Icon = serviceIcons[service.slug];
  const servicePhoto = serviceImagesBySlug[service.slug];
  const others = services.filter((s) => s.slug !== service.slug);
  const matchingPartsGroup = sparePartsCategories.find(
    (cat) => cat.appliance === service.slug
  );
  const { openQuickRequest } = useQuickRequest();

  return (
    <>
      <PageHeader
        title={`${service.title}.`}
        intro={service.intro}
      />

      <section className="pb-20 sm:pb-28 bg-white dark:bg-black">
        <div className="container-page">
          {/* Quiet Top Breadcrumb */}
          <div className="mb-10 sm:mb-14 flex flex-wrap items-center justify-center gap-x-6 gap-y-1 text-center">
            <Link
              href="/leistungen"
              className="inline-flex min-h-[44px] items-center gap-1 text-[15px] text-accent dark:text-accent-light hover:underline"
            >
              <ChevronRight size={15} aria-hidden="true" className="rotate-180" />
              <span>Alle Geräte &amp; Ersatzteile</span>
            </Link>
            <span className="text-[14px] text-[#86868b]">
              <span translate="no" className="notranslate">
                {business.city}
              </span>{" "}
              &amp; Umgebung · Termine nach Vereinbarung
            </span>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12 lg:items-start">
            {/* Main Column: Clickable 1-Tap Trade Topics + Spare Parts + Clear Approach */}
            <div className="min-w-0 lg:col-span-7">
              <h2 className="text-[28px] sm:text-[36px] font-semibold leading-tight tracking-[-0.025em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                Angebote, Ersatzteile &amp; Anliegen
              </h2>
              <p className="mt-2 text-[17px] text-[#6e6e73] dark:text-[#a1a1a6]">
                Tippen Sie Ihr Anliegen direkt an, um Ihre vorausgefüllte Anfrage zu starten:
              </p>

              <ul className="mt-4 divide-y divide-black/[0.08] dark:divide-white/10 border-y border-black/[0.08] dark:border-white/10">
                {service.symptoms.map((symptom) => (
                  <li key={symptom}>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHapticFeedback(30);
                        openQuickRequest(service.title, symptom, "", "repair");
                      }}
                      className="group flex min-h-[52px] w-full items-center justify-between gap-3 py-3.5 text-left text-[17px] text-primary dark:text-slate-200 hover:text-accent dark:hover:text-accent-light transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="leading-snug">{symptom}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent shrink-0 opacity-85 group-hover:opacity-100 transition-opacity">
                        <span className="hidden sm:inline">Anfragen</span>
                        <ChevronRight
                          size={15}
                          aria-hidden="true"
                          className="transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>

              {/* Matching Original Spare Parts (1-Tap Selection) */}
              {matchingPartsGroup && (
                <div className="mt-14 sm:mt-16">
                  <h2 className="text-[28px] sm:text-[36px] font-semibold leading-tight tracking-[-0.025em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                    Original-Ersatzteile für {service.title}
                  </h2>
                  <p className="mt-2 text-[17px] text-[#6e6e73] dark:text-[#a1a1a6]">
                    Passgenau nach Typenschild: Bauteil einfach antippen zum Anfragen.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {matchingPartsGroup.parts.map((part) => (
                      <button
                        key={part}
                        type="button"
                        onClick={() => {
                          triggerHapticFeedback(30);
                          openQuickRequest(
                            service.title,
                            `Ersatzteil benötigt: ${part}`,
                            "",
                            "repair"
                          );
                        }}
                        className="group inline-flex min-h-[40px] items-center gap-1 rounded-full bg-[#f5f5f7] dark:bg-[#1d1d1f] px-4 py-2 text-left text-[14px] text-primary dark:text-slate-200 hover:bg-[#e8e8ed] dark:hover:bg-[#2c2c2e] transition-colors cursor-pointer"
                      >
                        <span className="truncate">{part}</span>
                        <ChevronRight
                          size={14}
                          aria-hidden="true"
                          className="shrink-0 text-ink-faint group-hover:translate-x-0.5 group-hover:text-accent transition-transform"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-14 sm:mt-16">
                <h2 className="text-[28px] sm:text-[36px] font-semibold leading-tight tracking-[-0.025em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                  Original-Ersatzteile &amp; Markengeräte auf Anfrage
                </h2>
                <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
                  {service.approach}
                </p>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <Check
                      size={16}
                      className="mt-0.5 shrink-0 text-[#86868b]"
                      aria-hidden="true"
                    />
                    <div className="text-xs sm:text-[13px] leading-relaxed">
                      <span className="font-semibold text-primary dark:text-slate-100 block">
                        Original-Ersatzteile per Typenschild
                      </span>
                      <span className="text-ink-muted">
                        Passgenau nach Typenschild für alle bekannten Marken im Verkauf.
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck
                      size={16}
                      className="mt-0.5 shrink-0 text-[#86868b]"
                      aria-hidden="true"
                    />
                    <div className="text-xs sm:text-[13px] leading-relaxed">
                      <span className="font-semibold text-primary dark:text-slate-100 block">
                        Schriftliche Verkäufergarantie
                      </span>
                      <span className="text-ink-muted">
                        Für ausgewählte Markengeräte bei direktem Erwerb über{" "}
                        <span translate="no" className="notranslate">
                          Hannachi
                        </span>{" "}
                        (
                        <Link
                          href="/impressum#garantie"
                          className="font-semibold text-accent underline underline-offset-2"
                        >
                          Garantiebedingungen
                        </Link>
                        ).
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticFeedback(35);
                    openQuickRequest(service.title, "", "", "repair");
                  }}
                  className="btn-primary w-full sm:w-auto cursor-pointer"
                >
                  <span>Ersatzteil oder Gerät anfragen</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticFeedback(35);
                    openQuickRequest(service.title, "", "", "question");
                  }}
                  className="btn-ghost w-full sm:w-auto cursor-pointer"
                >
                  <MessageCircle size={15} aria-hidden="true" />
                  <span>Kurze Frage senden</span>
                </button>
              </div>
            </div>

            {/* Sticky Side Column: Clean Trade Info Card (No Stock Photos) + Real Google Review */}
            <div
              className={
                service.customerNote
                  ? "min-w-0 lg:col-span-5 lg:sticky lg:top-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-5 items-stretch"
                  : "min-w-0 lg:col-span-5 lg:sticky lg:top-20 space-y-5"
              }
            >
              <div className="h-full flex flex-col justify-between overflow-hidden rounded-[28px] bg-[#f5f5f7] dark:bg-[#1d1d1f]">
                {servicePhoto && (
                  <div className="relative aspect-[3/2] w-full overflow-hidden bg-slate-900">
                    <Image
                      src={servicePhoto}
                      alt={`${service.title} – Beratung, Original-Ersatzteile & Markengeräte bei Hannachi Osnabrück`}
                      fill
                      quality={92}
                      placeholder="blur"
                      blurDataURL={servicePhoto.blurDataURL}
                      sizes="(min-width: 1024px) 38vw, 96vw"
                      className="object-cover object-center"
                    />
                  </div>
                )}
                <div className="p-5 sm:p-6 flex flex-1 flex-col justify-between">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/10">
                  <div className="min-w-0">
                    <span className="text-[13px] text-[#6e6e73] dark:text-[#a1a1a6] block">
                      Spezialist in{" "}
                      <span translate="no" className="notranslate">
                        Osnabrück
                      </span>{" "}
                      seit{" "}
                      <span dir="ltr" translate="no" className="notranslate">
                        {business.founded}
                      </span>
                    </span>
                    <h3 className="mt-0.5 text-[24px] font-semibold tracking-[-0.02em] text-primary dark:text-slate-100 truncate">
                      {service.title}
                    </h3>
                  </div>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white dark:bg-white/10 text-[#1d1d1f] dark:text-white">
                    <Icon className="h-7 w-7" />
                  </span>
                </div>

                <ul className="divide-y divide-black/[0.08] dark:divide-white/10 text-[14px]">
                  <li className="py-3 flex items-start gap-2.5">
                    <MapPin
                      size={15}
                      className="mt-0.5 shrink-0 text-[#86868b]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-primary dark:text-slate-100">
                        Region &amp; Termine
                      </p>
                      <p className="text-ink-muted mt-0.5">
                        <span translate="no" className="notranslate">
                          {business.city}
                        </span>{" "}
                        &amp; Umgebung · Termine nach Vereinbarung
                      </p>
                    </div>
                  </li>
                  <li className="py-3 flex items-start gap-2.5">
                    <PackageSearch
                      size={15}
                      className="mt-0.5 shrink-0 text-[#86868b]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-primary dark:text-slate-100">
                        Beratung &amp; Angebot
                      </p>
                      <p className="text-ink-muted mt-0.5">
                        Persönliche Fachberatung · Original-Ersatzteile nach{" "}
                        <span translate="no" className="notranslate">
                          E-Nr.
                        </span>{" "}
                        · Ausgewählte Markengeräte auf Anfrage
                      </p>
                    </div>
                  </li>
                  <li className="py-3 flex items-start gap-2.5">
                    <Clock
                      size={15}
                      className="mt-0.5 shrink-0 text-[#86868b]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-primary dark:text-slate-100">
                        Erreichbarkeit
                      </p>
                      <p className="text-ink-muted mt-0.5">{business.hours}</p>
                    </div>
                  </li>
                </ul>

                <div className="mt-4 pt-4 border-t border-slate-200/70 dark:border-white/10 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticFeedback(35);
                      openQuickRequest(service.title, "", "", "repair");
                    }}
                    className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-[15px] text-white hover:bg-accent-hover transition-colors cursor-pointer"
                  >
                    <span>Jetzt für {service.title} anfragen</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={business.phoneHref}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-accent px-3 py-2 text-[13px] text-accent dark:text-accent-light dark:border-accent-light hover:bg-accent hover:text-white transition-colors"
                    >
                      <Phone size={14} className="shrink-0" aria-hidden="true" />
                      <span dir="ltr" translate="no" className="notranslate tabular-nums truncate">
                        {business.phoneDisplay}
                      </span>
                    </a>
                    <a
                      href={buildWhatsAppDirectUrl(
                        formatQuickWhatsAppMessage({
                          device: service.title,
                          closingLine:
                            "Ich habe eine kurze Anfrage zu Beratung, Ersatzteil oder Markengerät.",
                        }),
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-full border border-accent px-3 py-2 text-[13px] text-accent dark:text-accent-light dark:border-accent-light hover:bg-accent hover:text-white transition-colors"
                    >
                      <MessageCircle size={14} className="shrink-0" aria-hidden="true" />
                      <span translate="no" className="notranslate">
                        WhatsApp
                      </span>
                    </a>
                  </div>
                  <p className="text-[11px] leading-snug text-ink-faint text-center">
                    Freiwillige Weiterleitung zu{" "}
                    <span translate="no" className="notranslate">
                      WhatsApp (Meta)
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
                </div>
              </div>

              {service.customerNote && (
                <ReviewCard
                  review={{
                    author: service.customerNote.author,
                    text: service.customerNote.quote,
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Other Core Service Categories (Clean Icon Cards, No Photos) */}
      <section className="py-20 sm:py-28 bg-[#f5f5f7] dark:bg-[#0a0a0a]">
        <div className="container-page">
          <div className="text-center">
            <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
              Weitere Geräte.
            </h2>
            <Link
              href="/leistungen"
              className="mt-4 inline-flex items-center gap-0.5 text-[17px] text-accent dark:text-accent-light hover:underline"
            >
              Alle Geräte &amp; Ersatzteile ansehen
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
            {others.map((s) => (
              <Link
                key={s.slug}
                href={`/leistungen/${s.slug}`}
                className="h-full group rounded-[28px] bg-white dark:bg-[#1d1d1f] p-7 text-center flex flex-col justify-between gap-4 transition-transform duration-500 hover:scale-[1.01]"
              >
                <div>
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f5f5f7] dark:bg-white/10 text-[#1d1d1f] dark:text-white">
                    <ApplianceLogo device={s.title} size={26} />
                  </span>
                  <span className="mt-5 block text-[24px] font-semibold tracking-[-0.02em] text-primary dark:text-slate-100">
                    {s.title}
                  </span>
                  <p className="mt-2 text-[15px] text-[#6e6e73] dark:text-[#a1a1a6] leading-snug">
                    {s.short}
                  </p>
                </div>
                <span className="inline-flex items-center justify-center gap-0.5 text-[15px] text-accent dark:text-accent-light group-hover:underline">
                  Mehr erfahren
                  <ChevronRight size={15} aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <ContactCta />
    </>
  );
}
