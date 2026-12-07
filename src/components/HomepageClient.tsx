"use client";
import { Suspense, lazy, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  ShoppingCart,
  ExternalLink,
  ArrowUpRight,
} from "lucide-react";
import { business, yearsOfExperience } from "@/data/site";
import type { RequestTypeId } from "@/components/RepairForm";
import type { InquiryMode } from "@/lib/repairRequest";
import { herrHannachiImage } from "@/data/images";
import { usePreloadHeroImages } from "@/lib/usePreloadHeroImages";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { triggerHapticFeedback } from "@/lib/haptics";
import AvailabilityBadge from "@/components/AvailabilityBadge";
import SparePartsShowcase from "@/components/SparePartsShowcase";
import partsPhoto from "@/assets/images/pillar_spare_parts_1795293956791.jpg";
import appliancesPhoto from "@/assets/images/markengeraete_showroom_atelier_1795860742361.jpg";
import showroomPhoto from "@/assets/images/showroom_fachhandel_studio_1795784878152.jpg";
import ratingPlatePhoto from "@/assets/images/typenschild_good_photo_1794912996684.jpg";

const GoogleReviewsSection = lazy(() =>
  import("@/components/GoogleReviewsSection").then((m) => ({
    default: m.GoogleReviewsSection,
  }))
);
const RepairForm = lazy(() => import("@/components/RepairForm"));

const BRANDS = [
  "Miele",
  "Bosch",
  "Siemens",
  "AEG",
  "Bauknecht",
  "Liebherr",
  "Neff",
  "Constructa",
  "Gaggenau",
  "Gorenje",
  "Beko",
  "Samsung",
];

type Offer = {
  title: string;
  lead: string;
  text: string;
  cta: string;
  requestType: RequestTypeId;
  prefillTopic: string;
  photo: string;
  alt: string;
};

const OFFERS: Offer[] = [
  {
    title: "Original-Ersatzteile",
    lead: "Exakt nach Typenschild bestimmt.",
    text: "Mit der E-Nr. Ihres Geräts finden wir das passende Teil, vom Türdichtungsring bis zur Laugenpumpe. Original oder in Markenqualität, für alle Fabrikate.",
    cta: "Teil anfragen",
    requestType: "check_parts",
    prefillTopic: "Ersatzteil nach Typenschild (E-Nr.) gesucht",
    photo: partsPhoto,
    alt: "Ersatzteile für Hausgeräte: Kugellager, Motor, Zulaufschlauch und Dichtung",
  },
  {
    title: "An- & Verkauf",
    lead: "Ausgewählte Markengeräte.",
    text: "Waschmaschinen, Trockner und Geschirrspüler bekannter Hersteller, mit schriftlicher Verkäufergarantie.",
    cta: "Geräte anfragen",
    requestType: "replacement_offer",
    prefillTopic: "Anfrage zu An- & Verkauf ausgewählter Markengeräte",
    photo: appliancesPhoto,
    alt: "Waschmaschine, Trockner und Geschirrspüler im Ausstellungsraum",
  },
  {
    title: "Fachberatung",
    lead: `Persönlich bei ${business.owner}.`,
    text: "Lohnt sich das Ersatzteil noch, oder ist ein anderes Gerät die bessere Wahl? Sie bekommen eine ehrliche Einschätzung.",
    cta: "Beratung anfragen",
    requestType: "check_parts",
    prefillTopic: "Persönliche Beratung zu meinem Elektrohaushaltsgerät",
    photo: showroomPhoto,
    alt: "Fachhandel mit Ersatzteilregal und Markengeräten",
  },
];

const PLATE_STEPS = [
  {
    title: "Typenschild finden",
    text: "Meist im Türrahmen, hinter der Sockelblende oder auf der Rückseite des Geräts.",
  },
  {
    title: "E-Nr. notieren oder fotografieren",
    text: "Ein scharfes Foto genügt. Wichtig sind E-Nr. bzw. Typ und FD-Nummer.",
  },
  {
    title: "An uns senden oder im Shop suchen",
    text: "Per WhatsApp schicken, wir bestimmen das Teil. Oder selbst im Ersatzteil-Shop nach dem Modell suchen.",
  },
];

