"use client";
import { Suspense, lazy, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  Phone,
  Star,
  ChevronRight,
  Shield,
  Award,
  MessageCircle,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Clock,
} from "lucide-react";
import {
  FadeUp,
  CountUp,
  BrandLogoTicker,
} from "@/components/animations";
import { business, yearsOfExperience } from "@/data/site";
import type { RequestTypeId } from "@/components/RepairForm";
import type { InquiryMode } from "@/lib/repairRequest";
import { buildWhatsAppDirectUrl, formatQuickWhatsAppMessage } from "@/utils/whatsapp";
import { herrHannachiImage } from "@/data/images";
import { generatedPhotos, type GeneratedPhotoAsset } from "@/data/generatedPhotos";
import { useLiveStatus } from "@/lib/useSiteStatus";
import { usePreloadHeroImages } from "@/lib/usePreloadHeroImages";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { triggerHapticFeedback } from "@/lib/haptics";
import type { ExplorerApplianceId } from "@/components/explorer3d/types";

const SparePartsExplorer3D = lazy(() => import("@/components/SparePartsExplorer3D"));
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
    subline: "Passgenau nach Typenschild (E-Nr.) herausgesucht",
    requestType: "check_parts",
    prefillTopic: "Ich suche ein passendes Ersatzteil nach Typenschild (E-Nr.)",
    icon: ShieldCheck,
    photo: generatedPhotos.pillarSpareParts,
  },
  {
    badge: "Aktueller Bestand",
    title: "An- & Verkauf",
    subline: "Ausgewählte Markengeräte mit schriftlicher Garantie",
    requestType: "replacement_offer",
    prefillTopic: "Ich interessiere mich für ein Markengerät aus Ihrem Bestand",
    icon: Shield,
    photo: generatedPhotos.pillarAppliances,
  },
  {
    badge: `Seit ${business.founded}`,
    title: "Fachberatung",
    subline: `Ehrliche Einschätzung direkt von ${business.owner}`,
    requestType: "check_parts",
    prefillTopic: "Ich hätte gern eine kurze persönliche Beratung zu meinem Gerät",
    icon: PackageSearch,
    photo: generatedPhotos.pillarConsultation,
  },
];

