"use client";
import { Fragment, Suspense, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import {
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  ShoppingCart,
  ExternalLink,
  ArrowUpRight,
  BadgeCheck,
  Camera,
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
import HeroLightField from "@/components/HeroLightField";
import TiltCard from "@/components/TiltCard";
import { NewYearChip, NewYearHeroLayer } from "@/components/NewYear";
import CardPhoto from "@/components/CardPhoto";
import TypePlateHelper from "@/components/TypePlateHelper";
import { usePartsShop } from "@/lib/usePartners";
import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { useEffectiveContact, useSiteContent } from "@/lib/useSiteStatus";
import appliancesPhoto from "@/assets/images/markengeraete_showroom_atelier_1795860742361.jpg";

const GoogleReviewsSection = lazyWithRetry(() =>
  import("@/components/GoogleReviewsSection").then((m) => ({
    default: m?.GoogleReviewsSection,
  }))
);
const RepairForm = lazyWithRetry(() => import("@/components/RepairForm"));

/** Nachgeladene Abschnitte der Startseite vorab laden (main.tsx, vor hydrateRoot). */
export function preloadHomepageSections(): Promise<unknown> {
  return Promise.all([GoogleReviewsSection.preload(), RepairForm.preload()]);
}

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
    photoSet: "/images/site/ersatzteile-640.webp 640w, /images/site/ersatzteile-800.webp 800w, /images/site/ersatzteile-1200.webp 1200w",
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
    const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";
    el.scrollIntoView({ behavior });
    // Lazy sections above the form (reviews, stock) can load while the page
    // scrolls and push the form down, so the first scroll stops short. Check
    // the landing spot a few times and scroll again until the form is in place.
    [500, 1000, 1600].forEach((delay) => {
      window.setTimeout(() => {
        const offset = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
        if (Math.abs(el.getBoundingClientRect().top - offset) > 12) {
          el.scrollIntoView({ behavior });
        }
      }, delay);
    });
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

  return (
    <>
      {/* ═══ 1 · HERO ═══════════════════════════════════════════════════════
          Kobalt-Bühne: links Aussage & Kontakt, rechts der Inhaber mit
          einem Typenschild, das die Firmendaten wie ein Gerät ausweist. */}
      <section
        aria-labelledby="hero-heading"
        className="hero-stage relative isolate overflow-x-clip text-white"
      >
        <HeroLightField />
        <NewYearHeroLayer />
        <div className="container-page grid gap-10 sm:gap-12 pt-7 pb-14 sm:pt-14 sm:pb-20 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-20 lg:pb-24">
          <div className="hero-scroll-text lg:col-span-7 lg:pr-6">
            <h1
              id="hero-heading"
              className="type-display text-[37px] min-[400px]:text-[41px] sm:text-[62px] lg:text-[74px] text-white"
            >
              <HeroWords text={content.heroTitle || "Ersatzteile und Hausgeräte aller Fabrikate."} />
            </h1>

            <p style={{ "--d": "120ms" } as CSSProperties} className="hero-rise-in mt-5 sm:mt-6 max-w-[44ch] text-[17px] leading-[1.6] sm:text-[20px] text-white/75">
              {content.heroSubtitle || (
                <>
                  Seit {business.founded} in{" "}
                  <span translate="no" className="notranslate text-white">{business.city}</span>:
                  Original-Ersatzteile nach Typenschild, ausgewählte Markengeräte und ehrliche
                  Beratung, persönlich bei{" "}
                  <span translate="no" className="notranslate text-white">{business.owner}</span>.
                </>
              )}
            </p>

            <div style={{ "--d": "340ms" } as CSSProperties} className="hero-in mt-7 sm:mt-9 grid grid-cols-1 min-[440px]:grid-cols-2 sm:flex sm:flex-wrap gap-3">
              <a
                href={contact.phoneHref}
                onClick={() => triggerHapticFeedback(35)}
                data-testid="hero-call-btn"
                className="btn hero-btn-solid min-h-[56px] px-7 text-[17px]"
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
                className="btn hero-btn-whatsapp min-h-[56px] px-7 text-[17px]"
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>
                  <span translate="no" className="notranslate">WhatsApp</span> schreiben
                </span>
              </a>
            </div>

            <div style={{ "--d": "460ms" } as CSSProperties} className="hero-in hero-tip mt-6 flex max-w-[52ch] items-start gap-3.5 rounded-[10px] px-4 py-3.5 sm:px-5">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold text-kobalt-deep">
                <Camera size={18} aria-hidden="true" />
              </span>
              <p className="text-[15px] leading-snug text-white/80">
                <span className="font-semibold text-white">Schneller zum richtigen Teil:</span>{" "}
                Foto vom Typenschild per{" "}
                <span translate="no" className="notranslate">WhatsApp</span> schicken, oder{" "}
                <button
                  type="button"
                  onClick={() => openForm({})}
                  data-testid="hero-direct-form-btn"
                  className="-my-3 inline-block cursor-pointer py-3 font-medium text-gold underline decoration-1 underline-offset-4 decoration-gold/50 hover:decoration-gold"
                >
                  Anfrage schreiben
                </button>
                .
              </p>
            </div>
          </div>

          {/* Porträt mit Firmendaten direkt darunter, als eine Karte */}
          <TiltCard className="lg:col-span-5 mx-auto w-full max-w-[440px] lg:mr-0 lg:max-w-[430px]">
          <div
            className="hero-card-in relative overflow-hidden rounded-[10px] ring-1 ring-white/15 bg-[#0b1d46] shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)]"
          >
            <figure className="hero-scroll-figure relative aspect-[16/11] min-[420px]:aspect-[5/4] lg:aspect-square w-full bg-kobalt">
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
                className="object-cover object-[50%_24%]"
              />
            </figure>
            <NewYearChip className="absolute left-3 top-3 z-10" />
            <HeroFacts
              rating={ratingFormatted}
              ratingValue={place.rating || 4.8}
              reviews={place.userRatingCount}
              phone={contact.phoneDisplay}
              phoneHref={contact.phoneHref}
            />
          </div>
          </TiltCard>
        </div>
      </section>

      {/* ═══ 2 · MARKEN ═════════════════════════════════════════════════════ */}
      {content.sections.showBrands && (
      <section
        aria-labelledby="brands-heading"
        className="border-y border-rule dark:border-white/10 bg-surface dark:bg-slate-900/40"
      >
        <div className="container-page grid gap-6 py-10 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-8">
          <h2
            id="brands-heading"
            className="lg:col-span-4 lg:self-start text-center lg:text-left text-[17px] sm:text-[19px] font-semibold leading-snug text-kobalt dark:text-slate-200 lg:max-w-[22ch]"
            style={{ fontStretch: "100%", letterSpacing: 0 }}
          >
            Teile und Beratung für alle gängigen Marken
          </h2>
          <ul data-reveal-group="" className="lg:col-span-8 grid grid-cols-3 sm:grid-cols-4 gap-x-3 sm:gap-x-6 gap-y-2.5 sm:gap-y-3 items-center">
            {brands.map((brand, i) => (
              <li key={brand} style={{ "--i": i } as CSSProperties} className="flex justify-center lg:justify-start">
                <button
                  type="button"
                  onClick={() => openForm({ brand })}
                  title={`Anfrage zu ${brand} starten`}
                  className="tap-press notranslate cursor-pointer min-h-[44px] py-1 text-[17px] min-[390px]:text-[18px] sm:text-[20px] lg:text-[21px] font-semibold text-ink/80 dark:text-white/80 transition-colors hover:text-accent dark:hover:text-accent-light whitespace-nowrap"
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

          {/* Ersatzteile sind das Kerngeschäft: groß links, die zwei weiteren Angebote rechts gestapelt */}
          <div className="mt-12 sm:mt-16 grid gap-6 lg:gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <OfferTile offer={OFFERS[0]} onSelect={openForm} variant="feature" index={0} />
            </div>
            <div className="lg:col-span-5 grid gap-6 lg:gap-8">
              {OFFERS.slice(1).map((offer, i) => (
                <OfferTile key={offer.title} offer={offer} onSelect={openForm} variant="compact" index={i + 1} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ═══ 4 · TYPENSCHILD-ANLEITUNG & SHOP ═══════════════════════════════ */}
      <section
        id="ersatzteil-shop"
        aria-labelledby="parts-shop-heading"
        className="scroll-mt-[60px] bg-kobalt text-white dark:bg-[#0b0f14]"
      >
        <div className="container-page section grid gap-12 sm:gap-14 lg:grid-cols-12 lg:items-start lg:gap-20">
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
                <li
                  key={step.title}
                  data-reveal=""
                  style={{ "--i": i } as CSSProperties}
                  className="plate-step grid grid-cols-[2.5rem_1fr] gap-4 border-b border-white/15 py-5"
                >
                  <span
                    className="plate-step-num inline-block origin-left type-plate text-[26px] font-semibold leading-none text-white/50"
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
              <div className="mt-7 rounded-[14px] border border-white/15 bg-white/[0.05] p-5 sm:p-6 lg:hidden">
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
                  öffnet extern in einem neuen Tab.{" "}
                  {partsShop.note || "Rund 2 Millionen Ersatz- und Zubehörteile aller Hersteller. Preise inkl. MwSt., zzgl. Versand."}
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 flex flex-col gap-6">
            <figure>
              <div data-reveal="" className="relative overflow-hidden rounded-[14px]">
              <CardPhoto
                src="/images/site/typenschild-1200.webp"
                srcSet="/images/site/typenschild-640.webp 640w, /images/site/typenschild-800.webp 800w, /images/site/typenschild-1200.webp 1200w"
                sizes="(min-width: 1024px) 560px, 100vw"
                alt="Typenschild einer Waschmaschine mit Typ- und FD-Nummer"
                aspect="aspect-[16/9]"
                position="50% 45%"
                className="rounded-[14px] border border-white/10 bg-white/5"
              />
                {/* Markiert die Zeile „Typ / FD“ auf dem Beispielschild */}
                <span
                  aria-hidden="true"
                  className="plate-mark pointer-events-none absolute left-[50%] top-[22.5%] h-[14.5%] w-[28%] rounded-[6px] border-2 border-gold"
                />
                <span
                  aria-hidden="true"
                  className="plate-mark-tag pointer-events-none absolute left-[50%] top-[22.5%] -translate-y-[calc(100%+6px)] rounded-[4px] bg-gold px-2 py-0.5 text-[12px] font-bold text-kobalt-deep shadow"
                >
                  E-Nr. / Typ
                </span>
              </div>
              <figcaption className="type-meta mt-3 text-white/70">
                Beispiel: Typenschild im Türrahmen einer Waschmaschine. Gesucht sind die Angaben
                hinter „Typ“ bzw. „E-Nr.“ und „FD“.
              </figcaption>
            </figure>
            <div className="hidden lg:block">
              <TypePlateHelper onTransfer={({ brand, topic }) => openForm({ type: "check_parts", brand, topic })} />
            </div>
          </div>
        </div>
      </section>

      {/* ═══ 5 · VERTRAUEN ══════════════════════════════════════════════════ */}
      <section
        id="ueber-uns-kurz"
        aria-labelledby="trust-heading"
        className="section bg-white dark:bg-slate-950"
      >
        <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-16">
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
            <div className="mt-7 flex flex-col min-[440px]:flex-row gap-3">
              <a
                href={business.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHapticFeedback(50)}
                data-testid="trust-whatsapp-btn"
                className="btn-whatsapp btn-whatsapp-hover"
              >
                <span className="whatsapp-hover-icon"><MessageCircle size={18} aria-hidden="true" /></span>
                <span>
                  Foto per <span translate="no" className="notranslate">WhatsApp</span>
                </span>
              </a>
              <button type="button" onClick={() => openForm({})} className="btn-ghost cursor-pointer">
                Anfrage schreiben
              </button>
            </div>
          </div>


          <figure className="lg:col-span-7 lg:self-center lg:pl-10 lg:border-l lg:border-steel dark:lg:border-white/15">
            <blockquote
              className="type-display text-[30px] sm:text-[40px] lg:text-[46px] text-kobalt dark:text-white"
            >
              „{content.quoteText || "Wir verkaufen Ihnen nur das, was Sie auch wirklich brauchen."}“
            </blockquote>
            <figcaption className="mt-8 flex items-center gap-4 text-[15px] text-ink-muted dark:text-slate-400">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-1 ring-rule dark:ring-white/15">
                <Image
                  src={herrHannachiImage}
                  alt=""
                  fill
                  loading="lazy"
                  decoding="async"
                  className="object-cover object-[50%_20%]"
                  sizes="56px"
                />
              </span>
              <span>
                <span translate="no" className="notranslate block text-[17px] font-semibold text-ink dark:text-white">
                  {business.owner}
                </span>
                Inhaber, seit {business.founded} in{" "}
                <span translate="no" className="notranslate">{business.city}</span>
              </span>
            </figcaption>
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
        className="section scroll-mt-[60px] bg-white dark:bg-slate-950"
      >
        <div className="container-page">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end mb-10 sm:mb-14">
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

            <div className="hidden lg:block lg:col-span-4 min-w-0 w-full lg:sticky lg:top-[96px]">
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
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ─── Firmendaten unter dem Porträt: Inhaber, Bewertung, Marken, Telefon ─── */
function HeroFacts({
  rating,
  ratingValue,
  reviews,
  phone,
  phoneHref,
}: {
  rating: string;
  ratingValue: number;
  reviews: number;
  phone: string;
  phoneHref: string;
}) {
  return (
    <div className="relative px-5 py-5 sm:px-6" role="group" aria-label="Firmendaten">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-gold via-[#f8d987] to-gold" />
      <div className="flex flex-col gap-4 min-[400px]:flex-row min-[400px]:items-start min-[400px]:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[19px] font-semibold leading-tight text-white">
            <span translate="no" className="notranslate">{business.owner}</span>
            <BadgeCheck size={20} className="shrink-0 fill-sky-400 text-kobalt-deep" aria-label="Inhaber persönlich" />
          </p>
          <p className="mt-1 text-[14px] text-white/65">
            Inhaber in{" "}
            <span translate="no" className="notranslate">{business.city}</span>
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-gold/40 bg-gold/10 px-2.5 py-1 text-[12.5px] font-semibold text-gold">
            <BadgeCheck size={14} aria-hidden="true" />
            Inhabergeführt seit {business.founded}
          </p>
        </div>
        <a
          href="#kundenstimmen"
          className="shrink-0 rounded-[6px] outline-offset-4 hover:opacity-90 min-[400px]:text-right"
        >
          <span className="flex items-center gap-1.5 min-[400px]:justify-end">
            <HeroStars value={ratingValue} />
            <span className="text-[19px] font-semibold leading-none tabular-nums text-white">{rating}</span>
            <span className="sr-only"> von 5 Sternen,</span>
          </span>
          <span className="mt-1.5 block text-[13px] text-white/65 underline decoration-white/30 underline-offset-2">
            {reviews} Google-Bewertungen
          </span>
        </a>
      </div>

      <dl className="mt-5 grid grid-cols-2 border-t border-white/10 pt-4 text-[14px]">
        <div className="pr-4">
          <dt className="text-white/55">Fabrikat</dt>
          <dd className="mt-0.5 font-medium text-white">Alle Marken, Teile nach <span className="whitespace-nowrap">E-Nr.</span></dd>
        </div>
        <div className="border-l border-white/10 pl-4">
          <dt className="text-white/55">Telefon</dt>
          <dd className="mt-0.5">
            <a
              href={phoneHref}
              dir="ltr"
              translate="no"
              className="notranslate -my-3 inline-block py-3 font-medium tabular-nums text-white underline decoration-white/30 underline-offset-2 hover:decoration-white"
            >
              {phone}
            </a>
          </dd>
        </div>
      </dl>
    </div>
  );
}

function HeroStars({ value }: { value: number }) {
  return (
    <span className="flex" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <svg key={i} viewBox="0 0 20 20" className="hero-star h-4 w-4" style={{ "--i": i } as CSSProperties}>
            <defs>
              <linearGradient id={`hs-${i}`}>
                <stop offset={`${fill * 100}%`} stopColor="#f5c04a" />
                <stop offset={`${fill * 100}%`} stopColor="rgba(255,255,255,0.25)" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#hs-${i})`}
              d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z"
            />
          </svg>
        );
      })}
    </span>
  );
}

/* ─── Angebots-Kachel: einheitliches 3:2-Bild, gleiche Polsterung ─── */
function OfferTile({
  offer,
  onSelect,
  variant,
  index = 0,
}: {
  offer: Offer;
  onSelect: (opts: { type?: RequestTypeId; topic?: string }) => void;
  variant: "feature" | "compact";
  index?: number;
}) {
  const isFeature = variant === "feature";
  return (
    <button
      type="button"
      onClick={() => onSelect({ type: offer.requestType, topic: offer.prefillTopic })}
      data-reveal=""
      data-spotlight=""
      style={{ "--i": index } as CSSProperties}
      className={`group relative flex h-full w-full cursor-pointer overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 text-left transition-[border-color,box-shadow] duration-200 hover:border-accent/40 hover:shadow-card-hover dark:hover:border-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        isFeature ? "flex-col" : "flex-col sm:flex-row"
      }`}
    >
      <CardPhoto
        src={offer.photo}
        srcSet={offer.photoSet}
        sizes={isFeature ? "(min-width: 1024px) 680px, 100vw" : "(min-width: 1024px) 220px, (min-width: 640px) 40vw, 100vw"}
        alt={offer.alt}
        position={offer.focus}
        aspect={isFeature ? "aspect-[16/10] lg:aspect-[16/11]" : "hidden sm:block sm:aspect-auto sm:w-[42%] sm:min-h-[220px] shrink-0"}
        imgClassName="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
      />
      <div className={`flex flex-1 flex-col ${isFeature ? "p-6 sm:p-8 lg:p-10" : "p-6 lg:p-7"}`}>
        <h3
          className={`type-heading text-ink dark:text-white ${
            isFeature ? "text-[26px] sm:text-[30px] lg:text-[34px]" : "text-[21px] lg:text-[23px]"
          }`}
        >
          {offer.title}
        </h3>
        <p className={`mt-1.5 font-medium text-kobalt dark:text-accent-light ${isFeature ? "text-[17px] sm:text-[18px]" : "text-[15.5px]"}`}>
          {offer.lead}
        </p>
        <p
          className={`mt-3 leading-relaxed text-ink-muted dark:text-slate-400 ${
            isFeature ? "max-w-[52ch] text-[16px] sm:text-[17px]" : "text-[16px]"
          }`}
        >
          {offer.text}
        </p>
        <span
          className={`mt-auto pt-6 inline-flex items-center gap-1.5 font-semibold text-accent dark:text-accent-light ${
            isFeature ? "text-[17px]" : "text-[15.5px]"
          }`}
        >
          <span className="underline decoration-1 underline-offset-4 decoration-current/35 group-hover:decoration-current">
            {offer.cta}
          </span>
          <ArrowUpRight size={16} aria-hidden="true" className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
}

/* ─── Hero-Überschrift: jedes Wort steigt hinter einer Maske auf (reines CSS) ─── */
function HeroWords({ text }: { text: string }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((word, i) => (
        <Fragment key={`${i}-${word}`}>
          <span className="hero-word">
            <span style={{ "--i": i } as CSSProperties}>{word}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}
