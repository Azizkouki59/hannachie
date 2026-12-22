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
    text: "Ich sage Ihnen vorab offen, ob sich ein Ersatzteil lohnt – fair, verständlich und ohne Kleingedrucktes.",
  },
] as const;

const FEATURED_VOICES = [
  {
    author: "Mathias Schulte",
    context: "Google Maps",
    quote:
      "Super ehrliche und faire Beratung und Arbeit! Ich würde jedes Mal dort wieder Hilfe holen.",
  },
  {
    author: "Roman Osinsky",
    context: "Google Maps",
    quote:
      'Herr Hannachi konnte schon am Telefon schnell und kostenfrei einen Tipp geben, wie wir unseren Geschirrspüler mit ein paar Handgriffen wieder zum Laufen bringen. So geht "Kundenbindung".',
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
      <section className="bg-white dark:bg-slate-950 pt-10 sm:pt-14 lg:pt-16 text-center">
        <div className="container-page">
          <p className="eyebrow">
            Über uns
          </p>
          <h1 className="type-display type-h1 mx-auto mt-3 max-w-[17ch] text-ink dark:text-white">
            Seit {yearsOfExperience} Jahren persönlich für Sie da
          </h1>
          <p className="type-lead mx-auto mt-5 max-w-[40ch] text-ink-muted dark:text-slate-300">
            <span translate="no" className="notranslate font-medium text-primary dark:text-white">
              {business.owner}
            </span>{" "}
            berät Sie in{" "}
            <span translate="no" className="notranslate">
              Osnabrück
            </span>{" "}
            zu Hausgeräten und Original-Ersatzteilen aller Marken – ehrlich, direkt und ohne Umwege.
          </p>
          <div className="mt-7 grid grid-cols-1 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-3 max-w-md sm:max-w-none mx-auto">
            <a
              href={business.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(35)}
              className="btn-whatsapp w-full sm:w-auto px-6"
            >
              <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
              <span>
                <span translate="no" className="notranslate">WhatsApp</span> schreiben
              </span>
            </a>
            <a
              href={place.phoneHref}
              onClick={() => triggerHapticFeedback(35)}
              className="btn-ghost w-full sm:w-auto px-6"
            >
              <span dir="ltr" translate="no" className="notranslate tabular-nums">
                {place.phoneDisplay}
              </span>
            </a>
          </div>

          <figure className="relative mx-auto mt-12 sm:mt-16 w-full max-w-[880px]">
            <div className="relative aspect-[4/5] sm:aspect-[3/2] w-full overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-surface-muted dark:bg-slate-900">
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
            <figcaption className="type-meta mt-3 text-ink-muted dark:text-slate-400">
              <span translate="no" className="notranslate">{business.owner}</span>, Alleininhaber.
            </figcaption>
          </figure>

          <dl className="mx-auto mt-12 sm:mt-16 pb-12 sm:pb-16 pt-8 border-t border-rule dark:border-white/10 grid max-w-3xl grid-cols-3 gap-3 sm:gap-6">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="sr-only">{f.label}</dt>
                <dd
                  dir="ltr"
                  translate="no"
                  className="notranslate type-heading text-[24px] sm:text-[38px] leading-none text-ink dark:text-white tabular-nums"
                >
                  {f.value}
                </dd>
                <dd className="mt-2 text-[12.5px] sm:text-[14px] leading-snug text-ink-muted dark:text-slate-400">
                  {f.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2. Story + quote */}
      <section className="section bg-surface dark:bg-slate-900/40">
        <div className="container-page">
          <div className="mx-auto max-w-3xl text-center">
            <blockquote>
              <p className="type-heading type-h2 text-ink dark:text-white">
                „Gute Beratung heißt für mich, ehrlich zu sagen, was sich wirklich lohnt.“
              </p>
              <footer className="type-body mt-4 text-ink-muted dark:text-slate-400">
                <span translate="no" className="notranslate">{business.owner}</span>
              </footer>
            </blockquote>
            <p className="type-body mx-auto mt-10 max-w-[60ch] text-ink-muted dark:text-slate-300 text-left sm:text-center">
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
              schriftlicher Verkäufergarantie.
            </p>
          </div>

          <figure className="mx-auto mt-12 sm:mt-14 max-w-[880px]">
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[14px] bg-surface-muted dark:bg-slate-900">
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
            <figcaption className="type-meta mt-3 text-center text-ink-muted dark:text-slate-400">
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
      <section className="section bg-white dark:bg-slate-950">
        <div className="container-page">
          <h2 className="type-heading type-h2 text-center text-ink dark:text-white">
            Worauf Sie sich verlassen können
          </h2>
          <div className="mt-12 sm:mt-16 grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_PRINCIPLES.map((item) => (
              <article
                key={item.num}
                className="panel-muted p-5 sm:p-6"
              >
                <h3 className="type-h3 text-ink dark:text-white">
                  {item.title}
                </h3>
                <p className="type-meta mt-3 text-[15px] text-ink-muted dark:text-slate-300">
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Customer voices */}
      <section className="section bg-surface dark:bg-slate-900/40">
        <div className="container-page">
          <div className="text-center">
            <h2 className="type-heading type-h2 text-ink dark:text-white">
              Was Kunden über uns schreiben
            </h2>
            <Link
              href="/kundenbewertungen"
              className="link-quiet type-body mt-4 inline-flex items-center gap-0.5 tabular-nums"
            >
              Alle {place.userRatingCount} Bewertungen ansehen
              <ChevronRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 sm:mt-14 grid gap-5 md:grid-cols-3">
            {FEATURED_VOICES.map((item) => (
              <figure
                key={item.author}
                className="panel flex flex-col justify-between gap-6"
              >
                <blockquote className="text-[18px] sm:text-[19px] leading-snug text-ink dark:text-white">
                  „{item.quote}“
                </blockquote>
                <figcaption className="type-meta text-ink-muted dark:text-slate-400">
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
