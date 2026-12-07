"use client";

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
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
    title: "Direkt beim Inhaber",
    text: "Kein Callcenter und kein Weiterverbinden. Sie sprechen bei jeder Anfrage direkt mit Kamal Hannachi.",
  },
  {
    num: "02",
    title: "Ersatzteile für alle Marken",
    text: `Original- und Qualitätsteile nach der E-Nummer für ${sparePartsBrands
      .slice(0, 5)
      .map((b) => b.name)
      .join(", ")} und viele weitere Hersteller.`,
  },
  {
    num: "03",
    title: "Ausgewählte Markengeräte",
    text: "Auf Anfrage habe ich auch ausgewählte Markengeräte da, natürlich mit schriftlicher Verkäufergarantie.",
  },
  {
    num: "04",
    title: "Ehrlich und auf Augenhöhe",
    text: "Ich sage Ihnen vorab offen, ob sich ein Ersatzteil lohnt, fair, verständlich und ohne Kleingedrucktes.",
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

  const facts = [
    { value: String(business.founded), label: `Gegründet in ${business.city}` },
    { value: ratingFormatted, label: `${place.userRatingCount} Google-Bewertungen` },
    { value: "100 %", label: "Direkt vom Inhaber" },
  ];

  return (
    <>
      {/* 1. Founder hero */}
      <section className="bg-white dark:bg-slate-950 pt-14 sm:pt-20 lg:pt-24 text-center">
        <div className="container-page">
          <p className="text-[16px] sm:text-[18px] font-semibold tracking-wide text-accent dark:text-accent-light">
            Über uns
          </p>
          <h1 className="mx-auto mt-2 max-w-[14ch] text-[44px] min-[400px]:text-[52px] sm:text-[72px] lg:text-[80px] font-semibold leading-[1.04] tracking-[-0.035em] text-primary dark:text-slate-100">
            Seit {yearsOfExperience} Jahren persönlich für Sie da
          </h1>
          <p className="mx-auto mt-5 sm:mt-6 max-w-[38ch] text-[19px] sm:text-[24px] leading-snug text-ink-muted dark:text-slate-300">
            <span translate="no" className="notranslate font-medium text-primary dark:text-white">
              {business.owner}
            </span>{" "}
            berät Sie in{" "}
            <span translate="no" className="notranslate">
              Osnabrück
            </span>{" "}
            zu Hausgeräten und Original-Ersatzteilen aller Marken, ehrlich, direkt und ohne Umwege.
          </p>
          <div className="mt-8 flex flex-col min-[420px]:flex-row items-center justify-center gap-3 sm:gap-4">
            <a
              href={business.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(35)}
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center gap-2 rounded-[8px] bg-accent hover:bg-accent-hover px-7 text-[17px] font-medium text-white transition-colors"
            >
              <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
              <span translate="no" className="notranslate">WhatsApp</span>
            </a>
            <a
              href={place.phoneHref}
              onClick={() => triggerHapticFeedback(35)}
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center rounded-[8px] border border-accent dark:border-accent-light px-7 text-[17px] font-medium text-accent dark:text-accent-light hover:bg-accent hover:text-white dark:hover:bg-accent-light dark:hover:text-slate-950 transition-colors"
            >
              <span dir="ltr" translate="no" className="notranslate tabular-nums">
                {place.phoneDisplay}
              </span>
            </a>
          </div>

          <figure className="relative mx-auto mt-12 sm:mt-16 w-full max-w-[880px]">
            <div className="relative aspect-[4/5] sm:aspect-[16/11] w-full overflow-hidden rounded-[14px] sm:rounded-[36px] bg-surface dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10">
              <Image
                src={herrHannachiImage}
                alt="Kamal Hannachi, Inhaber für Elektrohaushaltsgeräte & Ersatzteile in Osnabrück"
                fill
                priority
                quality={95}
                placeholder="blur"
                blurDataURL={herrHannachiImage.blurDataURL}
                sizes="(max-width: 960px) 94vw, 880px"
                className="object-cover object-[50%_18%]"
              />
            </div>
            <figcaption className="mt-4 text-[14px] text-ink-faint dark:text-slate-400">
              <span translate="no" className="notranslate">{business.owner}</span>, Alleininhaber.
            </figcaption>
          </figure>

          <dl className="mx-auto mt-16 sm:mt-20 pb-16 sm:pb-24 grid max-w-3xl grid-cols-3 gap-6">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="sr-only">{f.label}</dt>
                <dd
                  dir="ltr"
                  translate="no"
                  className="notranslate text-[30px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-none text-primary dark:text-slate-100 tabular-nums"
                >
                  {f.value}
                </dd>
                <dd className="mt-2 text-[13px] sm:text-[15px] text-ink-muted dark:text-slate-400">
                  {f.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2. Story + quote */}
      <section className="py-20 sm:py-28 bg-surface dark:bg-slate-900/50">
        <div className="container-page">
          <div className="mx-auto max-w-3xl text-center">
            <blockquote>
              <p className="text-[32px] sm:text-[44px] lg:text-[52px] font-semibold leading-[1.1] tracking-[-0.03em] text-primary dark:text-slate-100">
                „Gute Beratung heißt für mich, ehrlich zu sagen, was sich wirklich lohnt.“
              </p>
              <footer className="mt-5 text-[17px] text-ink-muted dark:text-slate-400">
                <span translate="no" className="notranslate">{business.owner}</span>
              </footer>
            </blockquote>
            <p className="mx-auto mt-12 max-w-[60ch] text-[19px] leading-relaxed text-ink-muted dark:text-slate-300 text-left sm:text-center">
              Seit {business.founded} hilft{" "}
              <span translate="no" className="notranslate font-medium text-primary dark:text-white">
                {business.owner}
              </span>{" "}
              Haushalten in{" "}
              <span translate="no" className="notranslate">Osnabrück</span> und Umgebung bei
              Waschmaschinen, Geschirrspülern, Kühlschränken, Trocknern und Herden. Mit
              Original-Ersatzteilen für{" "}
              <span translate="no" className="notranslate">{brands.join(", ")}</span> &amp;{" "}
              <span translate="no" className="notranslate">Liebherr</span> sowie ausgewählten
              Markengeräten inklusive{" "}
              <Link
                href="/impressum#garantie"
                className="text-accent dark:text-accent-light hover:underline"
              >
                schriftlicher Verkäufergarantie
              </Link>
              .
            </p>
          </div>

          <figure className="mx-auto mt-16 max-w-[880px]">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] bg-slate-900 border border-primary/[0.08] dark:border-white/10">
              <Image
                src={ladenArchivImage}
                alt="Archivbild: früheres Hannachi-Ladengeschäft in Osnabrück mit Hausgeräten im Schaufenster und Firmenwagen"
                fill
                quality={90}
                placeholder="blur"
                blurDataURL={ladenArchivImage.blurDataURL}
                sizes="(max-width: 960px) 94vw, 880px"
                className="object-cover object-center"
              />
            </div>
            <figcaption className="mt-4 text-center text-[14px] text-ink-faint dark:text-slate-400">
              Archivbild: das frühere Ladengeschäft. Heute finden Sie uns in der{" "}
              <span translate="no" className="notranslate">
                {business.street}, {business.zip} {business.city}
              </span>
              .{" "}
              <Link href="/kontakt" className="text-accent dark:text-accent-light hover:underline">
                Anfahrt
              </Link>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* 3. Principles */}
      <section className="py-20 sm:py-28 bg-white dark:bg-slate-950">
        <div className="container-page">
          <h2 className="text-center text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-primary dark:text-slate-100">
            Worauf Sie sich verlassen können
          </h2>
          <div className="mt-12 sm:mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_PRINCIPLES.map((item) => (
              <article
                key={item.num}
                className="rounded-[14px] border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-900 p-7"
              >
                <h3 className="text-[21px] font-semibold tracking-[-0.02em] leading-snug text-primary dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-muted dark:text-slate-300">
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Customer voices */}
      <section className="py-20 sm:py-28 bg-surface dark:bg-slate-900/50">
        <div className="container-page">
          <div className="text-center">
            <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-primary dark:text-slate-100">
              Was Kunden über uns schreiben
            </h2>
            <Link
              href="/kundenbewertungen"
              className="mt-4 inline-flex items-center gap-0.5 text-[17px] text-accent dark:text-accent-light hover:underline tabular-nums"
            >
              Alle {place.userRatingCount} Bewertungen ansehen
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {FEATURED_VOICES.map((item) => (
              <figure
                key={item.author}
                className="rounded-[14px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-7 flex flex-col justify-between gap-6"
              >
                <blockquote className="text-[19px] leading-snug tracking-[-0.01em] text-primary dark:text-slate-100">
                  „{item.quote}“
                </blockquote>
                <figcaption className="text-[14px] text-ink-muted dark:text-slate-400">
                  <span translate="no" className="notranslate font-medium text-primary dark:text-slate-100">
                    {item.author}
                  </span>
                  , {item.context}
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