export default function HomepageClient() {
  const { place, ratingFormatted } = useGoogleLivePlace();
  usePreloadHeroImages();
  const reduceMotion = useReducedMotion();

  const [formPrefillDevice, setFormPrefillDevice] = useState<string>("");
  const [formPrefillSymptom, setFormPrefillSymptom] = useState<string>("");
  const [formPrefillBrand, setFormPrefillBrand] = useState<string>("");
  const [inquiryMode] = useState<InquiryMode>("repair");
  const [selectedRequestType, setSelectedRequestType] =
    useState<RequestTypeId>("check_parts");
  const [selectionSeq, setSelectionSeq] = useState<number>(0);

  const scrollAndFocusForm = () => {
    const el = document.getElementById("anfrage");
    if (!el) return;
    el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    window.setTimeout(() => {
      const target =
        el.querySelector<HTMLElement>('[data-field="name"]') ||
        el.querySelector<HTMLElement>('[data-field="problem"]');
      target?.focus({ preventScroll: true });
    }, 420);
  };

  const openForm = (opts: { type?: RequestTypeId; topic?: string; brand?: string }) => {
    triggerHapticFeedback(35);
    if (opts.type) setSelectedRequestType(opts.type);
    setFormPrefillDevice("");
    setFormPrefillSymptom(opts.topic ?? "");
    setFormPrefillBrand(opts.brand ?? "");
    setSelectionSeq((n) => n + 1);
    scrollAndFocusForm();
  };

  const ease = [0.22, 1, 0.36, 1] as const;
  const [feature, ...secondary] = OFFERS;

  return (
    <>
      {/* ═══ 1 · HERO ═══════════════════════════════════════════════════════ */}
      <section className="relative overflow-x-clip bg-white dark:bg-slate-950">
        <div className="container-page grid gap-12 pt-10 pb-16 sm:pt-16 sm:pb-20 lg:grid-cols-12 lg:gap-10 lg:pt-20 lg:pb-24">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="lg:col-span-7 lg:pr-6 flex flex-col justify-center"
          >
            <AvailabilityBadge tone="light" className="self-start text-[14px]" />

            <h1 className="type-display mt-6 text-[40px] min-[400px]:text-[46px] sm:text-[64px] lg:text-[72px] text-ink dark:text-white">
              Ersatzteile und Hausgeräte aller Fabrikate.
            </h1>

            <p className="type-lead mt-6 max-w-[40ch] text-ink-muted dark:text-slate-300">
              Seit {business.founded} in{" "}
              <span translate="no" className="notranslate">{business.city}</span>: Original-Ersatzteile
              nach Typenschild, ausgewählte Markengeräte und ehrliche Beratung, persönlich bei{" "}
              <span translate="no" className="notranslate text-ink dark:text-white">
                {business.owner}
              </span>
              .
            </p>

            <div className="mt-9 flex flex-col min-[440px]:flex-row gap-3">
              <a
                href={place.phoneHref}
                onClick={() => triggerHapticFeedback(35)}
                data-testid="hero-call-btn"
                className="btn-primary min-h-[54px] px-6 text-[17px]"
              >
                <Phone size={18} aria-hidden="true" />
                <span dir="ltr" translate="no" className="notranslate tabular-nums">
                  {place.phoneDisplay}
                </span>
              </a>
              <a
                href={business.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHapticFeedback(50)}
                data-testid="hero-direct-whatsapp-btn"
                className="btn-ghost min-h-[54px] px-6 text-[17px]"
              >
                <MessageCircle size={18} className="text-signal" aria-hidden="true" />
                <span>
                  <span translate="no" className="notranslate">WhatsApp</span> schreiben
                </span>
              </a>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-[16px]">
              <button
                type="button"
                onClick={() => openForm({})}
                data-testid="hero-direct-form-btn"
                className="link-quiet cursor-pointer"
              >
                Anfrage schreiben
              </button>
              <a
                href={business.partsShopUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="hero-parts-shop-btn"
                className="link-quiet inline-flex items-center gap-1"
              >
                Ersatzteil-Shop
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          </motion.div>

          {/* Porträt mit Typenschild – das Markenzeichen */}
          <div className="lg:col-span-5 relative mx-auto w-full max-w-[440px] lg:max-w-none">
            <motion.figure
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, ease }}
              className="relative aspect-[4/5] w-full overflow-hidden rounded-[14px] bg-surface-muted dark:bg-slate-900"
            >
              <Image
                src={herrHannachiImage}
                alt="Kamal Hannachi, Inhaber, im Fachhandel für Elektrohaushaltsgeräte in Osnabrück"
                fill
                priority
                preload
                mobilePriority
                quality={92}
                placeholder="blur"
                blurDataURL={herrHannachiImage.blurDataURL}
                sizes="(max-width: 1024px) 440px, 480px"
                className="object-cover object-[50%_18%]"
              />
            </motion.figure>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 28, rotate: -2.5 }}
              animate={{ opacity: 1, y: 0, rotate: -1.2 }}
              transition={{ duration: 0.9, delay: 0.35, ease }}
              className="relative z-10 -mt-28 ml-4 mr-4 sm:ml-8 sm:mr-auto sm:max-w-[360px] lg:absolute lg:-left-16 lg:bottom-10 lg:m-0 lg:w-[360px]"
            >
              <RatingPlate rating={ratingFormatted} reviews={place.userRatingCount} phone={place.phoneDisplay} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══ 2 · MARKEN ═════════════════════════════════════════════════════ */}
      <section
        aria-labelledby="brands-heading"
        className="border-y border-rule dark:border-white/10 bg-surface dark:bg-slate-900/40"
      >
        <div className="container-page grid gap-5 py-8 sm:py-10 lg:grid-cols-12 lg:items-baseline">
          <h2
            id="brands-heading"
            className="lg:col-span-3 text-[15px] font-medium leading-snug text-ink-muted dark:text-slate-400"
            style={{ fontStretch: "100%", letterSpacing: 0 }}
          >
            Teile und Beratung für alle gängigen Marken
          </h2>
          <ul className="lg:col-span-9 flex flex-wrap gap-x-7 gap-y-2 sm:gap-x-9">
            {BRANDS.map((brand) => (
              <li key={brand}>
                <button
                  type="button"
                  onClick={() => openForm({ brand })}
                  title={`Anfrage zu ${brand} starten`}
                  className="notranslate cursor-pointer text-[20px] sm:text-[22px] font-semibold text-ink/55 dark:text-white/50 transition-colors hover:text-ink dark:hover:text-white"
                  style={{ fontStretch: "112%", letterSpacing: "-0.02em" }}
                  translate="no"
                >
                  {brand}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ═══ 3 · ANGEBOT ════════════════════════════════════════════════════ */}
      <section
        id="leistungen"
        aria-labelledby="offer-heading"
        className="bg-white dark:bg-slate-950 py-20 sm:py-28"
      >
        <div className="container-page">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2
              id="offer-heading"
              className="type-heading lg:col-span-7 text-[34px] sm:text-[48px] text-ink dark:text-white"
            >
              Alles für Ihr Gerät, an einem Ort.
            </h2>
            <p className="lg:col-span-5 max-w-[44ch] text-[17px] text-ink-muted dark:text-slate-400">
              Ein Ansprechpartner für Teile, Geräte und Rat. Termine nach Vereinbarung in{" "}
              <span translate="no" className="notranslate">{business.city}</span> und Umgebung.
            </p>
          </div>

          <div className="mt-12 sm:mt-16 grid gap-5 lg:grid-cols-12">
            <OfferTile offer={feature} featured onSelect={openForm} className="lg:col-span-6 lg:row-span-2" />
            {secondary.map((offer) => (
              <OfferTile key={offer.title} offer={offer} onSelect={openForm} className="lg:col-span-6" />
            ))}
          </div>
        </div>
      </section>

      {/* ═══ 4 · TYPENSCHILD-ANLEITUNG & SHOP ═══════════════════════════════ */}
      <section
        id="ersatzteil-shop"
        aria-labelledby="parts-shop-heading"
        className="scroll-mt-[60px] bg-primary text-white dark:bg-[#0b0f14]"
      >
        <div className="container-page grid gap-12 py-20 sm:py-28 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-6">
            <h2
              id="parts-shop-heading"
              className="type-heading text-[34px] sm:text-[48px]"
            >
              So finden Sie das passende Teil.
            </h2>
            <p className="type-lead mt-5 max-w-[42ch] text-white/70">
              Jedes Hausgerät hat ein Typenschild. Die Nummer darauf ist der Schlüssel zum richtigen
              Ersatzteil.
            </p>

            <ol className="mt-10 border-t border-white/15">
              {PLATE_STEPS.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-white/15 py-6">
                  <span
                    className="type-plate text-[28px] font-semibold leading-none text-white/40"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-[19px] font-semibold" style={{ fontStretch: "106%" }}>
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[16px] text-white/65">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-10 flex flex-col min-[440px]:flex-row gap-3">
              <a
                href={business.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHapticFeedback(35)}
                className="btn bg-white text-primary hover:bg-slate-200"
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>
                  Foto per <span translate="no" className="notranslate">WhatsApp</span> senden
                </span>
              </a>
              <a
                href={business.partsShopUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHapticFeedback(35)}
                data-testid="parts-shop-cta"
                className="btn-ghost-light"
              >
                <ShoppingCart size={18} aria-hidden="true" />
                Zum Ersatzteil-Shop
                <ExternalLink size={14} className="opacity-70" aria-hidden="true" />
              </a>
            </div>
            <p className="mt-6 max-w-[58ch] text-[13px] leading-relaxed text-white/50">
              Der Shop öffnet in einem neuen Tab und wird von unserem Partner{" "}
              <span translate="no" className="notranslate">euras</span> betrieben: rund 2&nbsp;Millionen
              Ersatz- und Zubehörteile aller Hersteller. Preise inkl. MwSt., zzgl. Versand.
            </p>
          </div>

          <figure className="lg:col-span-6 self-center">
            <div className="overflow-hidden rounded-[14px] bg-white/5">
              <img
                src={ratingPlatePhoto}
                alt="Typenschild einer Waschmaschine mit Typ- und FD-Nummer"
                loading="lazy"
                decoding="async"
                width={1200}
                height={896}
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="mt-4 text-[14px] text-white/55">
              Beispiel: Typenschild im Türrahmen einer Waschmaschine. Gesucht sind die Angaben
              hinter „Typ“ bzw. „E-Nr.“ und „FD“.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ═══ 5 · VERTRAUEN ══════════════════════════════════════════════════ */}
      <section
        id="ueber-uns-kurz"
        aria-labelledby="trust-heading"
        className="bg-surface dark:bg-slate-900/40 py-20 sm:py-28"
      >
        <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <h2
              id="trust-heading"
              className="type-heading text-[34px] sm:text-[44px] text-ink dark:text-white"
            >
              Läuft die Waschmaschine aus?
            </h2>
            <p className="mt-5 max-w-[42ch] text-[17px] text-ink-muted dark:text-slate-400">
              Streikt der Backofen oder kühlt der Kühlschrank nicht mehr richtig? Seit{" "}
              {yearsOfExperience} Jahren sind wir in der Region Ihr Ansprechpartner. Mit dem passenden
              Original-Ersatzteil und ehrlicher Beratung läuft Ihr Gerät oft schnell wieder.
            </p>
          </div>

          <dl className="lg:col-span-7 grid sm:grid-cols-2 border-t border-rule dark:border-white/10">
            {[
              {
                term: `${yearsOfExperience} Jahre Erfahrung`,
                desc: `Seit ${business.founded} finden wir für fast jedes Hausgerät die passende Lösung.`,
              },
              {
                term: "Keine versteckten Kosten",
                desc: "Sie wissen vorher, woran Sie sind. Wir verkaufen nur, was Sie wirklich brauchen.",
              },
              {
                term: `${ratingFormatted} von 5 Sternen`,
                desc: `Aus ${place.userRatingCount} Bewertungen auf Google.`,
                href: "#kundenstimmen",
              },
              {
                term: "Alle Fabrikate",
                desc: "Miele, Bosch, Siemens, AEG, Bauknecht und viele weitere Hersteller.",
              },
            ].map((f, i) => (
              <div
                key={f.term}
                className={`border-b border-rule dark:border-white/10 py-7 ${
                  i % 2 === 0 ? "sm:pr-8" : "sm:pl-8 sm:border-l"
                }`}
              >
                <dt
                  className="text-[22px] font-semibold text-ink dark:text-white"
                  style={{ fontStretch: "110%", letterSpacing: "-0.018em" }}
                >
                  {f.href ? (
                    <a href={f.href} className="hover:text-accent dark:hover:text-accent-light">
                      {f.term}
                    </a>
                  ) : (
                    f.term
                  )}
                </dt>
                <dd className="mt-2 text-[16px] text-ink-muted dark:text-slate-400">{f.desc}</dd>
              </div>
            ))}
          </dl>

          <figure className="lg:col-span-12 mt-4 grid gap-6 border-l-[3px] border-accent pl-6 sm:pl-10 lg:grid-cols-12">
            <blockquote
              className="lg:col-span-10 text-[24px] sm:text-[32px] font-medium leading-[1.25] text-ink dark:text-white"
              style={{ fontStretch: "108%", letterSpacing: "-0.02em" }}
            >
              „Wir verkaufen Ihnen nur das, was Sie auch wirklich brauchen.“
            </blockquote>
            <figcaption className="lg:col-span-12 flex items-center gap-3 text-[15px] text-ink-muted dark:text-slate-400">
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full">
                <Image
                  src={herrHannachiImage}
                  alt=""
                  fill
                  loading="lazy"
                  decoding="async"
                  className="object-cover object-[50%_20%]"
                  sizes="44px"
                />
              </span>
              <span>
                <span translate="no" className="notranslate block font-semibold text-ink dark:text-white">
                  {business.owner}
                </span>
                Inhaber
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Ersatzteile auf Lager (aus dem Admin) – nur sichtbar, wenn etwas vorrätig ist */}
      <SparePartsShowcase />

      {/* ═══ 6 · BEWERTUNGEN ════════════════════════════════════════════════ */}
      <Suspense
        fallback={
          <section id="kundenstimmen" aria-busy="true" className="bg-white dark:bg-slate-950 py-16">
            <div className="container-page">
              <div className="h-[320px] w-full rounded-[14px] border border-rule dark:border-white/10" />
            </div>
          </section>
        }
      >
        <GoogleReviewsSection />
      </Suspense>

      {/* ═══ 7 · ANFRAGE ════════════════════════════════════════════════════ */}
      <section
        id="anfrage"
        aria-labelledby="request-heading"
        className="scroll-mt-[60px] border-t border-rule dark:border-white/10 bg-surface dark:bg-slate-900/40 py-20 sm:py-28"
      >
        <div className="container-page">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end mb-10 sm:mb-14">
            <h2
              id="request-heading"
              className="type-heading lg:col-span-7 text-[34px] sm:text-[48px] text-ink dark:text-white"
            >
              Anfrage senden.
            </h2>
            <p className="lg:col-span-5 max-w-[44ch] text-[17px] text-ink-muted dark:text-slate-400">
              Gerät, Marke und E-Nr. angeben. Ihre Nachricht öffnet sich danach direkt in{" "}
              <span translate="no" className="notranslate">WhatsApp</span>.
            </p>
          </div>

          <div className="grid gap-6 lg:gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8 min-w-0 w-full">
              <Suspense
                fallback={
                  <div
                    aria-busy="true"
                    className="min-h-[380px] w-full rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900"
                  />
                }
              >
                <RepairForm
                  defaultDevice={formPrefillDevice}
                  defaultSymptom={formPrefillSymptom}
                  defaultBrand={formPrefillBrand}
                  defaultMode={inquiryMode}
                  defaultRequestType={selectedRequestType}
                  selectionSeq={selectionSeq}
                />
              </Suspense>
            </div>

            <aside className="lg:col-span-4 min-w-0 w-full lg:sticky lg:top-[88px]">
              <div className="rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 p-6 sm:p-7">
                <div className="flex items-center gap-4">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full">
                    <Image
                      src={herrHannachiImage}
                      alt="Kamal Hannachi"
                      fill
                      loading="lazy"
                      decoding="async"
                      placeholder="blur"
                      blurDataURL={herrHannachiImage.blurDataURL}
                      className="object-cover object-[50%_20%]"
                      sizes="56px"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3
                      translate="no"
                      className="notranslate text-[19px] font-semibold text-ink dark:text-white"
                    >
                      {business.owner}
                    </h3>
                    <p className="text-[14px] text-ink-muted dark:text-slate-400">
                      Inhaber, seit {business.founded}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-2.5">
                  <a
                    href={place.phoneHref}
                    onClick={() => triggerHapticFeedback(35)}
                    className="btn-primary w-full"
                  >
                    <Phone size={16} aria-hidden="true" />
                    <span dir="ltr" translate="no" className="notranslate tabular-nums">
                      {place.phoneDisplay}
                    </span>
                  </a>
                  <a
                    href={business.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => triggerHapticFeedback(35)}
                    className="btn-ghost w-full"
                  >
                    <MessageCircle size={16} className="text-signal" aria-hidden="true" />
                    <span>
                      <span translate="no" className="notranslate">WhatsApp</span> schreiben
                    </span>
                  </a>
                </div>

                <dl className="mt-6 space-y-3 border-t border-rule dark:border-white/10 pt-5 text-[15px] text-ink-muted dark:text-slate-400">
                  <div className="flex gap-3">
                    <dt className="sr-only">Termine</dt>
                    <Clock size={16} className="mt-1 shrink-0" aria-hidden="true" />
                    <dd>Termine nur nach Vereinbarung</dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="sr-only">Adresse</dt>
                    <MapPin size={16} className="mt-1 shrink-0" aria-hidden="true" />
                    <dd>
                      <span translate="no" className="notranslate">
                        {business.street}, {business.zip} {business.city}
                      </span>
                      <br />
                      <Link href="/kontakt" className="link-quiet">
                        Anfahrt
                      </Link>
                    </dd>
                  </div>
                </dl>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}

