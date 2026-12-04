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

  const facts = [
    { value: String(business.founded), label: `Gegründet in ${business.city}` },
    { value: ratingFormatted, label: `${place.userRatingCount} Google-Bewertungen` },
    { value: "100 %", label: "Direkt vom Inhaber" },
  ];

  return (
    <>
      {/* 1. Founder hero */}
      <section className="bg-white dark:bg-black pt-14 sm:pt-20 lg:pt-24 text-center">
        <div className="container-page">
          <p className="text-[17px] sm:text-[21px] font-semibold text-[#bf4800] dark:text-[#ff9f0a]">
            Über uns
          </p>
          <h1 className="mx-auto mt-2 max-w-[14ch] text-[44px] min-[400px]:text-[52px] sm:text-[72px] lg:text-[80px] font-semibold leading-[1.04] tracking-[-0.035em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            Seit {yearsOfExperience} Jahren persönlich da.
          </h1>
          <p className="mx-auto mt-5 sm:mt-6 max-w-[36ch] text-[19px] sm:text-[24px] leading-snug text-[#6e6e73] dark:text-[#a1a1a6]">
            <span translate="no" className="notranslate text-[#1d1d1f] dark:text-[#f5f5f7]">
              {business.owner}
            </span>{" "}
            berät Sie zu Hausgeräten und Ersatzteilen aller Marken in{" "}
            <span translate="no" className="notranslate">
              Osnabrück
            </span>
            . Ehrlich und ohne Umwege.
          </p>
          <div className="mt-8 flex flex-col min-[420px]:flex-row items-center justify-center gap-3 sm:gap-4">
            <a
              href={business.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(35)}
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-7 text-[17px] text-white transition-colors"
            >
              <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
              <span translate="no" className="notranslate">WhatsApp</span>
            </a>
            <a
              href={place.phoneHref}
              onClick={() => triggerHapticFeedback(35)}
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center rounded-full border border-accent dark:border-accent-light px-7 text-[17px] text-accent dark:text-accent-light hover:bg-accent hover:text-white dark:hover:bg-accent-light dark:hover:text-black transition-colors"
            >
              <span dir="ltr" translate="no" className="notranslate tabular-nums">
                {place.phoneDisplay}
              </span>
            </a>
          </div>

          <figure className="relative mx-auto mt-12 sm:mt-16 w-full max-w-[880px]">
            <div className="relative aspect-[4/5] sm:aspect-[16/11] w-full overflow-hidden rounded-[28px] sm:rounded-[36px] bg-[#f5f5f7] dark:bg-[#1d1d1f]">
              <Image
                src={herrHannachiImage}
                alt="Kamal Hannachi – Inhaber für Elektrohaushaltsgeräte & Ersatzteile in Osnabrück"
                fill
                priority
                quality={95}
                placeholder="blur"
                blurDataURL={herrHannachiImage.blurDataURL}
                sizes="(max-width: 960px) 94vw, 880px"
                className="object-cover object-[50%_18%]"
              />
            </div>
            <figcaption className="mt-4 text-[14px] text-[#86868b]">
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
                  className="notranslate text-[30px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-none text-[#1d1d1f] dark:text-[#f5f5f7] tabular-nums"
                >
                  {f.value}
                </dd>
                <dd className="mt-2 text-[13px] sm:text-[15px] text-[#6e6e73] dark:text-[#a1a1a6]">
                  {f.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2. Story + quote */}
      <section className="py-20 sm:py-28 bg-[#f5f5f7] dark:bg-[#0a0a0a]">
        <div className="container-page">
          <div className="mx-auto max-w-3xl text-center">
            <blockquote>
              <p className="text-[32px] sm:text-[44px] lg:text-[52px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                „Gute Beratung heißt, ehrlich zu sagen, was sich wirklich lohnt.“
              </p>
              <footer className="mt-5 text-[17px] text-[#6e6e73] dark:text-[#a1a1a6]">
                <span translate="no" className="notranslate">{business.owner}</span>
              </footer>
            </blockquote>
            <p className="mx-auto mt-12 max-w-[60ch] text-[19px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6] text-left sm:text-center">
              Seit {business.founded} hilft{" "}
              <span translate="no" className="notranslate text-[#1d1d1f] dark:text-[#f5f5f7]">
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
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[28px] bg-slate-900">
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
            <figcaption className="mt-4 text-center text-[14px] text-[#86868b]">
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
      <section className="py-20 sm:py-28 bg-white dark:bg-black">
        <div className="container-page">
          <h2 className="text-center text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            Worauf Sie sich verlassen können.
          </h2>
          <div className="mt-12 sm:mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_PRINCIPLES.map((item) => (
              <article
                key={item.num}
                className="rounded-[28px] bg-[#f5f5f7] dark:bg-[#1d1d1f] p-7"
              >
                <h3 className="text-[21px] font-semibold tracking-[-0.02em] leading-snug text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {item.title}
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Customer voices */}
      <section className="py-20 sm:py-28 bg-[#f5f5f7] dark:bg-[#0a0a0a]">
        <div className="container-page">
          <div className="text-center">
            <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
              Was Kunden sagen.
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
                className="rounded-[28px] bg-white dark:bg-[#1d1d1f] p-7 flex flex-col justify-between gap-6"
              >
                <blockquote className="text-[19px] leading-snug tracking-[-0.01em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                  „{item.quote}“
                </blockquote>
                <figcaption className="text-[14px] text-[#6e6e73] dark:text-[#a1a1a6]">
                  <span translate="no" className="notranslate text-[#1d1d1f] dark:text-[#f5f5f7]">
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
