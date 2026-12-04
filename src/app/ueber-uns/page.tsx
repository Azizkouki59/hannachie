"use client";

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from "lucide-react";
import ContactCta from "@/components/ContactCta";
import { herrHannachiImage, ladenArchivImage } from "@/data/images";
import { brands, business, sparePartsBrands, yearsOfExperience } from "@/data/site";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { triggerHapticFeedback } from "@/lib/haptics";
import { buildRouteMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRouteMetadata("/ueber-uns");

const CORE_PRINCIPLES = [
  {
    num: "01",
    title: "Direkt mit dem Inhaber",
    text: "Kein Callcenter, kein Weiterleiten. Sie sprechen immer direkt mit Kamal Hannachi.",
  },
  {
    num: "02",
    title: "Ersatzteile aller Marken",
    text: `Original- & Qualitätsteile nach E-Nr. für ${sparePartsBrands
      .slice(0, 5)
      .map((b) => b.name)
      .join(", ")} u. v. m.`,
  },
  {
    num: "03",
    title: "Ausgewählte Markengeräte",
    text: "An- & Verkauf ausgewählter Geräte auf Anfrage inkl. schriftlicher Verkäufergarantie.",
  },
  {
    num: "04",
    title: "Ehrlich & fair",
    text: "Klare Einschätzung vorab, ob sich ein Ersatzteil lohnt – fair und ohne Kleingedrucktes.",
  },
] as const;

const FEATURED_VOICES = [
  {
    author: "Debeka Servicebüro",
    context: "Google Maps",
    quote:
      "Spontaner Termin, gute Beratung und volle Fachkenntnis. Dieser Mann ist das Geld wert!",
  },
  {
    author: "Roman Osinsky",
    context: "Google Maps",
    quote:
      'Herr Hannachi konnte schon am Telefon schnell und kostenfrei einen hilfreichen Tipp zu unserem Geschirrspüler geben. So geht "Kundenbindung".',
  },
  {
    author: "Dominik Gawehn",
    context: "Google Maps",
    quote:
      "Dankeschön Herr Hannachi! Toller Service, preiswert, schnelle Abwicklung. Sehr empfehlenswert!",
  },
] as const;

export default function UeberUns() {
  const { place, ratingFormatted } = useGoogleLivePlace();

  return (
    <>
      {/* 1. BALANCED FOUNDER HERO (EXACT 2-COLUMN HEIGHT ALIGNMENT) */}
      <section className="bg-primary-dark text-white border-b border-white/10">
        <div className="container-page py-8 sm:py-10 lg:py-12">
          <div className="grid gap-6 lg:gap-10 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              <div className="space-y-3.5">
                <p className="text-xs font-semibold text-sky-300">
                  <span translate="no" className="notranslate">
                    {business.city}
                  </span>{" "}
                  · Seit{" "}
                  <span dir="ltr" translate="no" className="notranslate tabular-nums">
                    {business.founded}
                  </span>{" "}
                  · Persönlich &amp; unabhängig
                </p>

                <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-bold leading-[1.16] tracking-tight text-white text-balance">
                  <span translate="no" className="notranslate">
                    {business.owner}
                  </span>{" "}
                  – seit{" "}
                  <span className="text-sky-300 tabular-nums">{yearsOfExperience}+ Jahren</span>{" "}
                  persönlich für Sie da.
                </h1>

                <p className="max-w-xl text-sm sm:text-[15px] leading-relaxed text-slate-300">
                  Ihr persönlicher Fachhandel für Elektrohaushaltsgeräte &amp; Ersatzteile aller
                  Marken in{" "}
                  <span translate="no" className="notranslate">
                    Osnabrück
                  </span>
                  : ehrliche Beratung, Original-Ersatzteile nach Typenschild sowie An- &amp;
                  Verkauf ausgewählter Markengeräte.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <a
                    href={business.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => triggerHapticFeedback(35)}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-emerald-700 hover:bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
                    <span>
                      Direkt per <span translate="no" className="notranslate">WhatsApp</span>
                    </span>
                  </a>

                  <a
                    href={place.phoneHref}
                    onClick={() => triggerHapticFeedback(35)}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/18 bg-white/[0.06] hover:bg-white/12 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <Phone size={15} className="text-sky-300 shrink-0" aria-hidden="true" />
                    <span dir="ltr" translate="no" className="notranslate tabular-nums">
                      {place.phoneDisplay}
                    </span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
                <div>
                  <p
                    dir="ltr"
                    translate="no"
                    className="notranslate text-xl sm:text-2xl font-bold text-white tabular-nums"
                  >
                    {business.founded}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Gegründet in{" "}
                    <span translate="no" className="notranslate">
                      {business.city}
                    </span>
                  </p>
                </div>
                <div className="border-l border-white/10 pl-4">
                  <p
                    dir="ltr"
                    translate="no"
                    className="notranslate text-xl sm:text-2xl font-bold text-white tabular-nums"
                  >
                    {ratingFormatted} ★
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                    {place.userRatingCount}{" "}
                    <span translate="no" className="notranslate">
                      Google
                    </span>
                    -Bewertungen
                  </p>
                </div>
                <div className="border-l border-white/10 pl-4">
                  <p
                    dir="ltr"
                    translate="no"
                    className="notranslate text-xl sm:text-2xl font-bold text-white tabular-nums"
                  >
                    100 %
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">Direkt vom Inhaber</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex">
              <figure className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[340px] w-full overflow-hidden rounded-2xl border border-white/12 bg-slate-900 shadow-lg shadow-slate-950/35">
                <Image
                  src={herrHannachiImage}
                  alt="Kamal Hannachi – Inhaber für Elektrohaushaltsgeräte & Ersatzteile in Osnabrück"
                  fill
                  priority
                  quality={95}
                  placeholder="blur"
                  blurDataURL={herrHannachiImage.blurDataURL}
                  sizes="(min-width: 1024px) 38vw, (min-width: 640px) 75vw, 94vw"
                  className="object-cover object-[50%_15%]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-transparent" />
                <figcaption className="absolute inset-x-0 bottom-0 p-4">
                  <p translate="no" className="notranslate text-base font-bold text-white">
                    {business.owner}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Alleininhaber · Beratung, Ersatzteile &amp; Markengeräte
                  </p>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 2. BALANCED 2-COLUMN STORY + LOCATION PHOTO (ZERO DEAD SPACE) */}
      <section className="section bg-white dark:bg-slate-950 border-b border-slate-200/80 dark:border-white/10">
        <div className="container-page">
          <div className="grid gap-6 lg:gap-10 lg:grid-cols-12 items-stretch">
            {/* Left: Concise Story, Quote & Key Contact Facts */}
            <div className="lg:col-span-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <p className="eyebrow">
                  Wer wir sind
                </p>
                <h2 className="text-2xl sm:text-[28px] font-bold text-primary dark:text-white tracking-tight text-balance">
                  Ehrliche Hilfe rund um Ihre Haushaltsgeräte – ohne Umwege.
                </h2>
                <p className="text-sm sm:text-[15px] leading-relaxed text-ink-muted">
                  Seit{" "}
                  <strong className="font-semibold text-primary dark:text-white">
                    {business.founded}
                  </strong>{" "}
                  hilft{" "}
                  <strong
                    translate="no"
                    className="notranslate font-semibold text-primary dark:text-white"
                  >
                    {business.owner}
                  </strong>{" "}
                  Haushalten in{" "}
                  <span translate="no" className="notranslate">
                    Osnabrück
                  </span>{" "}
                  und Umgebung bei Waschmaschinen, Geschirrspülern, Kühlschränken, Trocknern und
                  Herden – mit Original-Ersatzteilen für{" "}
                  <span translate="no" className="notranslate">
                    {brands.join(", ")}
                  </span>{" "}
                  &amp;{" "}
                  <span translate="no" className="notranslate">
                    Liebherr
                  </span>{" "}
                  sowie ausgewählten Markengeräten inklusive{" "}
                  <Link
                    href="/impressum#garantie"
                    className="font-semibold text-accent underline underline-offset-2 hover:text-accent-dark"
                  >
                    schriftlicher Verkäufergarantie
                  </Link>
                  .
                </p>
              </div>

              <blockquote className="border-y border-primary/10 dark:border-white/10 py-3.5">
                <p className="text-base font-semibold italic text-primary dark:text-slate-100 leading-relaxed">
                  „Gute Beratung heißt für mich, ehrlich zu sagen, was sich wirklich lohnt.“
                </p>
                <footer className="mt-1 text-xs font-semibold text-ink-muted">
                  — <span translate="no" className="notranslate">{business.owner}</span>,{" "}
                  <span translate="no" className="notranslate">{business.city}</span>
                </footer>
              </blockquote>

              <dl className="divide-y divide-primary/8 dark:divide-white/10 text-xs sm:text-sm">
                <div className="py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-ink-muted flex items-center gap-1.5">
                    <MapPin size={14} className="text-accent shrink-0" aria-hidden="true" />
                    <span>Adresse</span>
                  </dt>
                  <dd
                    translate="no"
                    className="notranslate font-semibold text-primary dark:text-slate-100"
                  >
                    {business.street}, {business.zip} {business.city}
                  </dd>
                </div>
                <div className="py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-ink-muted flex items-center gap-1.5">
                    <Clock size={14} className="text-accent shrink-0" aria-hidden="true" />
                    <span>Erreichbarkeit</span>
                  </dt>
                  <dd className="font-semibold text-primary dark:text-slate-100">
                    {business.hours}
                  </dd>
                </div>
                <div className="py-2 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="text-ink-muted flex items-center gap-1.5">
                    <Phone size={14} className="text-accent shrink-0" aria-hidden="true" />
                    <span>Telefon / WhatsApp</span>
                  </dt>
                  <dd className="font-semibold text-primary dark:text-slate-100 tabular-nums">
                    <a
                      href={place.phoneHref}
                      dir="ltr"
                      translate="no"
                      className="notranslate hover:text-accent transition-colors"
                    >
                      {place.phoneDisplay}
                    </a>
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right: real archive photo of the former shop front */}
            <div className="lg:col-span-6 flex flex-col">
              <figure className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-primary/10 dark:border-white/10 bg-surface dark:bg-slate-900">
                <div className="relative aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-[300px] w-full bg-slate-900">
                  <Image
                    src={ladenArchivImage}
                    alt="Archivbild: früheres Hannachi-Ladengeschäft in Osnabrück mit Hausgeräten im Schaufenster und Firmenwagen"
                    fill
                    quality={90}
                    placeholder="blur"
                    blurDataURL={ladenArchivImage.blurDataURL}
                    sizes="(min-width: 1024px) 46vw, 96vw"
                    className="object-cover object-center"
                  />
                </div>
                <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-ink-muted border-t border-primary/8 dark:border-white/10">
                  <span className="flex flex-col">
                    <span className="text-[11px] text-ink-muted">Archivbild · früheres Ladengeschäft</span>
                    <span className="font-semibold text-primary dark:text-slate-200">
                      Heute:{" "}
                      <span translate="no" className="notranslate">
                        {business.street}, {business.zip} {business.city}
                      </span>
                    </span>
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href="/leistungen"
                      className="inline-flex items-center gap-1 font-bold text-accent hover:underline"
                    >
                      <span>Geräte &amp; Teile</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                    <Link
                      href="/kontakt"
                      className="inline-flex items-center gap-1 font-bold text-primary dark:text-slate-200 hover:text-accent"
                    >
                      <span>Anfahrt</span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                  </div>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SYMMETRICAL 4-COLUMN PRINCIPLES GRID */}
      <section className="section bg-surface dark:bg-slate-900 border-b border-slate-200/80 dark:border-white/10">
        <div className="container-page space-y-6">
          <div>
            <p className="eyebrow">
              Worauf Sie sich verlassen können
            </p>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-primary dark:text-white tracking-tight">
              4 klare Gründe für{" "}
              <span translate="no" className="notranslate">
                Hannachi
              </span>
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_PRINCIPLES.map((item) => (
              <article
                key={item.num}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-950 p-5 flex flex-col gap-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-accent tabular-nums">
                    {item.num}
                  </span>
                  <CheckCircle2
                    size={15}
                    className="text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-primary dark:text-white leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-[13px] leading-relaxed text-ink-muted">
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. SHORT VERIFIED GOOGLE CUSTOMER VOICES */}
      <section className="section bg-white dark:bg-slate-950">
        <div className="container-page space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="eyebrow">
                Kundenstimmen aus{" "}
                <span translate="no" className="notranslate">
                  {business.city}
                </span>
              </p>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold text-primary dark:text-white tracking-tight">
                Was Kunden über{" "}
                <span translate="no" className="notranslate">
                  Kamal Hannachi
                </span>{" "}
                sagen
              </h2>
            </div>

            <Link
              href="/kundenbewertungen"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-accent hover:underline shrink-0"
            >
              <Star
                size={14}
                className="fill-amber-400 text-amber-400 shrink-0"
                aria-hidden="true"
              />
              <span className="tabular-nums">
                Alle {place.userRatingCount}{" "}
                <span translate="no" className="notranslate">
                  Google
                </span>
                -Bewertungen ({ratingFormatted} ★) →
              </span>
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {FEATURED_VOICES.map((item) => (
              <figure
                key={item.author}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-surface dark:bg-slate-900 p-5 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2">
                  <div
                    className="flex items-center gap-0.5 text-amber-400"
                    role="img"
                    aria-label="5 von 5 Sternen"
                  >
                    {[0, 1, 2, 3, 4].map((s) => (
                      <Star key={s} size={13} className="fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <blockquote className="text-sm leading-relaxed text-primary dark:text-slate-200">
                    „{item.quote}“
                  </blockquote>
                </div>
                <figcaption className="border-t border-slate-200/70 dark:border-white/10 pt-3 text-xs">
                  <span translate="no" className="notranslate font-semibold text-primary dark:text-white">
                    {item.author}
                  </span>
                  <span className="text-ink-muted"> · {item.context}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <ContactCta />
    </>
  );
}
