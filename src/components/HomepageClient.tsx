"use client";
import { Suspense, lazy, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";
import {
  Phone,
  Star,
  ChevronRight,
  ArrowRight,
  Shield,
  Award,
  MessageCircle,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Clock,
  Check,
  ShoppingCart,
  ExternalLink,
} from "lucide-react";
import {
  FadeUp,
  StaggerContainer,
  StaggerItem,
  CountUp,
  RevealText,
  BrandLogoTicker,
} from "@/components/animations";
import { business, yearsOfExperience } from "@/data/site";
import type { RequestTypeId } from "@/components/RepairForm";
import type { InquiryMode } from "@/lib/repairRequest";
import ApplianceLogo from "@/components/ApplianceLogo";
import { buildWhatsAppDirectUrl, formatQuickWhatsAppMessage } from "@/utils/whatsapp";
import { herrHannachiImage } from "@/data/images";
import { generatedPhotos, type GeneratedPhotoAsset } from "@/data/generatedPhotos";
import { useLiveStatus } from "@/lib/useSiteStatus";
import { usePreloadHeroImages } from "@/lib/usePreloadHeroImages";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { hapticTap, triggerHapticFeedback } from "@/lib/haptics";
import AmbientBackground from "@/components/AmbientBackground";
import HeroBlueAnimation from "@/components/HeroBlueAnimation";

const GoogleReviewsSection = lazy(() =>
  import("@/components/GoogleReviewsSection").then((m) => ({
    default: m.GoogleReviewsSection,
  }))
);
const RepairForm = lazy(() => import("@/components/RepairForm"));

const FEATURED_APPLIANCE_BRANDS = [
  "Miele",
  "Bosch",
  "Siemens",
  "AEG",
  "Bauknecht",
  "Liebherr",
  "Neff",
  "Constructa",
  "Jura",
  "DeLonghi",
];

const DEFAULT_QUICK_TOPICS = [
  "Persönliche Beratung",
  "Ersatzteil (E-Nr.)",
  "An- & Verkauf",
] as const;

const heroQuickDevices = [
  {
    label: "Waschmaschine",
    device: "Waschmaschine",
    badgeClass: "bg-sky-500/20 text-sky-300 border-sky-400/30",
    quickProblems: ["Persönliche Beratung", "Ersatzteil (E-Nr.)", "An- & Verkauf"],
  },
  {
    label: "Kühlschrank",
    device: "Kühlschrank / Gefriergerät",
    badgeClass: "bg-cyan-500/20 text-cyan-300 border-cyan-400/30",
    quickProblems: ["Persönliche Beratung", "Dichtung / Thermostat", "An- & Verkauf"],
  },
  {
    label: "Geschirrspüler",
    device: "Geschirrspüler",
    badgeClass: "bg-teal-500/20 text-teal-300 border-teal-400/30",
    quickProblems: ["Persönliche Beratung", "Pumpe / Aquastop", "An- & Verkauf"],
  },
  {
    label: "Herd / Ofen",
    device: "Backofen / Herd",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-400/30",
    quickProblems: ["Persönliche Beratung", "Heizelement / Schalter", "An- & Verkauf"],
  },
  {
    label: "Sonstiges",
    device: "Sonstiges",
    badgeClass: "bg-indigo-500/20 text-indigo-300 border-indigo-400/30",
    quickProblems: ["Persönliche Beratung", "Ersatzteil (E-Nr.)", "An- & Verkauf"],
  },
] as const;

const helpPillars: Array<{
  badge: string;
  title: string;
  subline: string;
  requestType: RequestTypeId;
  prefillTopic: string;
  icon: typeof PackageSearch;
  photo: GeneratedPhotoAsset;
}> = [
  {
    badge: "Original & Qualität",
    title: "Ersatzteile",
    subline: "Exakt nach Typenschild (E-Nr.)",
    requestType: "check_parts",
    prefillTopic: "Ersatzteil nach Typenschild (E-Nr.) gesucht",
    icon: ShieldCheck,
    photo: generatedPhotos.pillarSpareParts,
  },
  {
    badge: "Aktueller Bestand",
    title: "An- & Verkauf",
    subline: "Markengeräte mit Verkäufergarantie",
    requestType: "replacement_offer",
    prefillTopic: "Anfrage zu An- & Verkauf ausgewählter Markengeräte",
    icon: Shield,
    photo: generatedPhotos.pillarAppliances,
  },
  {
    badge: `Seit ${business.founded}`,
    title: "Fachberatung",
    subline: `Direkt bei ${business.owner}`,
    requestType: "check_parts",
    prefillTopic: "Persönliche Beratung zu meinem Elektrohaushaltsgerät",
    icon: PackageSearch,
    photo: generatedPhotos.pillarConsultation,
  },
];

export default function HomepageClient() {
  const { place, ratingFormatted } = useGoogleLivePlace();
  const liveStatus = useLiveStatus();
  const { isMobileViewport } = usePreloadHeroImages();
  const prefersReducedMotion = useReducedMotion();
  const heroSectionRef = useRef<HTMLElement>(null);

  const [selectedDevice, setSelectedDevice] = useState<string>("");
  const [customOtherDevice, setCustomOtherDevice] = useState<string>("");
  const [selectedSymptom, setSelectedSymptom] = useState<string>("");
  const [formPrefillDevice, setFormPrefillDevice] = useState<string>("");
  const [formPrefillSymptom, setFormPrefillSymptom] = useState<string>("");
  const [formPrefillBrand, setFormPrefillBrand] = useState<string>("");
  const [inquiryMode] = useState<InquiryMode>("repair");
  const [selectedRequestType, setSelectedRequestType] =
    useState<RequestTypeId>("check_parts");
  const [selectionSeq, setSelectionSeq] = useState<number>(0);

  const activeHeroDeviceObj =
    heroQuickDevices.find((d) => d.device === selectedDevice) ?? null;
  const activeQuickTopics = activeHeroDeviceObj
    ? activeHeroDeviceObj.quickProblems
    : DEFAULT_QUICK_TOPICS;

  const resolvedHeroDevice =
    selectedDevice === "Sonstiges"
      ? customOtherDevice.trim()
      : selectedDevice;

  const stats: Array<{
    prefix?: string;
    value: number;
    decimals?: number;
    suffix: string;
    label: string;
    icon: typeof Award;
  }> = [
    { value: yearsOfExperience, suffix: "+", label: "Jahre Erfahrung", icon: Award },
    {
      value: place.rating,
      decimals: 1,
      suffix: "",
      label: `Google-Bewertung (${place.userRatingCount})`,
      icon: Star,
    },
    { value: 1, suffix: " : 1", label: "Persönliche Beratung", icon: Shield },
    { prefix: "Mo–Sa ", value: 18, suffix: " Uhr", label: liveStatus?.short ?? "Ab 08:00 erreichbar", icon: Clock },
  ];

  const handleSelectDevice = (device: string) => {
    hapticTap();
    setSelectedDevice((prev) => {
      const next = prev === device ? "" : device;
      if (next !== "Sonstiges") {
        setCustomOtherDevice("");
      }
      return next;
    });
    setSelectedSymptom("");
  };

  const handleToggleSymptom = (symptom: string) => {
    hapticTap();
    setSelectedSymptom((prev) => (prev === symptom ? "" : symptom));
  };

  const scrollAndFocusForm = () => {
    const el = document.getElementById("anfrage");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => {
        const target =
          el.querySelector<HTMLElement>('[data-field="name"]') ||
          el.querySelector<HTMLElement>('[data-field="problem"]');
        target?.focus({ preventScroll: true });
      }, 420);
    }
  };

  const handleScrollToRequest = () => {
    triggerHapticFeedback(35);
    setFormPrefillDevice(resolvedHeroDevice);
    setFormPrefillSymptom(selectedSymptom);
    setFormPrefillBrand("");
    setSelectionSeq((n) => n + 1);
    scrollAndFocusForm();
  };

  const whatsappDeviceButtonLabel =
    selectedDevice === "Sonstiges"
      ? customOtherDevice.trim()
      : activeHeroDeviceObj?.label || "";

  const heroWhatsAppMessage = formatQuickWhatsAppMessage({
    device: resolvedHeroDevice || undefined,
    detail: selectedSymptom || undefined,
    closingLine:
      resolvedHeroDevice && !selectedSymptom
        ? "Ich habe eine kurze Anfrage zu diesem Gerät."
        : undefined,
  });

  const heroDirectWhatsappHref = buildWhatsAppDirectUrl(heroWhatsAppMessage);

  const handleSelectPillar = (reqType: RequestTypeId, prefillTopic: string) => {
    triggerHapticFeedback(35);
    setSelectedRequestType(reqType);
    setFormPrefillDevice(resolvedHeroDevice);
    setFormPrefillSymptom(prefillTopic);
    setFormPrefillBrand("");
    setSelectionSeq((n) => n + 1);
    scrollAndFocusForm();
  };

  const handleSelectBrandFromMarquee = (brandName: string) => {
    triggerHapticFeedback(30);
    setFormPrefillDevice("");
    setFormPrefillSymptom("");
    setFormPrefillBrand(brandName);
    setSelectionSeq((n) => n + 1);
    scrollAndFocusForm();
  };

  return (
    <>
      {/* ══════════════════════════════════════════════════════════════════
          SECTION 1: HERO — one calm statement, two actions, one portrait
      ══════════════════════════════════════════════════════════════════ */}
      <section
        ref={heroSectionRef}
        className="relative overflow-x-clip bg-[#060e20] pt-14 sm:pt-20 lg:pt-24"
      >
        <HeroBlueAnimation />
        <div className="container-page relative z-10 text-center">
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-[30ch] text-[16px] sm:text-[20px] font-semibold text-[#93c5fd]"
          >
            Ihr zuverlässiger Partner für Elektrohaushaltsgeräte – seit {business.founded}
          </motion.p>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 text-[44px] min-[400px]:text-[52px] sm:text-[72px] lg:text-[88px] font-semibold leading-[1.04] tracking-[-0.035em] text-white [text-shadow:0_2px_40px_rgba(37,99,235,0.45)]"
          >
            Hausgeräte.
            <br />
            Ersatzteile.
            <br />
            Persönlich.
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-5 sm:mt-6 max-w-[38ch] text-[18px] sm:text-[22px] leading-snug text-white/70"
          >
            Elektrohaushaltsgeräte und Ersatzteile aller Fabrikate: Original-Ersatzteile nach
            Typenschild, ausgewählte Markengeräte und ehrliche Beratung von{" "}
            <span translate="no" className="notranslate text-white">
              {business.owner}
            </span>
            .
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-col min-[420px]:flex-row items-center justify-center gap-3 sm:gap-4"
          >
            <button
              type="button"
              onClick={handleScrollToRequest}
              data-testid="hero-direct-form-btn"
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center rounded-full bg-accent hover:bg-accent-hover px-7 text-[17px] text-white transition-colors cursor-pointer"
            >
              Anfrage senden
            </button>
            <a
              href={business.partsShopUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(35)}
              data-testid="hero-parts-shop-btn"
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center gap-2 rounded-full bg-white px-7 text-[17px] text-[#0b1c3d] hover:bg-white/90 transition-opacity"
            >
              <ShoppingCart size={18} className="shrink-0" aria-hidden="true" />
              Ersatzteil-Shop
            </a>
            <a
              href={heroDirectWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(50)}
              data-testid="hero-direct-whatsapp-btn"
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center gap-2 rounded-full border border-white/40 px-7 text-[17px] text-white hover:bg-white/10 transition-colors"
            >
              <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
              <span translate="no" className="notranslate">WhatsApp</span>
            </a>
          </motion.div>

          <motion.a
            href="#kundenstimmen"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-6 inline-flex min-h-[40px] items-center gap-2 text-[15px] text-white/70 hover:text-white transition-colors"
          >
            <span className="star-cascade flex items-center gap-0.5 text-[#fbbf24]" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} size={13} className="fill-current" />
              ))}
            </span>
            <span>
              {ratingFormatted} bei {place.userRatingCount} Google-Bewertungen
              <span className="sr-only"> (von 5 Sternen) ansehen</span>
            </span>
            <ChevronRight size={15} aria-hidden="true" />
          </motion.a>

          {/* Portrait — the single visual moment of the page */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto mt-12 sm:mt-16 w-full max-w-[880px]"
          >
            <div className="relative aspect-[4/5] sm:aspect-[16/11] w-full overflow-hidden rounded-[28px] sm:rounded-[36px] bg-[#0b1c3d] ring-1 ring-white/15 shadow-[0_40px_120px_-40px_rgba(37,99,235,0.8)]">
              <Image
                src={herrHannachiImage}
                alt="Kamal Hannachi: Fachhandel für Hausgeräte & Ersatzteile in Osnabrück"
                fill
                priority
                preload
                mobilePriority
                quality={95}
                placeholder="blur"
                blurDataURL={herrHannachiImage.blurDataURL}
                sizes="(max-width: 960px) 94vw, 880px"
                className="object-cover object-[50%_18%]"
              />
            </div>
            <p className="mt-4 text-[14px] text-white/55">
              <span translate="no" className="notranslate">{business.owner}</span>, Inhaber.
              Termine nach Vereinbarung.
            </p>
          </motion.div>
        </div>

        {/* Facts — quiet numbers, no boxes */}
        <div className="container-page relative z-10 mt-16 sm:mt-20 pb-16 sm:pb-24">
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-6 text-center">
            {stats.map(({ prefix, value, decimals, suffix, label }) => (
              <div key={label} className="min-w-0">
                <dt className="sr-only">{label}</dt>
                <dd className="text-[34px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-none text-white tabular-nums">
                  <CountUp prefix={prefix} target={value} decimals={decimals} suffix={suffix} />
                </dd>
                <dd className="mt-2 text-[14px] sm:text-[15px] text-white/60">
                  {label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 1.5: BRAND MARQUEE
      ══════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="Marken, für die Ersatzteile erhältlich sind"
        className="border-y border-black/[0.06] dark:border-white/10 bg-white dark:bg-black py-6 sm:py-8"
      >
        <div className="container-page space-y-1.5">
          <p className="text-center text-[14px] text-[#86868b] pb-2">
            Ersatzteile &amp; Beratung für alle gängigen Marken
          </p>
          <BrandLogoTicker
            items={FEATURED_APPLIANCE_BRANDS}
            onSelectBrand={handleSelectBrandFromMarquee}
          />
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 2: WARUM KUNDEN UNS VERTRAUEN (Texte von hannachi.de)
      ══════════════════════════════════════════════════════════════════ */}
      <section
        id="ueber-uns-kurz"
        aria-labelledby="trust-heading"
        className="cv-auto relative overflow-hidden bg-white dark:bg-black py-20 sm:py-28"
      >
        <div className="container-page relative z-10">
          <FadeUp>
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-[15px] font-semibold tracking-[0.16em] uppercase text-accent dark:text-accent-light">
                Seit {business.founded} in{" "}
                <span translate="no" className="notranslate">{business.city}</span>
              </p>
              <h2
                id="trust-heading"
                className="mt-3 text-[34px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]"
              >
                Läuft die Waschmaschine aus?
              </h2>
              <p className="mx-auto mt-5 max-w-[52ch] text-[18px] sm:text-[21px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
                Streikt der Backofen oder kühlt der Kühlschrank nicht mehr richtig? Keine Sorge! Wir
                sind seit {yearsOfExperience} Jahren Ihr kompetenter Ansprechpartner in der Region.
              </p>
              <p className="mx-auto mt-3 max-w-[52ch] text-[18px] sm:text-[21px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
                Egal welches Fabrikat oder Modell – mit dem passenden Original-Ersatzteil und
                ehrlicher Fachberatung läuft Ihr Gerät schnell und nachhaltig wieder.
              </p>
            </div>
          </FadeUp>

          <h3 className="mt-16 sm:mt-20 text-center text-[24px] sm:text-[30px] font-semibold tracking-[-0.02em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            Warum Kunden uns vertrauen
          </h3>
          <StaggerContainer className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Award,
                title: `Über ${yearsOfExperience} Jahre Erfahrung`,
                text: `Seit ${business.founded} finden wir für fast jedes technische Problem im Haushalt die passende Lösung. Know-how, das man spüren kann.`,
              },
              {
                icon: ShieldCheck,
                title: "Ehrlichkeit & Transparenz",
                text: "Bei uns gibt es keine versteckten Kosten. Sie wissen vorher, woran Sie sind.",
              },
              {
                icon: Star,
                title: "Top-Kundenbewertungen",
                text: `Die Zufriedenheit unserer Kunden steht an erster Stelle: ${ratingFormatted} von 5 Sternen bei ${place.userRatingCount} Google-Bewertungen.`,
              },
              {
                icon: PackageSearch,
                title: "Alle Fabrikate & Marken",
                text: "Ob Miele, Bosch, Siemens, AEG, Bauknecht oder andere Marken – wir kennen sie alle.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <StaggerItem key={title}>
                <div className="group relative h-full overflow-hidden rounded-[26px] border border-black/[0.06] dark:border-white/10 bg-[#f5f5f7] dark:bg-[#111] p-6 sm:p-7 transition-transform duration-500 hover:-translate-y-1">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.18),transparent_70%)] transition-transform duration-700 group-hover:scale-150"
                  />
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#0b1c3d] text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,0.8)]">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h4 className="relative mt-5 text-[19px] font-semibold tracking-[-0.01em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                    {title}
                  </h4>
                  <p className="relative mt-2 text-[15px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
                    {text}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>

          <FadeUp>
            <figure className="relative mt-10 overflow-hidden rounded-[30px] bg-[#0b1c3d] px-6 py-10 sm:px-12 sm:py-14 text-center">
              <AmbientBackground dark />
              <blockquote className="relative z-10 mx-auto max-w-[46ch] text-[20px] sm:text-[26px] font-semibold leading-snug tracking-[-0.015em] text-white">
                „Wir verkaufen Ihnen nur das, was Sie auch wirklich brauchen. Nutzen Sie unsere
                Fachkompetenz, um genau das richtige Ersatzteil für Ihr Gerät zu finden.“
              </blockquote>
              <figcaption className="relative z-10 mt-5 text-[15px] text-[#93c5fd]">
                Unser Versprechen ·{" "}
                <span translate="no" className="notranslate">{business.owner}</span>
              </figcaption>
            </figure>
          </FadeUp>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 3: CLEAN VISUAL FACHHANDEL PROMO SHOWCASE (§ 14 GEWO)
      ══════════════════════════════════════════════════════════════════ */}
      <section
        id="leistungen"
        aria-labelledby="how-we-help-heading"
        className="cv-auto relative bg-white dark:bg-black py-20 sm:py-28"
      >
        <div className="container-page relative z-10">
          <FadeUp>
            <div className="text-center max-w-2xl mx-auto">
              <h2
                id="how-we-help-heading"
                className="text-[36px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]"
              >
                Alles für Ihr Gerät. An einem Ort.
              </h2>
              <p className="mt-4 text-[19px] sm:text-[21px] text-[#6e6e73] dark:text-[#a1a1a6]">
                Alle Marken. Termine nach Vereinbarung.
              </p>
            </div>
          </FadeUp>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
            {helpPillars.map((pillar) => (
              <button
                key={pillar.title}
                type="button"
                onClick={() => handleSelectPillar(pillar.requestType, pillar.prefillTopic)}
                className="group flex h-full flex-col overflow-hidden rounded-[28px] bg-[#f5f5f7] dark:bg-[#1d1d1f] text-center cursor-pointer transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.01]"
              >
                <div className="px-6 pt-9 sm:pt-10">
                  <h3 className="text-[28px] font-semibold tracking-[-0.025em] leading-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-[17px] text-[#6e6e73] dark:text-[#a1a1a6]">
                    {pillar.subline}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-0.5 text-[17px] text-accent dark:text-accent-light group-hover:underline">
                    Anfragen
                    <ChevronRight size={17} aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-8 px-6 pb-6">
                  <div className={`aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-gradient-to-br ${pillar.photo.fallbackGradient}`}>
                    <img
                      src={pillar.photo.src}
                      alt={pillar.photo.alt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 3.5: ERSATZTEILE-ONLINESHOP
      ══════════════════════════════════════════════════════════════════ */}
      <section
        id="ersatzteil-shop"
        aria-labelledby="parts-shop-heading"
        className="cv-auto relative overflow-hidden scroll-mt-[60px] bg-black py-20 sm:py-28 text-[#f5f5f7]"
      >
        <AmbientBackground dark />
        <div className="container-page relative z-10">
          <FadeUp>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[17px] font-semibold text-[#ff9f0a]">Ersatzteile – Onlineshop</p>
              <h2
                id="parts-shop-heading"
                className="mt-2 text-[36px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.07] tracking-[-0.03em]"
              >
                Das passende Teil. Online bestellt.
              </h2>
              <p className="mx-auto mt-4 max-w-[44ch] text-[19px] sm:text-[21px] text-[#a1a1a6]">
                Rund 2&nbsp;Millionen Ersatz- und Zubehörteile aller Hersteller. Suche direkt nach
                Gerätemodell, E-Nr. oder Originalnummer.
              </p>
            </div>
          </FadeUp>

          <ol className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { title: "Typenschild finden", text: "Modell bzw. E-Nr. steht meist in der Tür oder auf der Rückseite." },
              { title: "Im Shop suchen", text: "Modell eingeben und das Teil nach Gruppe oder Stichwort filtern." },
              { title: "Bestellen", text: "Online bestellen – oder Foto per WhatsApp schicken, wir helfen." },
            ].map((step, i) => (
              <li key={step.title} className="rounded-[24px] bg-[#1d1d1f] p-6 text-left">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f7] text-[15px] font-semibold text-black tabular-nums">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-[19px] font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-[15px] leading-relaxed text-[#a1a1a6]">{step.text}</p>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-col min-[420px]:flex-row items-center justify-center gap-3 sm:gap-4">
            <a
              href={business.partsShopUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(35)}
              data-testid="parts-shop-cta"
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-7 text-[17px] text-white transition-colors"
            >
              <ShoppingCart size={18} className="shrink-0" aria-hidden="true" />
              Zum Ersatzteil-Shop
              <ExternalLink size={15} className="shrink-0 opacity-80" aria-hidden="true" />
            </a>
            <a
              href={business.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(35)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 px-4 text-[17px] text-[#2997ff] hover:underline"
            >
              <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
              Typenschild-Foto per <span translate="no" className="notranslate">WhatsApp</span>
            </a>
          </div>
          <p className="mx-auto mt-6 max-w-[60ch] text-center text-[13px] text-[#86868b]">
            Der Shop öffnet in einem neuen Tab und wird von unserem Partner{" "}
            <span translate="no" className="notranslate">euras</span> betrieben. Preise inkl. MwSt., zzgl.
            Versand. Telefonische Bestellung:{" "}
            <a href={place.phoneHref} dir="ltr" translate="no" className="notranslate tabular-nums text-[#f5f5f7] hover:underline">
              {place.phoneDisplay}
            </a>
          </p>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 4: VERIFIED GOOGLE CUSTOMER REVIEWS
      ══════════════════════════════════════════════════════════════════ */}
      <Suspense
        fallback={
          <section
            id="kundenstimmen"
            aria-busy="true"
            className="border-t border-black/[0.06] dark:border-white/10 bg-surface dark:bg-slate-950 py-9 sm:py-16"
          >
            <div className="container-page">
              <div className="h-[320px] w-full rounded-[22px] border border-black/[0.08] dark:border-white/10 bg-white/80 dark:bg-slate-900/70" />
            </div>
          </section>
        }
      >
        <GoogleReviewsSection />
      </Suspense>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 5: SIMPLE INQUIRY FORM (#anfrage) & DIRECT OWNER CARD
      ══════════════════════════════════════════════════════════════════ */}
      <section
        id="anfrage"
        className="cv-auto relative scroll-mt-[60px] overflow-hidden bg-[#f5f5f7] dark:bg-[#0a0a0a] py-20 sm:py-28"
      >
        <div className="container-page relative z-10">
          <FadeUp>
            <div className="max-w-xl mx-auto text-center mb-10 sm:mb-14">
              <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                Anfrage senden.
              </h2>
              <p className="mt-3 text-[19px] text-[#6e6e73] dark:text-[#a1a1a6]">
                Kurz ausfüllen –{" "}
                <span translate="no" className="notranslate">
                  WhatsApp
                </span>{" "}
                öffnet sich sofort.
              </p>
            </div>
          </FadeUp>

          <div className="grid gap-6 lg:gap-7 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8 min-w-0 w-full">
              <Suspense
                fallback={
                  <div
                    aria-busy="true"
                    className="min-h-[380px] w-full rounded-[22px] border border-black/[0.06] dark:border-white/10 bg-white dark:bg-slate-900"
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

            <aside className="lg:col-span-4 min-w-0 w-full lg:sticky lg:top-[80px]">
              <div className="relative overflow-hidden rounded-[28px] bg-white dark:bg-[#1d1d1f] p-6 sm:p-7 text-[#1d1d1f] dark:text-[#f5f5f7] space-y-5">
                  <div className="flex items-center gap-4 pb-5 border-b border-black/[0.08] dark:border-white/10">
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
                      <p className="text-[13px] text-[#6e6e73] dark:text-[#a1a1a6]">
                        Inhaber
                      </p>
                      <h3
                        translate="no"
                        className="notranslate text-[19px] font-semibold truncate"
                      >
                        {business.owner}
                      </h3>
                      <p className="text-[13px] text-[#6e6e73] dark:text-[#a1a1a6]">
                        Seit {business.founded} ·{" "}
                        <span translate="no" className="notranslate">
                          {business.city}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <a
                      href={place.phoneHref}
                      onClick={() => triggerHapticFeedback(35)}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-4 py-3 text-[17px] text-white transition-colors"
                    >
                      <Phone size={16} className="shrink-0" aria-hidden="true" />
                      <span dir="ltr" translate="no" className="notranslate tabular-nums">
                        {place.phoneDisplay}
                      </span>
                    </a>
                    <a
                      href={business.whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => triggerHapticFeedback(35)}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-accent dark:border-accent-light px-4 py-3 text-[17px] text-accent dark:text-accent-light hover:bg-accent hover:text-white transition-colors"
                    >
                      <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
                      <span>
                        Direkt per <span translate="no" className="notranslate">WhatsApp</span>
                      </span>
                    </a>
                  </div>

                  <div className="pt-5 border-t border-black/[0.08] dark:border-white/10 space-y-2.5 text-[14px] text-[#6e6e73] dark:text-[#a1a1a6]">
                    <p className="flex items-center gap-2">
                      <Clock size={15} className="shrink-0" aria-hidden="true" />
                      <span className="tabular-nums">Mo.–Sa., 08:00–18:00 Uhr</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPin
                        size={14}
                        className="shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span translate="no" className="notranslate">
                        {business.street}, {business.zip} {business.city}
                      </span>
                    </p>
                    <p className="pt-1">
                      Termine nach Vereinbarung ·{" "}
                      <Link
                        href="/kontakt"
                        className="text-accent dark:text-accent-light hover:underline"
                      >
                        Anfahrt
                      </Link>
                    </p>
                  </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
