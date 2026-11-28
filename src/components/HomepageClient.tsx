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
  ArrowRight,
  Shield,
  Award,
  MessageCircle,
  MapPin,
  PackageSearch,
  ShieldCheck,
  Clock,
  Check,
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
import { usePreloadHeroImages } from "@/lib/usePreloadHeroImages";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { hapticTap, triggerHapticFeedback } from "@/lib/haptics";
import AvailabilityBadge from "@/components/AvailabilityBadge";
import { HeroAnimatedBackdrop, SectionAmbientMesh } from "@/components/HeroAnimatedBackdrop";
import {
  resolveExplorerAppliance,
  type ExplorerApplianceId,
} from "@/components/explorer3d/types";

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
    badge: "Geprüfter Bestand",
    title: "An- & Verkauf",
    subline: "Markengeräte mit Verkäufergarantie",
    requestType: "replacement_offer",
    prefillTopic: "Anfrage zu An- & Verkauf geprüfter Markengeräte",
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
  const { isMobileViewport } = usePreloadHeroImages();
  const prefersReducedMotion = useReducedMotion();
  const heroSectionRef = useRef<HTMLElement>(null);

  const [selectedDevice, setSelectedDevice] = useState<string>("");
  const [explorerAppliance, setExplorerAppliance] =
    useState<ExplorerApplianceId>("waschmaschine");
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
      suffix: " ★",
      label: `Google (${place.userRatingCount})`,
      icon: Star,
    },
    { value: 1, suffix: " : 1", label: "Direkt mit Inhaber", icon: Shield },
    { prefix: "Mo.–Sa. ", value: 18, suffix: " Uhr", label: "Ab 08:00 erreichbar", icon: Clock },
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
    const resolved = resolveExplorerAppliance(device);
    if (resolved) {
      setExplorerAppliance(resolved);
    }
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
          el.querySelector<HTMLElement>('[data-field="firstName"]') ||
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

  const handleScrollToExplorer = () => {
    hapticTap();
    if (resolvedHeroDevice) {
      const resolved = resolveExplorerAppliance(resolvedHeroDevice);
      if (resolved) {
        setExplorerAppliance(resolved);
      }
    }
    const el = document.getElementById("3d-explorer");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      {/* ══════════════════════════════════════════════════════════════════
          SECTION 1: FLAGSHIP HERO WITH INTERACTIVE QUICK-SELECTOR CONSOLE
      ══════════════════════════════════════════════════════════════════ */}
      <section
        ref={heroSectionRef}
        className="relative overflow-x-clip bg-primary-dark pt-4 pb-5 sm:pt-7 sm:pb-8 lg:pt-8 lg:pb-10 border-b border-white/10"
      >
        <HeroAnimatedBackdrop variant="hero-water-drum" />

        <div className="container-page relative z-10">
          <div className="grid gap-5 lg:grid-cols-12 lg:items-stretch lg:gap-7">
            {/* Left Column (7 cols): Short Headline + Specular Quick-Selector Console */}
            <div className="lg:col-span-7 flex flex-col justify-between min-w-0">
              <div>
              {/* Compact Trust Eyebrow */}
              <div className="overflow-hidden">
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="mb-2.5 sm:mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-[13px] font-semibold text-white/75"
                >
                  <a
                    href="#kundenstimmen"
                    className="inline-flex items-center gap-1.5 text-accent-light font-extrabold hover:underline"
                  >
                    <Star
                      size={12}
                      className="fill-amber-400 text-amber-400 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">
                      <span translate="no" className="notranslate">
                        {ratingFormatted}
                      </span>{" "}
                      ★{" "}
                      <span translate="no" className="notranslate">
                        Google
                      </span>{" "}
                      ({place.userRatingCount})
                    </span>
                  </a>
                  <span aria-hidden="true" className="text-white/30">
                    ·
                  </span>
                  <span className="font-bold text-white/95">
                    Seit <span className="text-[#E86A7D]">{business.founded}</span> in{" "}
                    <span translate="no" className="notranslate">
                      Osnabrück
                    </span>
                  </span>
                  <span aria-hidden="true" className="hidden sm:inline text-white/30">
                    ·
                  </span>
                  <AvailabilityBadge className="basis-full sm:basis-auto" />
                </motion.div>
              </div>

              <div className="overflow-hidden pb-1">
                <h1 className="text-[24px] min-[375px]:text-[28px] sm:text-[36px] lg:text-[42px] font-extrabold leading-[1.14] tracking-[-0.025em] text-white text-balance">
                  <RevealText
                    trigger="mount"
                    delay={0.05}
                    segments={[
                      { text: "Elektrohaushaltsgeräte & Ersatzteile " },
                      {
                        text: "in Osnabrück",
                        className: "text-[#7AC4F4]",
                      },
                    ]}
                  />
                </h1>
              </div>

              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.5,
                  delay: 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-2.5 sm:mt-3 max-w-[56ch] text-[14px] sm:text-[16px] leading-relaxed text-white/85"
              >
                Seit {business.founded} Ihr persönlicher Fachhandel bei{" "}
                <strong translate="no" className="notranslate text-white font-semibold">
                  {business.owner}
                </strong>{" "}
                für Groß- &amp; Kleingeräte aller Marken: ehrliche Beratung, Original- &amp;
                Qualitäts-Ersatzteile nach Typenschild sowie An- &amp; Verkauf geprüfter
                Markengeräte – Termine nach Vereinbarung in{" "}
                <span translate="no" className="notranslate">
                  Osnabrück
                </span>
                .
              </motion.p>
              </div>

              {/* Specular Quick-Selector Console (Simple, 1-Tap Direct Action) */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0, transitionEnd: { transform: "none" } }}
                transition={{
                  duration: 0.4,
                  delay: 0.1,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="hero-glass-console mt-4 sm:mt-5 rounded-2xl border border-white/12 bg-slate-900/80 p-3.5 sm:p-4 space-y-2.5 sm:space-y-3 shadow-xl shadow-slate-950/35"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 inset-x-10 h-px bg-gradient-to-r from-transparent via-sky-300/35 to-transparent"
                />

                <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white min-w-0">
                    1. Gerät wählen{" "}
                    <span className="font-normal text-white/55">(optional)</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleScrollToExplorer}
                    className="inline-flex min-h-[36px] -my-1.5 items-center gap-1 px-1.5 text-[11px] font-semibold text-accent-light hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    <span>Bauteile in 3D ↓</span>
                  </button>
                </div>

                {/* 5 Visual Appliance Tiles */}
                <div className="relative z-10 grid grid-cols-6 sm:grid-cols-5 gap-1.5 sm:gap-2">
                  {heroQuickDevices.map((item, idx) => {
                    const isSelected = selectedDevice === item.device;
                    return (
                      <motion.button
                        key={item.device}
                        type="button"
                        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                        whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                        transition={{
                          type: "spring",
                          stiffness: 460,
                          damping: 28,
                          mass: 0.7,
                        }}
                        onClick={() => handleSelectDevice(item.device)}
                        aria-pressed={isSelected}
                        className={`${
                          idx < 3 ? "col-span-2 sm:col-span-1" : "col-span-3 sm:col-span-1"
                        } relative overflow-hidden min-w-0 min-h-[70px] sm:min-h-[76px] w-full flex flex-col items-center text-center justify-center gap-1.5 rounded-xl sm:rounded-2xl border px-1.5 py-2 sm:py-2.5 transition-colors duration-200 cursor-pointer ${
                          isSelected
                            ? "border-sky-300/60 text-white shadow-sm"
                            : "border-white/10 bg-white/[0.04] text-white/90 hover:border-white/25 hover:bg-white/[0.08]"
                        }`}
                      >
                        {isSelected && (
                          <motion.span
                            layoutId="hero-device-active-bg"
                            transition={
                              prefersReducedMotion
                                ? { duration: 0.1 }
                                : {
                                    type: "spring",
                                    stiffness: 420,
                                    damping: 34,
                                    mass: 0.75,
                                  }
                            }
                            aria-hidden="true"
                            className="absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl bg-accent"
                          />
                        )}
                        <AnimatePresence>
                          {isSelected && (
                            <motion.span
                              initial={
                                prefersReducedMotion ? false : { scale: 0, rotate: -25 }
                              }
                              animate={{ scale: 1, rotate: 0 }}
                              exit={prefersReducedMotion ? undefined : { scale: 0 }}
                              transition={{ type: "spring", stiffness: 480, damping: 24 }}
                              className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 z-10 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-white text-accent shadow-xs"
                            >
                              <Check size={9} strokeWidth={3.5} aria-hidden="true" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                        <span
                          className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                            isSelected
                              ? "border-white/30 bg-white/15 text-white"
                              : item.badgeClass
                          }`}
                        >
                          <ApplianceLogo device={item.device} size={21} />
                        </span>
                        <span
                          data-compact-label="true"
                          className="relative z-10 w-full truncate text-[10.5px] min-[375px]:text-[11px] xl:text-xs font-semibold leading-tight"
                        >
                          {item.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Optional Custom Input if "Sonstiges" is selected */}
                <AnimatePresence initial={false}>
                  {selectedDevice === "Sonstiges" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="relative z-10 overflow-hidden"
                    >
                      <input
                        type="text"
                        value={customOtherDevice}
                        onChange={(e) => setCustomOtherDevice(e.target.value)}
                        placeholder="Welches Gerät? (z. B. Trockner, Kaffeevollautomat)"
                        className="w-full min-h-[44px] rounded-xl border border-white/18 bg-slate-950/70 px-3.5 py-2 text-base sm:text-sm text-white placeholder:text-white/45 focus:border-accent focus:outline-none"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 3 Short 1-Tap Topic Chips */}
                <div className="relative z-10 space-y-1.5">
                  <p className="text-[11px] font-semibold text-white/75">
                    2. Anliegen wählen <span className="font-normal text-white/50">(optional)</span>
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {activeQuickTopics.map((problem) => {
                      const active = selectedSymptom === problem;
                      return (
                        <motion.button
                          key={`${selectedDevice || "all"}-${problem}`}
                          type="button"
                          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                          transition={{ type: "spring", stiffness: 480, damping: 26 }}
                          onClick={() => handleToggleSymptom(problem)}
                          aria-pressed={active}
                          className={`inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition-colors text-center leading-tight cursor-pointer ${
                            active
                              ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-100"
                              : "border-white/12 bg-white/[0.04] text-white/85 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                          }`}
                        >
                          {active && (
                            <Check size={11} className="text-emerald-300 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">{problem}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Direct 1-Tap Action Row: WhatsApp · Phone · Kurzformular */}
                <div className="relative z-10 pt-2.5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-12 items-stretch gap-1.5 sm:gap-2">
                  <motion.a
                    whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.975 }}
                    transition={{ type: "spring", stiffness: 460, damping: 26 }}
                    href={heroDirectWhatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => triggerHapticFeedback(50)}
                    data-testid="hero-direct-whatsapp-btn"
                    className="col-span-2 sm:col-span-6 min-w-0 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 sm:px-3.5 py-2 text-xs sm:text-[13px] font-semibold text-white shadow-xs transition-colors"
                  >
                    <MessageCircle size={16} className="text-white shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {whatsappDeviceButtonLabel ? (
                        <>
                          <span translate="no" className="notranslate">WhatsApp</span> · {whatsappDeviceButtonLabel}
                        </>
                      ) : (
                        <>
                          Direkt per <span translate="no" className="notranslate">WhatsApp</span> schreiben
                        </>
                      )}
                    </span>
                  </motion.a>
                  <motion.a
                    whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: "spring", stiffness: 480, damping: 26 }}
                    href={place.phoneHref}
                    onClick={() => triggerHapticFeedback(50)}
                    data-testid="hero-direct-call-btn"
                    className="col-span-1 sm:col-span-3 min-w-0 w-full inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/12 hover:border-white/25 px-2 sm:px-2.5 py-2 text-[11px] min-[375px]:text-[11.5px] sm:text-xs font-semibold text-white transition-colors tabular-nums overflow-hidden"
                  >
                    <Phone size={13} className="text-emerald-400 shrink-0" aria-hidden="true" />
                    <span dir="ltr" translate="no" className="notranslate truncate">
                      {place.phoneDisplay}
                    </span>
                  </motion.a>
                  <motion.button
                    whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: "spring", stiffness: 480, damping: 26 }}
                    type="button"
                    onClick={handleScrollToRequest}
                    data-testid="hero-direct-form-btn"
                    className="group/hero-form col-span-1 sm:col-span-3 min-w-0 w-full inline-flex min-h-[48px] items-center justify-center gap-1 sm:gap-1.5 rounded-xl bg-[#C92A42] hover:bg-[#b52239] px-2.5 py-2 text-[11.5px] sm:text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer overflow-hidden"
                  >
                    <span className="truncate">Formular</span>
                    <ArrowRight
                      size={13}
                      className="shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/hero-form:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </motion.button>
                </div>
              </motion.div>

              {/* Mobile Studio Portrait Frame */}
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.54, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 mx-auto w-full max-w-[440px] lg:hidden"
              >
                <div className="relative aspect-square sm:aspect-[4/5] max-h-[330px] sm:max-h-none w-full overflow-hidden rounded-2xl border border-white/15 bg-slate-900/90 shadow-xl shadow-slate-950/40">
                  <Image
                    src={herrHannachiImage}
                    alt="Kamal Hannachi: Fachhandel für Hausgeräte & Ersatzteile in Osnabrück"
                    fill
                    mobilePriority
                    preload
                    quality={95}
                    placeholder="blur"
                    blurDataURL={herrHannachiImage.blurDataURL}
                    sizes="(max-width: 640px) 94vw, 440px"
                    className="object-cover object-[50%_10%]"
                  />
                  <div className="pointer-events-none absolute inset-0 z-[6] bg-gradient-to-t from-slate-950/90 via-slate-950/10 to-transparent" />
                  <div className="hero-badge absolute inset-x-2.5 bottom-2.5 z-10 flex items-center justify-between gap-2.5 rounded-xl border border-white/15 bg-slate-950/88 px-3 py-2.5 text-white">
                    <div className="min-w-0">
                      <p
                        translate="no"
                        className="notranslate text-[12px] font-bold leading-tight text-white truncate"
                      >
                        {business.owner}
                      </p>
                      <p className="mt-0.5 text-[10.5px] font-medium text-white/75 truncate">
                        <span translate="no" className="notranslate">
                          {business.city}
                        </span>{" "}
                        · Termine nach Vereinbarung
                      </p>
                    </div>
                    <span
                      translate="no"
                      className="notranslate inline-flex items-center gap-1 text-xs font-bold text-amber-300 tabular-nums shrink-0"
                    >
                      <Star
                        size={12}
                        className="fill-amber-300 text-amber-300 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{ratingFormatted}</span>
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right Column (5 cols): Desktop Studio Portrait Stage */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="relative hidden lg:flex lg:col-span-5 flex-col"
            >
              <div className="group/portrait relative flex-1 min-h-[360px] overflow-hidden rounded-2xl border border-white/15 bg-slate-900/90 shadow-xl shadow-slate-950/45">
                <div className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/portrait:scale-[1.02]">
                  <Image
                    src={herrHannachiImage}
                    alt="Kamal Hannachi: Persönliche Hausgeräte-Beratung & Ersatzteile in Osnabrück"
                    fill
                    priority={!isMobileViewport}
                    preload={!isMobileViewport}
                    quality={95}
                    placeholder="blur"
                    blurDataURL={herrHannachiImage.blurDataURL}
                    sizes="(min-width: 1280px) 500px, (min-width: 1024px) 420px, 95vw"
                    className="object-cover object-[50%_15%]"
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 z-[6] bg-gradient-to-t from-slate-950/92 via-slate-950/15 to-transparent" />
                <div className="hero-badge absolute inset-x-4 bottom-4 z-10 rounded-xl border border-white/15 bg-slate-950/88 px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-accent-light font-semibold">
                    <span>Seit {business.founded}</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} className="shrink-0" aria-hidden="true" />
                      <span translate="no" className="notranslate">
                        {business.city}
                      </span>
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-white leading-snug">
                    <span translate="no" className="notranslate">
                      {business.owner}
                    </span>{" "}
                    · Alleininhaber
                  </p>
                  <div className="mt-1.5 pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] text-white/80">
                    <span>Termine nach Vereinbarung</span>
                    <span className="inline-flex items-center gap-1 font-bold text-amber-300 tabular-nums">
                      <Star
                        size={11}
                        className="fill-amber-300 text-amber-300 shrink-0"
                        aria-hidden="true"
                      />
                      <span translate="no" className="notranslate">
                        {ratingFormatted} ({place.userRatingCount})
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Unified 4-Fact Trust Strip */}
          <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/12 bg-slate-900/75 shadow-lg shadow-slate-950/30">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y divide-white/[0.08] lg:divide-y-0 lg:divide-x lg:divide-white/[0.08]">
              {stats.map(({ prefix, value, decimals, suffix, label, icon: Icon }, idx) => {
                const iconToneClass =
                  idx === 0
                    ? "border-sky-300/25 bg-sky-400/15 text-sky-300"
                    : idx === 1
                    ? "border-amber-300/25 bg-amber-400/15 text-amber-300"
                    : idx === 2
                    ? "border-emerald-300/25 bg-emerald-400/15 text-emerald-300"
                    : "border-indigo-300/25 bg-indigo-400/15 text-sky-200";

                return (
                  <div
                    key={label}
                    className="group/stat flex items-center gap-3 px-3.5 py-3 sm:px-4 sm:py-3.5 min-w-0 odd:border-r odd:border-white/[0.08] lg:odd:border-r-0 transition-colors duration-200 hover:bg-white/[0.03]"
                  >
                    <span
                      className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border ${iconToneClass}`}
                    >
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] sm:text-[17px] font-bold tracking-tight text-white leading-tight tabular-nums truncate">
                        <CountUp
                          prefix={prefix}
                          target={value}
                          decimals={decimals}
                          suffix={suffix}
                        />
                      </p>
                      <p className="mt-0.5 text-[11px] sm:text-xs font-medium text-white/70 leading-tight truncate">
                        {label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          SECTION 1.5: BRAND MARQUEE
      ══════════════════════════════════════════════════════════════════ */}
      <section
        aria-label="Unterstützte Hausgeräte-Marken"
        className="border-b border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-950 py-3 sm:py-3.5"
      >
        <div className="container-page space-y-1.5">
          <p className="text-center text-xs font-medium text-ink-faint">
            Alle gängigen Marken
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
            className="border-b border-primary/8 dark:border-white/10 bg-slate-950 py-7 sm:py-10"
          >
            <div className="container-page">
              <div className="h-[440px] sm:h-[520px] w-full rounded-2xl border border-white/10 bg-slate-900/70" />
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
        className="cv-auto section relative overflow-hidden bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-white/10"
      >
        <SectionAmbientMesh variant="pillars" />
        <div className="container-page relative z-10 space-y-5 sm:space-y-6">
          <FadeUp>
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
              <div>
                <p className="eyebrow">
                  Fachhandel · <span translate="no" className="notranslate">{business.city}</span>
                </p>
                <h2
                  id="how-we-help-heading"
                  className="mt-1 text-2xl font-bold text-primary dark:text-slate-100 sm:text-3xl text-balance"
                >
                  <RevealText segments={[{ text: "Ersatzteile, Markengeräte & Beratung" }]} />
                </h2>
              </div>
              <p className="text-xs font-medium text-ink-faint">
                Alle Marken · Termine nach Vereinbarung
              </p>
            </div>
          </FadeUp>

          {/* 3 Full-Bleed Visual Showcase Tiles (Zero Long Copy) */}
          <StaggerContainer className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-3">
            {helpPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <StaggerItem key={pillar.title} className="h-full">
                  <button
                    type="button"
                    onClick={() => handleSelectPillar(pillar.requestType, pillar.prefillTopic)}
                    className={`group relative block h-56 sm:h-60 w-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 text-left shadow-card transition-[transform,border-color,box-shadow] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-card-hover cursor-pointer ${pillar.photo.fallbackGradient}`}
                  >
                    <img
                      src={pillar.photo.src}
                      alt={pillar.photo.alt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071126]/92 via-[#071126]/40 to-[#071126]/10"
                    />

                    {/* Top Right Icon Accent */}
                    <div className="absolute top-3.5 right-3.5 z-10">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-slate-950/80 text-sky-300">
                        <Icon size={15} aria-hidden="true" />
                      </span>
                    </div>

                    {/* Bottom Bold Visual Headline + Unboxed Kicker + 1-Tap Arrow */}
                    <div className="absolute inset-x-4 bottom-4 z-10 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-sky-300 leading-tight">
                          {pillar.badge}
                        </p>
                        <h3 className="mt-0.5 text-xl font-bold tracking-tight text-white leading-tight">
                          {pillar.title}
                        </h3>
                        <p className="mt-1 text-xs font-medium text-white/80 leading-snug">
                          {pillar.subline}
                        </p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-slate-950/70 text-white transition-[transform,background-color,border-color] duration-200 group-hover:bg-accent group-hover:border-accent group-hover:translate-x-0.5">
                        <ArrowRight size={15} aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                </StaggerItem>
              );
            })}
          </StaggerContainer>

          {/* Sleek Legal Promo Strip (Direct WhatsApp & Call) */}
          <FadeUp>
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-primary-dark px-5 py-4 sm:px-6 sm:py-5 text-white shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-base sm:text-lg font-bold tracking-tight text-white leading-snug">
                    Typenschild fotografieren – direkt anfragen.
                  </p>
                  <p className="mt-0.5 text-xs text-white/70">
                    Unverbindliche Auskunft zu Ersatzteilen &amp; Markengeräten ·{" "}
                    <span translate="no" className="notranslate text-white/90 font-semibold">
                      {business.owner}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                  <a
                    href={business.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => triggerHapticFeedback(35)}
                    className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <MessageCircle size={15} className="shrink-0" aria-hidden="true" />
                    <span translate="no" className="notranslate">WhatsApp</span>
                  </a>
                  <a
                    href={place.phoneHref}
                    onClick={() => triggerHapticFeedback(35)}
                    className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-white/18 bg-white/[0.06] hover:bg-white/[0.12] hover:border-white/30 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap tabular-nums"
                  >
                    <Phone size={14} className="text-emerald-400 shrink-0" aria-hidden="true" />
                    <span dir="ltr" translate="no" className="notranslate">
                      {place.phoneDisplay}
                    </span>
                  </a>
                </div>
              </div>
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
            className="border-t border-primary/8 dark:border-white/10 bg-surface dark:bg-slate-950 py-7 sm:py-10"
          >
            <div className="container-page">
              <div className="h-[320px] w-full rounded-2xl border border-primary/10 dark:border-white/10 bg-white/80 dark:bg-slate-900/70" />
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
        className="cv-auto section relative scroll-mt-[72px] lg:scroll-mt-[84px] overflow-hidden bg-surface dark:bg-slate-950 border-t border-slate-200/80 dark:border-white/10"
      >
        <SectionAmbientMesh variant="inquiry" />
        <div className="container-page relative z-10">
          <FadeUp>
            <div className="max-w-xl mx-auto text-center mb-6 sm:mb-8">
              <h2 className="text-2xl font-bold text-primary dark:text-slate-100 sm:text-3xl text-balance">
                <RevealText segments={[{ text: "Direkt per WhatsApp anfragen" }]} />
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-ink-muted">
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
                    className="min-h-[380px] w-full rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900"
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
              <div className="relative overflow-hidden rounded-2xl bg-primary-dark p-5 sm:p-6 text-white shadow-lg shadow-slate-950/20 border border-white/10 space-y-4">
                  <div className="flex items-center gap-3.5 pb-4 border-b border-white/10">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/20">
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
                      <p className="text-xs font-medium text-accent-light">
                        Alleininhaber · Direktkontakt
                      </p>
                      <h3
                        translate="no"
                        className="notranslate text-base font-bold text-white truncate"
                      >
                        {business.owner}
                      </h3>
                      <p className="text-xs text-white/65">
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
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-accent hover:bg-accent-dark px-4 py-3 text-sm font-semibold text-white transition-colors"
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
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-3 text-sm font-semibold text-white transition-colors"
                    >
                      <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
                      <span>
                        Direkt per <span translate="no" className="notranslate">WhatsApp</span>
                      </span>
                    </a>
                  </div>

                  <div className="pt-4 border-t border-white/10 space-y-2 text-xs text-white/80">
                    <p className="flex items-center gap-2">
                      <Clock size={14} className="text-accent-light shrink-0" aria-hidden="true" />
                      <span className="tabular-nums">Mo.–Sa., 08:00–18:00 Uhr</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPin
                        size={14}
                        className="text-accent-light shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span translate="no" className="notranslate">
                        {business.street}, {business.zip} {business.city}
                      </span>
                    </p>
                    <p className="pt-1 text-white/60">
                      Termine nach Vereinbarung ·{" "}
                      <Link
                        href="/kontakt"
                        className="text-accent-light hover:underline font-semibold"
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