/* ─── Typenschild: Firmendaten im Format eines Geräte-Typenschilds ─── */
function RatingPlate({
  rating,
  reviews,
  phone,
}: {
  rating: string;
  reviews: number;
  phone: string;
}) {
  const rows: Array<[string, string]> = [
    ["Inhaber", business.owner],
    ["Seit", String(business.founded)],
    ["Ort", `${business.street.replace("Straße", "Str.")}, ${business.zip} ${business.city}`],
    ["Telefon", phone],
    ["Google", `${rating} / 5 aus ${reviews} Bewertungen`],
  ];
  return (
    <div className="plate px-5 pt-5 pb-4 sm:px-6" role="group" aria-label="Firmendaten">
      <span className="plate-rivet left-2 top-2" aria-hidden="true" />
      <span className="plate-rivet right-2 top-2" aria-hidden="true" />
      <span className="plate-rivet left-2 bottom-2" aria-hidden="true" />
      <span className="plate-rivet right-2 bottom-2" aria-hidden="true" />

      <div className="flex items-baseline justify-between gap-3 border-b plate-rule pb-2.5">
        <span
          translate="no"
          className="notranslate text-[22px] font-bold leading-none"
          style={{ fontStretch: "120%", letterSpacing: "-0.02em" }}
        >
          Hannachi
        </span>
        <span className="type-plate text-[12px] font-medium opacity-70">
          {business.city}
        </span>
      </div>
      <p className="type-plate mt-2 text-[12px] font-medium opacity-80">
        Elektrohaushaltsgeräte &amp; Ersatzteile
      </p>

      <dl className="type-plate mt-3 grid grid-cols-[4.75rem_1fr] gap-x-3 gap-y-1 text-[13px] leading-snug">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="opacity-60">{k}</dt>
            <dd translate="no" className="notranslate font-semibold">
              {v}
            </dd>
          </div>
        ))}
      </dl>

      <p className="type-plate mt-3 border-t plate-rule pt-2 text-[11.5px] leading-snug opacity-70">
        Halten Sie das Typenschild Ihres Geräts bereit. Mit der E-Nr. finden wir das passende Teil.
      </p>
    </div>
  );
}