export default function HomepageClient() {
  const { place, ratingFormatted } = useGoogleLivePlace();
  const liveStatus = useLiveStatus();
  usePreloadHeroImages();
  const prefersReducedMotion = useReducedMotion();
  const heroSectionRef = useRef<HTMLElement>(null);

  const [explorerAppliance, setExplorerAppliance] =
    useState<ExplorerApplianceId>("waschmaschine");
  const [formPrefillDevice, setFormPrefillDevice] = useState<string>("");
  const [formPrefillSymptom, setFormPrefillSymptom] = useState<string>("");
  const [formPrefillBrand, setFormPrefillBrand] = useState<string>("");
  const [inquiryMode] = useState<InquiryMode>("repair");
  const [selectedRequestType, setSelectedRequestType] =
    useState<RequestTypeId>("check_parts");
  const [selectionSeq, setSelectionSeq] = useState<number>(0);

  const stats: Array<{
    prefix?: string;
    value: number;
    decimals?: number;
    suffix: string;
    label: string;
    icon: typeof Award;
  }> = [
    { value: yearsOfExperience, suffix: "+", label: "Jahre in Osnabrück", icon: Award },
    {
      value: place.rating,
      decimals: 1,
      suffix: "",
      label: `Google-Bewertung (${place.userRatingCount})`,
      icon: Star,
    },
    { value: 100, suffix: " %", label: "Direkt beim Inhaber", icon: Shield },
    { prefix: "Mo–Sa ", value: 18, suffix: " Uhr", label: liveStatus?.short ?? "Ab 08:00 erreichbar", icon: Clock },
  ];

  const scrollAndFocusForm = () => {
    const el = document.getElementById("anfrage");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => {
        const target =
          el.querySelector<HTMLElement>('[data-field="firstName"]') ||
          el.querySelector<HTMLElement>('[data-field="problem"]');
        target?.focus({ preventScroll: true });
      }, 420);
    }
  };

  const handleScrollToRequest = () => {
    triggerHapticFeedback(35);
    setFormPrefillDevice("");
    setFormPrefillSymptom("");
    setFormPrefillBrand("");
    setSelectionSeq((n) => n + 1);
    scrollAndFocusForm();
  };

  const heroWhatsAppMessage = formatQuickWhatsAppMessage({});
  const heroDirectWhatsappHref = buildWhatsAppDirectUrl(heroWhatsAppMessage);

  const handleSelectPillar = (reqType: RequestTypeId, prefillTopic: string) => {
    triggerHapticFeedback(35);
    setSelectedRequestType(reqType);
    setFormPrefillDevice("");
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

  const handleRequestPartFromExplorer = (
    deviceValue: string,
    symptomText: string
  ) => {
    setFormPrefillDevice(deviceValue);
    setFormPrefillSymptom(symptomText);
    setFormPrefillBrand("");
    setSelectedRequestType("check_parts");
    setSelectionSeq((n) => n + 1);
    scrollAndFocusForm();
  };

  const handleRequestOtherDeviceFromExplorer = () => {
    setFormPrefillDevice("");
    setFormPrefillSymptom("");
    setFormPrefillBrand("");
    setSelectedRequestType("check_parts");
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
        className="relative overflow-x-clip bg-white dark:bg-slate-950 pt-14 sm:pt-20 lg:pt-24"
      >
        <div className="container-page relative z-10 text-center">
          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="text-[16px] sm:text-[18px] font-semibold tracking-wide text-accent dark:text-accent-light"
          >
            Seit {business.founded} in{" "}
            <span translate="no" className="notranslate">
              {business.city}
            </span>
          </motion.p>

          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="mt-2 text-[44px] min-[400px]:text-[52px] sm:text-[72px] lg:text-[84px] font-semibold leading-[1.05] tracking-[-0.035em] text-primary dark:text-slate-100"
          >
            Hausgeräte &amp; Ersatzteile
            <br />
            persönlich beraten
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto mt-5 sm:mt-6 max-w-[36ch] text-[19px] sm:text-[24px] leading-snug text-ink-muted dark:text-slate-300"
          >
            Original-Ersatzteile nach Typenschild, ausgewählte Markengeräte und eine ehrliche
            Einschätzung direkt von{" "}
            <span translate="no" className="notranslate font-medium text-primary dark:text-white">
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
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center rounded-full bg-accent hover:bg-accent-hover px-7 text-[17px] font-medium text-white transition-colors cursor-pointer"
            >
              Anfrage schicken
            </button>
            <a
              href={heroDirectWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(50)}
              data-testid="hero-direct-whatsapp-btn"
              className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center gap-2 rounded-full border border-accent dark:border-accent-light px-7 text-[17px] font-medium text-accent dark:text-accent-light hover:bg-accent hover:text-white dark:hover:bg-accent-light dark:hover:text-slate-950 transition-colors"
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
            className="mt-6 inline-flex min-h-[40px] items-center gap-2 text-[15px] text-ink-muted dark:text-slate-300 hover:text-accent dark:hover:text-white transition-colors"
          >
            <span className="star-cascade flex items-center gap-0.5 text-accent dark:text-accent-light" aria-hidden="true">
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
            <div className="relative aspect-[4/5] sm:aspect-[16/11] w-full overflow-hidden rounded-[28px] sm:rounded-[36px] bg-surface dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10">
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
            <p className="mt-4 text-[14px] text-ink-faint dark:text-slate-400">
              <span translate="no" className="notranslate">{business.owner}</span>, Inhaber.
              Termine nach kurzer Absprache.
            </p>
          </motion.div>
        </div>

        {/* Facts — quiet numbers, no boxes */}
        <div className="container-page relative z-10 mt-16 sm:mt-20 pb-16 sm:pb-24">
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-6 text-center">
            {stats.map(({ prefix, value, decimals, suffix, label }) => (
              <div key={label} className="min-w-0">
                <dt className="sr-only">{label}</dt>
                <dd className="text-[34px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-none text-primary dark:text-slate-100 tabular-nums">
                  <CountUp prefix={prefix} target={value} decimals={decimals} suffix={suffix} />
                </dd>
                <dd className="mt-2 text-[14px] sm:text-[15px] text-ink-muted dark:text-slate-400">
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
        className="border-y border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-950 py-6 sm:py-8"
      >
        <div className="container-page space-y-1.5">
          <p className="text-center text-[14px] text-ink-faint dark:text-slate-400 pb-2">
            Originalteile und Beratung für alle gängigen Marken
          </p>
          <BrandLogoTicker
            items={FEATURED_APPLIANCE_BRANDS}
            onSelectBrand={handleSelectBrandFromMarquee}
          />
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 2: INTERACTIVE 3D SPARE-PARTS EXPLORER (PRESERVED)
      ══════════════════════════════════════════════════════════════════ */}
      <Suspense
        fallback={
          <section
            id="3d-explorer"
            aria-busy="true"
            className="border-b border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950 py-7 sm:py-10"
          >
            <div className="container-page">
              <div className="h-[440px] sm:h-[520px] w-full rounded-[22px] border border-primary/[0.08] dark:border-white/10 bg-white/80 dark:bg-slate-900/70" />
            </div>
          </section>
        }
      >
        <SparePartsExplorer3D
          activeAppliance={explorerAppliance}
          onChangeAppliance={setExplorerAppliance}
          onRequestPart={handleRequestPartFromExplorer}
          onRequestOtherDevice={handleRequestOtherDeviceFromExplorer}
        />
      </Suspense>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 3: CLEAN VISUAL FACHHANDEL PROMO SHOWCASE (§ 14 GEWO)
      ══════════════════════════════════════════════════════════════════ */}
      <section
        id="leistungen"
        aria-labelledby="how-we-help-heading"
        className="cv-auto relative bg-white dark:bg-slate-950 py-20 sm:py-28"
      >
        <div className="container-page relative z-10">
          <FadeUp>
            <div className="text-center max-w-2xl mx-auto">
              <h2
                id="how-we-help-heading"
                className="text-[36px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.07] tracking-[-0.03em] text-primary dark:text-slate-100"
              >
                Wie ich Ihnen helfen kann
              </h2>
              <p className="mt-4 text-[19px] sm:text-[21px] text-ink-muted dark:text-slate-300">
                Für alle bekannten Marken, unkompliziert und nach persönlicher Absprache.
              </p>
            </div>
          </FadeUp>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
            {helpPillars.map((pillar) => (
              <button
                key={pillar.title}
                type="button"
                onClick={() => handleSelectPillar(pillar.requestType, pillar.prefillTopic)}
                className="group flex h-full flex-col overflow-hidden rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-900 text-center cursor-pointer transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.01]"
              >
                <div className="px-6 pt-9 sm:pt-10">
                  <h3 className="text-[28px] font-semibold tracking-[-0.025em] leading-tight text-primary dark:text-slate-100">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-[17px] text-ink-muted dark:text-slate-300">
                    {pillar.subline}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-0.5 text-[17px] font-medium text-accent dark:text-accent-light group-hover:underline">
                    Kurz anfragen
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

      {/* Deep Royal Navy call-to-action band matching Hannachi brand palette */}
      <section className="cv-auto bg-hero-gradient py-20 sm:py-28 text-center">
        <div className="container-page">
          <FadeUp>
            <h2 className="mx-auto max-w-[18ch] text-[36px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.07] tracking-[-0.03em] text-white">
              Einfach das Typenschild fotografieren
            </h2>
            <p className="mx-auto mt-4 max-w-[42ch] text-[19px] sm:text-[21px] text-slate-300">
              Schicken Sie mir das Foto kurz per WhatsApp. Ich suche das passende Teil heraus und
              sage Ihnen unverbindlich Bescheid, was es kostet.
            </p>
            <div className="mt-8 flex flex-col min-[420px]:flex-row items-center justify-center gap-3 sm:gap-4">
              <a
                href={business.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHapticFeedback(35)}
                className="inline-flex min-h-[48px] w-full min-[420px]:w-auto items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-7 text-[17px] font-medium text-white transition-colors"
              >
                <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
                Foto per <span translate="no" className="notranslate">WhatsApp</span> schicken
              </a>
              <a
                href={place.phoneHref}
                onClick={() => triggerHapticFeedback(35)}
                className="inline-flex min-h-[48px] items-center justify-center gap-1 px-4 text-[17px] text-accent-light hover:underline tabular-nums"
              >
                <span>Anrufen:&nbsp;</span>
                <span dir="ltr" translate="no" className="notranslate">
                  {place.phoneDisplay}
                </span>
                <ChevronRight size={17} aria-hidden="true" />
              </a>
            </div>
          </FadeUp>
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
            className="border-t border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950 py-9 sm:py-16"
          >
            <div className="container-page">
              <div className="h-[320px] w-full rounded-[22px] border border-primary/[0.08] dark:border-white/10 bg-white/80 dark:bg-slate-900/70" />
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
        className="cv-auto relative scroll-mt-[68px] overflow-hidden bg-white dark:bg-slate-950 border-t border-primary/[0.08] dark:border-white/10 py-20 sm:py-28"
      >
        <div className="container-page relative z-10">
          <FadeUp>
            <div className="max-w-xl mx-auto text-center mb-10 sm:mb-14">
              <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-primary dark:text-slate-100">
                Schreiben Sie mir kurz
              </h2>
              <p className="mt-3 text-[19px] text-ink-muted dark:text-slate-300">
                Ein paar Angaben reichen, danach öffnet sich direkt Ihr{" "}
                <span translate="no" className="notranslate">
                  WhatsApp
                </span>
                -Chat mit mir.
              </p>
            </div>
          </FadeUp>

          <div className="grid gap-6 lg:gap-7 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8 min-w-0 w-full">
              <Suspense
                fallback={
                  <div
                    aria-busy="true"
                    className="min-h-[380px] w-full rounded-[22px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900"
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

            <aside className="lg:col-span-4 min-w-0 w-full lg:sticky lg:top-[84px]">
              <div className="relative overflow-hidden rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-900 p-6 sm:p-7 text-primary dark:text-slate-100 space-y-5">
                  <div className="flex items-center gap-4 pb-5 border-b border-primary/[0.08] dark:border-white/10">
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
                      <p className="text-[13px] text-ink-muted dark:text-slate-400">
                        Inhaber
                      </p>
                      <h3
                        translate="no"
                        className="notranslate text-[19px] font-semibold truncate"
                      >
                        {business.owner}
                      </h3>
                      <p className="text-[13px] text-ink-muted dark:text-slate-400">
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
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-4 py-3 text-[17px] font-medium text-white transition-colors"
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
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-accent dark:border-accent-light px-4 py-3 text-[17px] font-medium text-accent dark:text-accent-light hover:bg-accent hover:text-white transition-colors"
                    >
                      <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
                      <span>
                        Direkt per <span translate="no" className="notranslate">WhatsApp</span>
                      </span>
                    </a>
                  </div>

                  <div className="pt-5 border-t border-primary/[0.08] dark:border-white/10 space-y-2.5 text-[14px] text-ink-muted dark:text-slate-400">
                    <p className="flex items-center gap-2">
                      <Clock size={15} className="shrink-0 text-accent dark:text-accent-light" aria-hidden="true" />
                      <span className="tabular-nums">Mo.–Sa., 08:00–18:00 Uhr</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPin
                        size={14}
                        className="shrink-0 mt-0.5 text-accent dark:text-accent-light"
                        aria-hidden="true"
                      />
                      <span translate="no" className="notranslate">
                        {business.street}, {business.zip} {business.city}
                      </span>
                    </p>
                    <p className="pt-1">
                      Termine nach Absprache ·{" "}
                      <Link
                        href="/kontakt"
                        className="text-accent dark:text-accent-light hover:underline"
                      >
                        Anfahrt ansehen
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
