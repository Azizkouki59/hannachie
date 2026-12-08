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
import AppliancesShowcase from "@/components/AppliancesShowcase";
import SparePartsShowcase from "@/components/SparePartsShowcase";
import PartnersShowcase from "@/components/PartnersShowcase";
import CardPhoto from "@/components/CardPhoto";
import TypePlateHelper from "@/components/TypePlateHelper";
import { usePartsShop } from "@/lib/usePartners";
import { useEffectiveContact, useSiteContent } from "@/lib/useSiteStatus";
import appliancesPhoto from "@/assets/images/markengeraete_showroom_atelier_1795860742361.jpg";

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
  photoSet?: string;
  /** object-position, damit das Motiv im 3:2-Rahmen sitzt */
  focus?: string;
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
    photo: "/images/site/ersatzteile-1200.webp",
    photoSet: "/images/site/ersatzteile-640.webp 640w, /images/site/ersatzteile-1200.webp 1200w",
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
    focus: "50% 60%",
    alt: "Waschmaschine, Trockner und Geschirrspüler im Ausstellungsraum",
  },
  {
    title: "Fachberatung",
    lead: `Persönlich bei ${business.owner}.`,
    text: "Lohnt sich das Ersatzteil noch, oder ist ein anderes Gerät die bessere Wahl? Sie bekommen eine ehrliche Einschätzung.",
    cta: "Beratung anfragen",
    requestType: "check_parts",
    prefillTopic: "Persönliche Beratung zu meinem Elektrohaushaltsgerät",
    photo: "/images/showroom-960w.webp",
    photoSet: "/images/showroom-480w.webp 480w, /images/showroom-960w.webp 960w, /images/showroom-1600w.webp 1600w",
    focus: "45% 60%",
    alt: "Beratungsplatz mit Ersatzteilregal und Waschmaschinen im Fachhandel",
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
  const content = useSiteContent();
  const contact = useEffectiveContact(place.phoneDisplay, place.phoneHref);
  const partsShop = usePartsShop();
  const shopUrl = partsShop.url || business.partsShopUrl;
  const shopPartner = partsShop.name || business.partsShopPartner;
  const brands = content.brands.length > 0 ? content.brands : BRANDS;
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

  return (
    <>
      {/* ═══ 1 · HERO ═══════════════════════════════════════════════════════ */}
      <section className="relative overflow-x-clip bg-white dark:bg-slate-950">
        <div className="container-page grid gap-7 pt-5 pb-10 sm:gap-8 sm:pt-8 sm:pb-12 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-10 lg:pb-14">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="lg:col-span-7 lg:pr-4 flex flex-col justify-center"
          >
            <h1 className="type-display type-h1 text-ink dark:text-white">
              {content.heroTitle || "Ersatzteile und Hausgeräte aller Fabrikate."}
            </h1>

            <p className="type-lead mt-4 max-w-[42ch] text-ink-muted dark:text-slate-300">
              {content.heroSubtitle || (
                <>
                  Seit {business.founded} in{" "}
                  <span translate="no" className="notranslate">{business.city}</span>: Original-Ersatzteile
                  nach Typenschild, ausgewählte Markengeräte und ehrliche Beratung, persönlich bei{" "}
                  <span translate="no" className="notranslate text-ink dark:text-white">
                    {business.owner}
                  </span>
                  .
                </>
              )}
            </p>

            <div className="mt-6 grid grid-cols-1 min-[440px]:grid-cols-2 sm:flex sm:flex-wrap gap-3">
              <a
                href={contact.phoneHref}
                onClick={() => triggerHapticFeedback(35)}
                data-testid="hero-call-btn"
                className="btn-primary min-h-[52px] px-6 text-[17px]"
              >
                <Phone size={18} aria-hidden="true" />
                <span dir="ltr" translate="no" className="notranslate tabular-nums">
                  {contact.phoneDisplay}
                </span>
              </a>
              <a
                href={business.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHapticFeedback(50)}
                data-testid="hero-direct-whatsapp-btn"
                className="btn-ghost min-h-[52px] px-6 text-[17px]"
              >
                <MessageCircle size={18} className="text-signal" aria-hidden="true" />
                <span>
                  <span translate="no" className="notranslate">WhatsApp</span> schreiben
                </span>
              </a>
            </div>

            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-ink-muted dark:text-slate-400">
              <span>oder</span>
              <button
                type="button"
                onClick={() => openForm({})}
                data-testid="hero-direct-form-btn"
                className="link-quiet cursor-pointer"
              >
                Anfrage schreiben
              </button>
              {partsShop.enabled && (
                <>
                  <span aria-hidden="true">·</span>
                  <a
                    href={shopUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="hero-parts-shop-btn"
                    title={`Ersatzteil-Shop · Partner: ${shopPartner} (öffnet extern)`}
                    aria-label={`Ersatzteil-Shop – Partner-Shop von ${shopPartner} (öffnet in neuem Tab)`}
                    className="link-quiet inline-flex items-center gap-1"
                  >
                    Ersatzteil-Shop
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                </>
              )}
            </p>

            <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-rule pt-4 text-center sm:mt-7 sm:gap-6 sm:pt-5 sm:text-left dark:border-white/10">
              <div>
                <dt className="text-[12px] font-medium text-ink-faint dark:text-slate-400">Erfahrung</dt>
                <dd className="mt-0.5 text-[14px] sm:text-[17px] font-semibold text-ink dark:text-white tabular-nums">
                  Seit {business.founded}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-ink-faint dark:text-slate-400">Ersatzteile</dt>
                <dd className="mt-0.5 text-[14px] sm:text-[17px] font-semibold text-ink dark:text-white">
                  Alle Marken
                </dd>
              </div>
              <div>
                <dt className="text-[12px] font-medium text-ink-faint dark:text-slate-400">Bewertung</dt>
                <dd className="mt-0.5 text-[14px] sm:text-[17px] font-semibold text-ink dark:text-white tabular-nums">
                  <a href="#kundenstimmen" className="hover:text-accent dark:hover:text-accent-light transition-colors">
                    {ratingFormatted} ★ ({place.userRatingCount})
                  </a>
                </dd>
              </div>
            </dl>
          </motion.div>

          {/* Porträt mit Erreichbarkeit darüber & bündigem Typenschild darunter */}
          <div className="lg:col-span-5 mx-auto w-full max-w-[440px] lg:ml-auto lg:max-w-[430px]">
            <div className="mb-2.5 flex min-h-[40px]">
              <AvailabilityBadge
                tone="light"
                variant="pill"
                className="w-full justify-center text-[13px] shadow-[0_1px_0_rgba(22,27,34,0.04)] sm:text-[14px]"
              />
            </div>

            <motion.figure
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, ease }}
              className="relative aspect-[5/4] w-full overflow-hidden rounded-[12px] border border-rule bg-surface-muted shadow-[0_14px_32px_-22px_rgba(22,27,34,0.22)] dark:border-white/10 dark:bg-slate-900"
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
                sizes="(max-width: 1024px) 440px, 430px"
                className="object-cover object-[50%_15%]"
              />
            </motion.figure>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.15, ease }}
              className="mt-2.5 w-full"
            >
              <RatingPlate
                rating={ratingFormatted}
                reviews={place.userRatingCount}
                phone={contact.phoneDisplay}
                phoneHref={contact.phoneHref}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ═══ 2 · MARKEN ═════════════════════════════════════════════════════ */}
      {content.sections.showBrands && (
      <section
        aria-labelledby="brands-heading"
        className="border-y border-rule dark:border-white/10 bg-surface dark:bg-slate-900/40"
      >
        <div className="container-page grid gap-5 py-7 sm:py-8 lg:grid-cols-12 lg:items-center lg:gap-8">
          <h2
            id="brands-heading"
            className="lg:col-span-4 text-center lg:text-left text-[15px] font-medium leading-snug text-ink-muted dark:text-slate-300"
            style={{ fontStretch: "100%", letterSpacing: 0 }}
          >
            Teile und Beratung für alle gängigen Marken
          </h2>
          <ul className="lg:col-span-8 grid grid-cols-3 sm:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-2.5 sm:gap-y-3 items-center">
            {brands.map((brand) => (
              <li key={brand} className="flex justify-center lg:justify-start">
                <button
                  type="button"
                  onClick={() => openForm({ brand })}
                  title={`Anfrage zu ${brand} starten`}
                  className="notranslate cursor-pointer py-1 text-[17px] min-[390px]:text-[18px] sm:text-[20px] lg:text-[21px] font-semibold text-ink/80 dark:text-white/80 transition-colors hover:text-accent dark:hover:text-accent-light whitespace-nowrap"
                  style={{ fontStretch: "106%", letterSpacing: "-0.015em" }}
                  translate="no"
                >
                  {brand}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
      )}

      {/* ═══ 3 · ANGEBOT ════════════════════════════════════════════════════ */}
      <section
        id="leistungen"
        aria-labelledby="offer-heading"
        className="section bg-white dark:bg-slate-950"
      >
        <div className="container-page">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2
              id="offer-heading"
              className="type-heading type-h2 lg:col-span-7 text-ink dark:text-white"
            >
              Alles für Ihr Gerät, an einem Ort.
            </h2>
            <p className="type-body lg:col-span-5 max-w-[44ch] text-ink-muted dark:text-slate-400">
              Ein Ansprechpartner für Teile, Geräte und Rat. Termine nach Vereinbarung in{" "}
              <span translate="no" className="notranslate">{business.city}</span> und Umgebung.
            </p>
          </div>

          <div className="mt-7 sm:mt-10 grid gap-5 md:grid-cols-3">
            {OFFERS.map((offer) => (
              <OfferTile key={offer.title} offer={offer} onSelect={openForm} />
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
        <div className="container-page section grid gap-8 sm:gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:col-span-6">
            <h2
              id="parts-shop-heading"
              className="type-heading type-h2"
            >
              So finden Sie das passende Teil.
            </h2>
            <p className="type-lead mt-4 max-w-[42ch] text-white/80">
              Jedes Hausgerät hat ein Typenschild. Die Nummer darauf ist der Schlüssel zum richtigen
              Ersatzteil.
            </p>

            <ol className="mt-7 border-t border-white/15">
              {PLATE_STEPS.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-4 border-b border-white/15 py-5">
                  <span
                    className="type-plate text-[26px] font-semibold leading-none text-white/50"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="type-h3 text-[18px] sm:text-[19px] text-white">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[15.5px] leading-relaxed text-white/75">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>

            {partsShop.enabled && (
              <div className="mt-7 rounded-[14px] border border-white/15 bg-white/[0.05] p-5 sm:p-6">
                <div className="flex flex-col min-[440px]:flex-row gap-3">
                  <a
                    href={shopUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => triggerHapticFeedback(35)}
                    data-testid="parts-shop-cta"
                    aria-label={`Zum Ersatzteil-Shop von Partner ${shopPartner} (öffnet in neuem Tab)`}
                    className="btn-ghost-light w-full sm:w-auto"
                  >
                    <ShoppingCart size={18} aria-hidden="true" />
                    Zum Ersatzteil-Shop
                    <ExternalLink size={14} className="opacity-75" aria-hidden="true" />
                  </a>
                </div>
                <p className="mt-4 max-w-[58ch] text-[13px] leading-relaxed text-white/75">
                  Der{" "}
                  <span translate="no" className="notranslate font-semibold text-white">
                    Partner-Shop von {shopPartner}
                  </span>{" "}
                  öffnet extern in einem neuen Tab:{" "}
                  {partsShop.note || "rund 2 Millionen Ersatz- und Zubehörteile aller Hersteller. Preise inkl. MwSt., zzgl. Versand."}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 flex flex-col gap-6">
            <figure>
              <CardPhoto
                src="/images/site/typenschild-1200.webp"
                srcSet="/images/site/typenschild-640.webp 640w, /images/site/typenschild-1200.webp 1200w"
                sizes="(min-width: 1024px) 560px, 100vw"
                alt="Typenschild einer Waschmaschine mit Typ- und FD-Nummer"
                aspect="aspect-[16/9]"
                position="50% 45%"
                className="rounded-[14px] border border-white/10 bg-white/5"
              />
              <figcaption className="type-meta mt-3 text-white/70">
                Beispiel: Typenschild im Türrahmen einer Waschmaschine. Gesucht sind die Angaben
                hinter „Typ“ bzw. „E-Nr.“ und „FD“.
              </figcaption>
            </figure>
            <TypePlateHelper onTransfer={({ brand, topic }) => openForm({ type: "check_parts", brand, topic })} />
          </div>
        </div>
      </section>

      {/* ═══ 5 · VERTRAUEN ══════════════════════════════════════════════════ */}
      <section
        id="ueber-uns-kurz"
        aria-labelledby="trust-heading"
        className="section bg-surface dark:bg-slate-900/40"
      >
        <div className="container-page grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <h2
              id="trust-heading"
              className="type-heading type-h2 text-ink dark:text-white"
            >
              Läuft die Waschmaschine aus?
            </h2>
            <p className="type-body mt-4 max-w-[42ch] text-ink-muted dark:text-slate-400">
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
                className={`border-b border-rule dark:border-white/10 py-5 ${
                  i % 2 === 0 ? "sm:pr-8" : "sm:pl-8 sm:border-l"
                }`}
              >
                <dt
                  className="text-[21px] font-semibold text-ink dark:text-white"
                  style={{ fontStretch: "106%", letterSpacing: "-0.015em" }}
                >
                  {f.href ? (
                    <a href={f.href} className="hover:text-accent dark:hover:text-accent-light">
                      {f.term}
                    </a>
                  ) : (
                    f.term
                  )}
                </dt>
                <dd className="mt-1.5 text-[15px] sm:text-[16px] text-ink-muted dark:text-slate-400">{f.desc}</dd>
              </div>
            ))}
          </dl>

          <figure className="lg:col-span-12 mt-2 rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-card">
            <div className="grid gap-5 border-l-[3px] border-accent pl-4 sm:pl-6 lg:grid-cols-12">
              <blockquote
                className="lg:col-span-11 text-[22px] sm:text-[28px] lg:text-[30px] font-medium leading-[1.3] text-ink dark:text-white"
                style={{ fontStretch: "104%", letterSpacing: "-0.015em" }}
              >
                „{content.quoteText || "Wir verkaufen Ihnen nur das, was Sie auch wirklich brauchen."}“
              </blockquote>
              <figcaption className="lg:col-span-12 flex items-center gap-3 text-[15px] text-ink-muted dark:text-slate-400">
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full ring-1 ring-rule dark:ring-white/15">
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
            </div>
          </figure>
        </div>
      </section>

      {/* Ausgewählte Markengeräte auf Lager (aus dem Admin) */}
      <AppliancesShowcase />

      {/* Ersatzteile auf Lager (aus dem Admin) – nur sichtbar, wenn etwas vorrätig ist */}
      <SparePartsShowcase />

      {/* Partner & Kooperationen (aus dem Admin) – nur sichtbar, wenn aktive Partner hinterlegt sind */}
      <PartnersShowcase />

      {/* ═══ 6 · BEWERTUNGEN ════════════════════════════════════════════════ */}
      {content.sections.showReviews && (
      <Suspense
        fallback={
          <section id="kundenstimmen" aria-busy="true" className="section bg-white dark:bg-slate-950">
            <div className="container-page">
              <div className="h-[320px] w-full rounded-[14px] border border-rule dark:border-white/10" />
            </div>
          </section>
        }
      >
        <GoogleReviewsSection />
      </Suspense>
      )}

      {/* ═══ 7 · ANFRAGE ════════════════════════════════════════════════════ */}
      <section
        id="anfrage"
        aria-labelledby="request-heading"
        className="section scroll-mt-[60px] border-t border-rule dark:border-white/10 bg-surface dark:bg-slate-900/40"
      >
        <div className="container-page">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end mb-7 sm:mb-10">
            <h2
              id="request-heading"
              className="type-heading type-h2 lg:col-span-7 text-ink dark:text-white"
            >
              Anfrage senden.
            </h2>
            <p className="type-body lg:col-span-5 max-w-[44ch] text-ink-muted dark:text-slate-400">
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

            <aside className="lg:col-span-4 min-w-0 w-full lg:sticky lg:top-[96px]">
              <div className="panel">
                <div className="flex items-center gap-3">
                  <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-1 ring-rule dark:ring-white/10">
                    <Image
                      src={herrHannachiImage}
                      alt="Kamal Hannachi"
                      fill
                      loading="lazy"
                      decoding="async"
                      placeholder="blur"
                      blurDataURL={herrHannachiImage.blurDataURL}
                      className="object-cover object-[50%_20%]"
                      sizes="36px"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3
                      translate="no"
                      className="notranslate text-[17px] font-semibold leading-tight text-ink dark:text-white"
                    >
                      {business.owner}
                    </h3>
                    <p className="text-[13px] text-ink-muted dark:text-slate-400">
                      Inhaber, seit {business.founded}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid gap-2.5">
                  <a
                    href={contact.phoneHref}
                    onClick={() => triggerHapticFeedback(35)}
                    className="btn-primary w-full"
                  >
                    <Phone size={16} aria-hidden="true" />
                    <span dir="ltr" translate="no" className="notranslate tabular-nums">
                      {contact.phoneDisplay}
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
                    <dd>
                      <span>Termine nur nach Vereinbarung</span>
                      <AvailabilityBadge tone="light" className="mt-1 block text-[13px]" />
                    </dd>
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
  phoneHref,
}: {
  rating: string;
  reviews: number;
  phone: string;
  phoneHref: string;
}) {
  return (
    <div className="plate rounded-[10px] px-6 py-5 sm:px-7" role="group" aria-label="Firmendaten">
      <span className="plate-rivet left-2 top-2" aria-hidden="true" />
      <span className="plate-rivet right-2 top-2" aria-hidden="true" />
      <span className="plate-rivet left-2 bottom-2" aria-hidden="true" />
      <span className="plate-rivet right-2 bottom-2" aria-hidden="true" />

      <div className="flex items-baseline justify-between gap-3 border-b plate-rule pb-2">
        <span
          translate="no"
          className="notranslate text-[20px] sm:text-[22px] font-bold leading-none"
          style={{ fontStretch: "112%", letterSpacing: "-0.02em" }}
        >
          Hannachi
        </span>
        <span className="type-plate text-[12px] font-medium text-[#3a424d]">
          {business.city} · seit {business.founded}
        </span>
      </div>
      <p className="type-plate mt-1.5 text-[12px] font-medium text-[#2c343e]">
        Elektrohaushaltsgeräte &amp; Ersatzteile
      </p>

      <dl className="type-plate mt-2.5 grid grid-cols-[4.25rem_1fr] gap-x-3 gap-y-1 text-[12.5px] sm:text-[13px] leading-snug">
        <div className="contents">
          <dt className="font-medium text-[#3a424d]">Inhaber</dt>
          <dd translate="no" className="notranslate font-semibold">
            {business.owner}
          </dd>
        </div>
        <div className="contents">
          <dt className="font-medium text-[#3a424d]">Ort</dt>
          <dd translate="no" className="notranslate font-semibold">
            {business.street.replace("Straße", "Str.")}, {business.zip} {business.city}
          </dd>
        </div>
        <div className="contents">
          <dt className="font-medium text-[#3a424d]">Telefon</dt>
          <dd>
            <a
              href={phoneHref}
              dir="ltr"
              translate="no"
              className="notranslate font-semibold underline decoration-1 underline-offset-2 decoration-current/45 hover:decoration-current tabular-nums"
            >
              {phone}
            </a>
          </dd>
        </div>
        <div className="contents">
          <dt className="font-medium text-[#3a424d]">Google</dt>
          <dd>
            <a
              href="#kundenstimmen"
              className="font-semibold underline decoration-1 underline-offset-2 decoration-current/45 hover:decoration-current tabular-nums"
            >
              {rating} / 5 ({reviews} Bewertungen)
            </a>
          </dd>
        </div>
      </dl>

      <p className="type-plate mt-2.5 border-t plate-rule pt-2 text-[11.5px] leading-snug text-[#3a424d]">
        Halten Sie das Typenschild bereit – mit der E-Nr. finden wir das passende Teil.
      </p>
    </div>
  );
}

/* ─── Angebots-Kachel: einheitliches 3:2-Bild, gleiche Polsterung ─── */
function OfferTile({
  offer,
  onSelect,
}: {
  offer: Offer;
  onSelect: (opts: { type?: RequestTypeId; topic?: string }) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect({ type: offer.requestType, topic: offer.prefillTopic })}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 text-left transition-[border-color,box-shadow] duration-200 hover:border-ink/30 hover:shadow-card-hover dark:hover:border-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <CardPhoto
        src={offer.photo}
        srcSet={offer.photoSet}
        alt={offer.alt}
        position={offer.focus}
        imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
      />
      <div className="flex flex-1 flex-col p-5 lg:p-6">
        <h3 className="type-heading text-[21px] lg:text-[23px] text-ink dark:text-white">{offer.title}</h3>
        <p className="mt-1 text-[15.5px] lg:text-[16px] font-medium text-ink dark:text-slate-200">{offer.lead}</p>
        <p className="type-meta mt-2.5 text-[14.5px] lg:text-[15px] leading-relaxed text-ink-muted dark:text-slate-400">{offer.text}</p>
        <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-[15.5px] lg:text-[16px] font-medium text-accent dark:text-accent-light">
          <span className="underline decoration-1 underline-offset-4 decoration-current/35 group-hover:decoration-current">
            {offer.cta}
          </span>
          <ArrowUpRight size={16} aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
}