/* ─── Angebots-Kachel: hervorgehoben (groß, Bild oben) oder kompakt (Bild seitlich) ─── */
function OfferTile({
  offer,
  featured = false,
  onSelect,
  className = "",
}: {
  offer: Offer;
  featured?: boolean;
  onSelect: (opts: { type?: RequestTypeId; topic?: string }) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect({ type: offer.requestType, topic: offer.prefillTopic })}
      className={`group flex h-full cursor-pointer overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 text-left transition-[border-color,box-shadow] duration-200 hover:border-ink/30 hover:shadow-card-hover dark:hover:border-white/30 ${
        featured ? "flex-col" : "flex-col sm:flex-row"
      } ${className}`}
    >
      <div
        className={`overflow-hidden bg-surface-muted dark:bg-slate-800 ${
          featured ? "aspect-[16/10] w-full lg:aspect-auto lg:flex-1 lg:min-h-[280px]" : "aspect-[16/10] w-full sm:aspect-auto sm:w-[42%] sm:shrink-0"
        }`}
      >
        <img
          src={offer.photo}
          alt={offer.alt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
        />
      </div>
      <div className={`flex flex-col ${featured ? "p-7 sm:p-9" : "flex-1 p-6 sm:p-7"}`}>
        <h3
          className={`type-heading text-ink dark:text-white ${featured ? "text-[30px] sm:text-[36px]" : "text-[24px]"}`}
        >
          {offer.title}
        </h3>
        <p className="mt-1 text-[16px] font-medium text-ink dark:text-slate-200">{offer.lead}</p>
        <p className={`mt-3 text-[15.5px] text-ink-muted dark:text-slate-400 ${featured ? "max-w-[52ch]" : ""}`}>
          {offer.text}
        </p>
        <span className="mt-auto pt-6 inline-flex items-center gap-1.5 text-[16px] font-medium text-accent dark:text-accent-light">
          <span className="underline decoration-1 underline-offset-4 decoration-current/35 group-hover:decoration-current">
            {offer.cta}
          </span>
          <ArrowUpRight size={16} aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
}
