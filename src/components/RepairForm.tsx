"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { business } from "@/data/site";
import GoogleMapsPinModal from "@/components/GoogleMapsPinModal";
import OsmTileMap from "@/components/OsmTileMap";
import {
  clearRepairDraft,
  emptyValues,
  osnabrueckServiceAreas,
  prepareImmediateWhatsAppHandoff,
  resolveVerifiedFallbackLocation,
  reverseGeocodePosition,
  submitRepairRequest,
  type InquiryMode,
  type RepairValues,
  type VerifiedLocationInfo,
} from "@/lib/repairRequest";
import { hapticSuccess, triggerHapticFeedback } from "@/lib/haptics";

export type RequestTypeId = "check_parts" | "replacement_offer" | "warranty";

const DEVICE_SUGGESTIONS = [
  "Waschmaschine",
  "Geschirrspüler",
  "Kühlschrank / Gefriergerät",
  "Backofen / Herd",
  "Wäschetrockner",
  "Kaffeevollautomat",
  "Ceranfeld / Induktion",
  "Dunstabzugshaube",
  "Mikrowelle",
];

const QUICK_DEVICE_CHIPS = [
  { label: "Waschmaschine", value: "Waschmaschine" },
  { label: "Geschirrspüler", value: "Geschirrspüler" },
  { label: "Kühlschrank", value: "Kühlschrank / Gefriergerät" },
  { label: "Backofen / Herd", value: "Backofen / Herd" },
  { label: "Trockner", value: "Wäschetrockner" },
  { label: "Kaffeevollautomat", value: "Kaffeevollautomat" },
  { label: "Ceranfeld / Induktion", value: "Ceranfeld / Induktion" },
  { label: "Dunstabzug", value: "Dunstabzugshaube" },
] as const;

export function resolveInitialDevice(input: string): { device: string; custom: string } {
  if (!input) return { device: "", custom: "" };
  const clean = input.trim().toLowerCase();

  if (clean.includes("wasch") && !clean.includes("trockner") && !clean.includes("geschirr")) {
    return { device: "Waschmaschine", custom: "" };
  }
  if (clean.includes("kühl") || clean.includes("gefrier") || clean.includes("kuehl")) {
    return { device: "Kühlschrank / Gefriergerät", custom: "" };
  }
  if (clean.includes("spül") || clean.includes("geschirr") || clean.includes("spuel")) {
    return { device: "Geschirrspüler", custom: "" };
  }
  if (clean.includes("ofen") || clean.includes("herd") || clean.includes("back")) {
    return { device: "Backofen / Herd", custom: "" };
  }
  if (clean.includes("trockner")) {
    return { device: "Wäschetrockner", custom: "" };
  }
  if (clean.includes("kaffee") || clean.includes("jura") || clean.includes("delonghi")) {
    return { device: "Kaffeevollautomat", custom: "" };
  }
  if (clean === "sonstiges" || clean.includes("anderes")) {
    return { device: "", custom: "" };
  }
  return { device: input.trim(), custom: "" };
}

type SimpleFormErrors = {
  firstName?: string;
  lastName?: string;
  device?: string;
  problem?: string;
  email?: string;
  privacy?: string;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function launchWhatsAppDirectly(url: string) {
  if (typeof document === "undefined" || !url) return;
  try {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch {
    // Fallback button on the confirmation card handles manual opening
  }
}

export default function RepairForm({
  defaultDevice = "",
  defaultSymptom = "",
  defaultBrand = "",
  defaultMode = "repair",
  selectionSeq = 0,
  compact = false,
}: {
  defaultDevice?: string;
  defaultSymptom?: string;
  defaultBrand?: string;
  defaultMode?: InquiryMode;
  defaultRequestType?: RequestTypeId;
  selectionSeq?: number;
  compact?: boolean;
}) {
  const uid = useId();
  const prefersReducedMotion = useReducedMotion();
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const deviceSliderRef = useRef<HTMLDivElement>(null);
  const locationSliderRef = useRef<HTMLDivElement>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);
  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  }>({ isDown: false, startX: 0, scrollLeft: 0, moved: false });

  const initialDevice = resolveInitialDevice(defaultDevice).device;

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [device, setDevice] = useState(() =>
    defaultBrand && initialDevice
      ? `${defaultBrand} ${initialDevice}`
      : initialDevice || defaultBrand || ""
  );
  const [problem, setProblem] = useState(defaultSymptom || "");
  const [email, setEmail] = useState("");
  const [isLocationExpanded, setIsLocationExpanded] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [locationText, setLocationText] = useState("");
  const [verifiedLocation, setVerifiedLocation] = useState<VerifiedLocationInfo | null>(null);
  const [gpsStatus, setGpsStatus] = useState<
    "idle" | "locating" | "shared" | "map-pin" | "region" | "error"
  >("idle");
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const [errors, setErrors] = useState<SimpleFormErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [submitErrorMsg, setSubmitErrorMsg] = useState<string | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [messageText, setMessageText] = useState("");
  const [copied, setCopied] = useState(false);

  const id = (field: string) => `${uid}-${field}`;

  // Sync incoming pre-selections cleanly whenever a new trigger fires (without leaking stale values)
  useEffect(() => {
    if (selectionSeq === 0) return;
    const resolved = resolveInitialDevice(defaultDevice).device;
    const nextDevice =
      defaultBrand && resolved
        ? `${defaultBrand} ${resolved}`
        : resolved || defaultBrand || "";
    setDevice(nextDevice);
    setProblem(defaultSymptom || "");
    setErrors({});
  }, [defaultDevice, defaultSymptom, defaultBrand, selectionSeq]);

  useEffect(() => {
    if (status === "success" && successRef.current) {
      successRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [status]);

  function clearFieldError(field: keyof SimpleFormErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  // Smooth mouse-drag & wheel horizontal scrolling for single-row chip strips
  function handleSliderMouseDown(
    e: React.MouseEvent<HTMLDivElement>,
    sliderEl: HTMLDivElement | null
  ) {
    if (!sliderEl) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.pageX - sliderEl.offsetLeft,
      scrollLeft: sliderEl.scrollLeft,
      moved: false,
    };
  }

  function handleSliderMouseMove(
    e: React.MouseEvent<HTMLDivElement>,
    sliderEl: HTMLDivElement | null
  ) {
    if (!dragStateRef.current.isDown || !sliderEl) return;
    const x = e.pageX - sliderEl.offsetLeft;
    const walk = x - dragStateRef.current.startX;
    if (Math.abs(walk) > 4) {
      dragStateRef.current.moved = true;
      sliderEl.scrollLeft = dragStateRef.current.scrollLeft - walk;
    }
  }

  function handleSliderMouseUp() {
    dragStateRef.current.isDown = false;
  }

  function handleSliderWheel(
    e: React.WheelEvent<HTMLDivElement>,
    sliderEl: HTMLDivElement | null
  ) {
    if (!sliderEl) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && sliderEl.scrollWidth > sliderEl.clientWidth) {
      sliderEl.scrollLeft += e.deltaY;
    }
  }

  async function detectGpsLocation() {
    if (gpsStatus === "locating") return;
    triggerHapticFeedback(25);
    setIsLocationExpanded(true);

    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGpsStatus("error");
      setGpsNotice(
        "Ihr Browser unterstützt leider kein GPS. Sie können einfach Ihren Pin auf der Karte setzen oder den Ort antippen."
      );
      return;
    }

    setGpsStatus("locating");
    setGpsNotice(null);

    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 8000,
          maximumAge: 60000,
        });
      });

      const info = await reverseGeocodePosition(
        pos.coords.latitude,
        pos.coords.longitude,
        pos.coords.accuracy
      );

      const resolvedText =
        info.formattedAddress ||
        [info.streetAddress, info.zipAndCity].filter(Boolean).join(", ") ||
        info.zipAndCity;

      setVerifiedLocation(info);
      setLocationText(resolvedText);
      setGpsStatus("shared");
      setGpsNotice(null);
      hapticSuccess();
    } catch {
      setGpsStatus("error");
      setGpsNotice(
        "Der Standortzugriff ist im Browser blockiert. Setzen Sie einfach den Pin auf der Karte oder wählen Sie Ihren Ort aus."
      );
    }
  }

  function handleOpenPinModal() {
    triggerHapticFeedback(30);
    setIsLocationExpanded(true);
    setIsPinModalOpen(true);
  }

  function handleConfirmMapPin(pinnedLocation: VerifiedLocationInfo) {
    const formatted =
      pinnedLocation.formattedAddress ||
      [pinnedLocation.streetAddress, pinnedLocation.zipAndCity].filter(Boolean).join(", ") ||
      pinnedLocation.zipAndCity;
    setVerifiedLocation(pinnedLocation);
    setLocationText(formatted);
    setGpsStatus("map-pin");
    setGpsNotice(null);
    setIsLocationExpanded(true);
    setIsPinModalOpen(false);
    hapticSuccess();
  }

  function handleSelectAreaChip(areaValue: string) {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false;
      return;
    }
    triggerHapticFeedback(20);
    const fallbackLoc = resolveVerifiedFallbackLocation(areaValue);
    setVerifiedLocation(fallbackLoc);
    setLocationText(areaValue);
    setGpsStatus("region");
    setGpsNotice(null);
  }

  function handleRemoveAndCloseLocation() {
    triggerHapticFeedback(20);
    setLocationText("");
    setVerifiedLocation(null);
    setGpsStatus("idle");
    setGpsNotice(null);
    setIsLocationExpanded(false);
  }

  function validateForm(): SimpleFormErrors {
    const next: SimpleFormErrors = {};
    if (firstName.trim().length < 2) {
      next.firstName = "Bitte tragen Sie Ihren Vornamen ein.";
    }
    if (device.trim().length < 2) {
      next.device = "Bitte geben Sie an, um welches Gerät es geht (z. B. Waschmaschine).";
    }
    if (problem.trim().length < 3) {
      next.problem = "Beschreiben Sie bitte kurz, worum es geht.";
    }
    if (email.trim() && !EMAIL_REGEX.test(email.trim())) {
      next.email = "Diese E-Mail-Adresse sieht noch nicht ganz richtig aus.";
    }
    if (!privacyAccepted) {
      next.privacy = "Bitte bestätigen Sie kurz den Datenschutzhinweis.";
    }
    return next;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (status === "submitting") return;

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstKey = Object.keys(validationErrors)[0];
      if (firstKey) {
        const el = formRef.current?.querySelector<HTMLElement>(
          `[data-field="${firstKey}"]`
        );
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      }
      return;
    }

    setErrors({});
    setSubmitErrorMsg(null);

    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    const cleanDevice = device.trim();
    const isGenericDeviceLabel =
      cleanDevice.toLowerCase() === "sonstiges" || cleanDevice.includes("Anderes");
    const cleanLocation = locationText.trim();
    const hasLocation =
      isLocationExpanded && (cleanLocation.length >= 2 || verifiedLocation !== null);

    const resolvedLoc =
      hasLocation && !verifiedLocation && cleanLocation.length >= 3
        ? resolveVerifiedFallbackLocation(cleanLocation)
        : verifiedLocation;

    const submissionPayload: RepairValues = {
      ...emptyValues,
      inquiryMode: defaultMode,
      visitType: hasLocation ? "home_visit" : "workshop",
      device: cleanDevice,
      customDevice: isGenericDeviceLabel ? cleanDevice : "",
      brand: "",
      model: "",
      problem: problem.trim(),
      urgency: "normal",
      callbackTime: "Jederzeit erreichbar",
      zip: hasLocation
        ? resolvedLoc?.zipAndCity ||
          (cleanLocation.length >= 3 ? cleanLocation : "49082 Osnabrück")
        : "",
      streetAddress: hasLocation
        ? cleanLocation && cleanLocation !== (resolvedLoc?.zipAndCity || "")
          ? cleanLocation
          : resolvedLoc?.streetAddress || ""
        : "",
      mapsLocationUrl: hasLocation ? resolvedLoc?.mapsUrl || "" : "",
      locationVerified: hasLocation ? Boolean(verifiedLocation) : false,
      coordinates:
        hasLocation && resolvedLoc
          ? {
              lat: resolvedLoc.lat,
              lng: resolvedLoc.lng,
              accuracy: resolvedLoc.accuracy,
            }
          : null,
      name: fullName,
      phone: "",
      email: email.trim(),
      preferredChannel: "whatsapp",
    };

    const immediateHandoff = prepareImmediateWhatsAppHandoff(submissionPayload);
    if (!immediateHandoff.whatsappUrl) {
      setSubmitErrorMsg("Schauen Sie bitte kurz über Ihre Angaben und versuchen Sie es noch einmal.");
      setStatus("error");
      return;
    }

    // Launch WhatsApp synchronously inside the submit gesture so mobile/desktop browsers allow it
    hapticSuccess();
    launchWhatsAppDirectly(immediateHandoff.whatsappUrl);

    setWhatsappUrl(immediateHandoff.whatsappUrl);
    setMessageText(immediateHandoff.messageText);
    clearRepairDraft();
    setStatus("success");

    // Persist inquiry in the background without blocking WhatsApp launch
    void submitRepairRequest(
      submissionPayload,
      honeypot,
      immediateHandoff.referenceId
    ).catch(() => {
      // WhatsApp was already opened with the full plain-text message
    });
  }

  async function handleCopyMessage() {
    if (!messageText) return;
    let didCopy = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(messageText);
        didCopy = true;
      }
    } catch {
      didCopy = false;
    }
    if (didCopy) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  }

  function handleReset() {
    setFirstName("");
    setLastName("");
    setDevice("");
    setProblem("");
    setEmail("");
    setIsLocationExpanded(false);
    setIsPinModalOpen(false);
    setLocationText("");
    setVerifiedLocation(null);
    setGpsStatus("idle");
    setGpsNotice(null);
    setPrivacyAccepted(false);
    setErrors({});
    setSubmitErrorMsg(null);
    setWhatsappUrl("");
    setMessageText("");
    setCopied(false);
    setStatus("idle");
  }

  if (status === "success") {
    return (
      <div
        ref={successRef}
        className="w-full max-w-full rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#30d158]/15 text-[#248a3d] dark:text-[#30d158]">
            <CheckCircle2 size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-lg sm:text-xl font-semibold text-primary dark:text-white">
              <span translate="no" className="notranslate">WhatsApp</span> wird geöffnet
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed">
              Vielen Dank, {firstName.trim()}! Falls sich{" "}
              <span translate="no" className="notranslate">WhatsApp</span> nicht von selbst
              geöffnet hat, tippen Sie einfach unten auf den Button.
            </p>
          </div>
        </div>

        {messageText && (
          <pre className="whitespace-pre-wrap break-words rounded-xl border border-black/[0.06] dark:border-white/10 bg-slate-50/80 dark:bg-slate-950 p-3.5 font-sans text-xs sm:text-sm leading-relaxed text-primary dark:text-slate-200">
            {messageText}
          </pre>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={whatsappUrl || business.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHapticFeedback(40)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-4 py-3 text-[17px] text-white transition-colors"
          >
            <MessageCircle size={17} className="shrink-0" aria-hidden="true" />
            <span>
              <span translate="no" className="notranslate">WhatsApp</span> öffnen
            </span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopyMessage()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-accent px-4 py-3 text-[17px] text-accent dark:text-accent-light hover:bg-accent hover:text-white transition-colors cursor-pointer"
          >
            {copied ? (
              <span key="rf-copied" className="inline-flex items-center gap-1.5">
                <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>Kopiert</span>
              </span>
            ) : (
              <span key="rf-copy" className="inline-flex items-center gap-1.5">
                <Copy size={16} className="shrink-0" aria-hidden="true" />
                <span>Text kopieren</span>
              </span>
            )}
          </button>
        </div>

        <div className="pt-2 border-t border-black/[0.08] dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <a
            href={business.phoneHref}
            onClick={() => triggerHapticFeedback(35)}
            className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-primary dark:text-slate-200 hover:text-accent transition-colors"
          >
            <Phone size={14} className="text-accent shrink-0" aria-hidden="true" />
            <span>
              Lieber anrufen:{" "}
              <span dir="ltr" translate="no" className="notranslate tabular-nums">
                {business.phoneDisplay}
              </span>
            </span>
          </a>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-accent hover:underline cursor-pointer"
          >
            <span>Neue Anfrage schreiben</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  const isSubmitting = status === "submitting";
  const previewLat = verifiedLocation?.lat ?? 52.2668;
  const previewLng = verifiedLocation?.lng ?? 8.0498;
  const previewZoom = verifiedLocation ? 15 : 6;
  const mapPreviewCommand = useMemo(
    () => ({ center: { lat: previewLat, lng: previewLng }, zoom: previewZoom, tick: 0 }),
    [previewLat, previewLng, previewZoom]
  );

  return (
    <>
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        noValidate
        className={`relative overflow-hidden w-full max-w-full rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 text-primary dark:text-slate-100 ${
          compact ? "p-4 sm:p-5" : "p-5 sm:p-7"
        }`}
      >
        {/* Honeypot field */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="hidden"
        />

        <fieldset disabled={isSubmitting} className="space-y-4">
          {/* 1. Vorname & Nachname */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor={id("firstName")}
                className="block text-xs sm:text-sm font-semibold text-primary dark:text-slate-100 mb-1.5"
              >
                Vorname <span className="text-accent">*</span>
              </label>
              <input
                id={id("firstName")}
                data-field="firstName"
                type="text"
                autoComplete="given-name"
                enterKeyHint="next"
                aria-invalid={Boolean(errors.firstName)}
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  clearFieldError("firstName");
                }}
                placeholder="Ihr Vorname"
                className={`w-full min-h-[46px] rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
                  errors.firstName
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
                    : "border-slate-200 dark:border-white/12 focus:border-accent focus:ring-accent/15"
                }`}
              />
              {errors.firstName && (
                <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                  <AlertCircle size={13} aria-hidden="true" />
                  <span>{errors.firstName}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={id("lastName")}
                className="block text-xs sm:text-sm font-semibold text-primary dark:text-slate-100 mb-1.5"
              >
                Nachname <span className="ml-1 text-xs font-normal text-ink-faint">(optional)</span>
              </label>
              <input
                id={id("lastName")}
                data-field="lastName"
                type="text"
                autoComplete="family-name"
                enterKeyHint="next"
                aria-invalid={Boolean(errors.lastName)}
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value);
                  clearFieldError("lastName");
                }}
                placeholder="Ihr Nachname"
                className={`w-full min-h-[46px] rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
                  errors.lastName
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
                    : "border-slate-200 dark:border-white/12 focus:border-accent focus:ring-accent/15"
                }`}
              />
              {errors.lastName && (
                <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                  <AlertCircle size={13} aria-hidden="true" />
                  <span>{errors.lastName}</span>
                </p>
              )}
            </div>
          </div>

          {/* 2. Gerät (Single-row horizontal sliding strip for quick device chips) */}
          <div className="min-w-0">
            <label
              htmlFor={id("device")}
              className="block text-xs sm:text-sm font-semibold text-primary dark:text-slate-100 mb-1.5"
            >
              Gerät <span className="text-accent">*</span>
            </label>
            <div
              ref={deviceSliderRef}
              role="group"
              aria-label="Gerät schnell wählen"
              onMouseDown={(e) => handleSliderMouseDown(e, deviceSliderRef.current)}
              onMouseMove={(e) => handleSliderMouseMove(e, deviceSliderRef.current)}
              onMouseUp={handleSliderMouseUp}
              onMouseLeave={handleSliderMouseUp}
              onWheel={(e) => handleSliderWheel(e, deviceSliderRef.current)}
              className="mb-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto edge-fade-x pr-6 no-scrollbar snap-x snap-mandatory py-0.5 touch-pan-x select-none cursor-grab active:cursor-grabbing"
            >
              {QUICK_DEVICE_CHIPS.map((chip) => {
                const isSelected = device.trim().toLowerCase() === chip.value.toLowerCase();
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => {
                      if (dragStateRef.current.moved) {
                        dragStateRef.current.moved = false;
                        return;
                      }
                      triggerHapticFeedback(20);
                      setDevice(chip.value);
                      clearFieldError("device");
                    }}
                    aria-pressed={isSelected}
                    className={`inline-flex min-h-[34px] shrink-0 whitespace-nowrap snap-start items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? "border-accent bg-accent/10 text-accent dark:border-sky-400/60 dark:bg-sky-500/15 dark:text-sky-200"
                        : "border-slate-200 dark:border-white/12 bg-slate-50/80 dark:bg-slate-950/70 text-ink-muted hover:border-accent/40 hover:bg-white dark:hover:bg-slate-800 hover:text-primary dark:hover:text-white"
                    }`}
                  >
                    {isSelected && <Check size={12} className="shrink-0" aria-hidden="true" />}
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
            <input
              id={id("device")}
              data-field="device"
              type="text"
              list={id("device-list")}
              enterKeyHint="next"
              aria-invalid={Boolean(errors.device)}
              value={device}
              onChange={(e) => {
                setDevice(e.target.value);
                clearFieldError("device");
              }}
              placeholder="z. B. Waschmaschine von Bosch oder Miele"
              className={`w-full min-h-[46px] rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
                errors.device
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
                  : "border-slate-200 dark:border-white/12 focus:border-accent focus:ring-accent/15"
              }`}
            />
            <datalist id={id("device-list")}>
              {DEVICE_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
            {errors.device && (
              <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                <AlertCircle size={13} aria-hidden="true" />
                <span>{errors.device}</span>
              </p>
            )}
          </div>

          {/* 3. Problem */}
          <div>
            <label
              htmlFor={id("problem")}
              className="block text-xs sm:text-sm font-semibold text-primary dark:text-slate-100 mb-1.5"
            >
              Problem <span className="text-accent">*</span>
            </label>
            <textarea
              id={id("problem")}
              data-field="problem"
              rows={3}
              aria-invalid={Boolean(errors.problem)}
              value={problem}
              onChange={(e) => {
                setProblem(e.target.value);
                clearFieldError("problem");
              }}
              placeholder="Schreiben Sie kurz, worum es geht, z. B. welches Ersatzteil Sie suchen (gerne mit E-Nr.) oder welches Gerät Sie interessiert…"
              className={`w-full min-h-[88px] rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all resize-y ${
                errors.problem
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
                  : "border-slate-200 dark:border-white/12 focus:border-accent focus:ring-accent/15"
              }`}
            />
            {errors.problem && (
              <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                <AlertCircle size={13} aria-hidden="true" />
                <span>{errors.problem}</span>
              </p>
            )}
          </div>

          {/* 4. E-Mail */}
          <div>
            <label
              htmlFor={id("email")}
              className="block text-xs sm:text-sm font-semibold text-primary dark:text-slate-100 mb-1.5"
            >
              E-Mail <span className="ml-1 text-xs font-normal text-ink-faint">(optional)</span>
            </label>
            <input
              id={id("email")}
              data-field="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              enterKeyHint="done"
              aria-invalid={Boolean(errors.email)}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              placeholder="name@beispiel.de"
              className={`w-full min-h-[46px] rounded-xl border bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
                errors.email
                  ? "border-red-500 focus:border-red-500 focus:ring-red-500/15"
                  : "border-slate-200 dark:border-white/12 focus:border-accent focus:ring-accent/15"
              }`}
            />
            {errors.email && (
              <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                <AlertCircle size={13} aria-hidden="true" />
                <span>{errors.email}</span>
              </p>
            )}
          </div>

          {/* 5. Standort / GPS (optional) — appears ONLY when the user presses GPS or Map Pin */}
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-primary dark:text-slate-100">
                <MapPin size={14} className="text-accent shrink-0" aria-hidden="true" />
                <span>Standort / Adresse</span>
                <span className="text-xs font-normal text-ink-faint">(optional)</span>
              </span>

              {isLocationExpanded && (
                <button
                  type="button"
                  onClick={handleRemoveAndCloseLocation}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                >
                  <X size={12} aria-hidden="true" />
                  <span>Ausblenden</span>
                </button>
              )}
            </div>

            {!isLocationExpanded ? (
              /* Collapsed State: Only shown as 2 clean action buttons until the user clicks GPS or Map Pin */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void detectGpsLocation()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-accent/35 bg-accent/[0.07] hover:bg-accent/[0.13] dark:border-sky-400/35 dark:bg-sky-500/12 dark:hover:bg-sky-500/20 px-3.5 py-2.5 text-xs sm:text-[13px] font-semibold text-accent dark:text-sky-200 transition-all cursor-pointer"
                >
                  <LocateFixed size={15} className="shrink-0" aria-hidden="true" />
                  <span>Standort automatisch erkennen</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenPinModal}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50/80 hover:bg-white dark:bg-slate-950/70 dark:hover:bg-slate-800 px-3.5 py-2.5 text-xs sm:text-[13px] font-semibold text-primary dark:text-slate-200 hover:border-accent/45 transition-all cursor-pointer"
                >
                  <MapIcon size={15} className="text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                  <span>Auf der Karte markieren</span>
                </button>
              </div>
            ) : (
              /* Expanded State: Appears after clicking GPS or Map Pin */
              <AnimatePresence initial={false}>
                <motion.div
                  key="location-panel-expanded"
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-xl border border-slate-200/90 dark:border-white/12 bg-slate-50/60 dark:bg-slate-950/50 p-3 space-y-2.5"
                >
                  {/* Single-row horizontal sliding strip: Auto-GPS + Map Pin + Osnabrück & Umgebung presets */}
                  <div
                    ref={locationSliderRef}
                    role="group"
                    aria-label="Standort per GPS, Karten-Pin oder Schnellwahl"
                    onMouseDown={(e) => handleSliderMouseDown(e, locationSliderRef.current)}
                    onMouseMove={(e) => handleSliderMouseMove(e, locationSliderRef.current)}
                    onMouseUp={handleSliderMouseUp}
                    onMouseLeave={handleSliderMouseUp}
                    onWheel={(e) => handleSliderWheel(e, locationSliderRef.current)}
                    className="flex flex-nowrap items-center gap-1.5 overflow-x-auto edge-fade-x pr-6 no-scrollbar snap-x snap-mandatory py-0.5 touch-pan-x select-none cursor-grab active:cursor-grabbing"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (dragStateRef.current.moved) {
                          dragStateRef.current.moved = false;
                          return;
                        }
                        void detectGpsLocation();
                      }}
                      disabled={gpsStatus === "locating"}
                      className={`inline-flex min-h-[34px] shrink-0 whitespace-nowrap snap-start items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                        gpsStatus === "shared"
                          ? "border-emerald-500/50 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/50 dark:bg-emerald-500/18 dark:text-emerald-300"
                          : "border-accent/45 bg-accent/10 text-accent hover:bg-accent/15 dark:border-sky-400/45 dark:bg-sky-500/15 dark:text-sky-200"
                      }`}
                    >
                      {gpsStatus === "locating" ? (
                        <Loader2 size={12} className="animate-spin shrink-0" aria-hidden="true" />
                      ) : (
                        <LocateFixed size={12} className="shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {gpsStatus === "locating"
                          ? "GPS erkennt…"
                          : gpsStatus === "shared"
                            ? "GPS erkannt"
                            : "GPS automatisch"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (dragStateRef.current.moved) {
                          dragStateRef.current.moved = false;
                          return;
                        }
                        handleOpenPinModal();
                      }}
                      className={`inline-flex min-h-[34px] shrink-0 whitespace-nowrap snap-start items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                        gpsStatus === "map-pin"
                          ? "border-red-500/50 bg-red-500/12 text-red-700 dark:border-red-400/50 dark:bg-red-500/18 dark:text-red-300"
                          : "border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-primary dark:text-slate-200 hover:border-red-500/50"
                      }`}
                    >
                      <MapPin size={12} className="text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                      <span>Pin auf Karte setzen</span>
                    </button>

                    {osnabrueckServiceAreas.map((area) => {
                      const isAreaSelected =
                        locationText.trim().toLowerCase() === area.value.toLowerCase() ||
                        (verifiedLocation?.zipAndCity.toLowerCase() === area.value.toLowerCase() &&
                          gpsStatus === "region");
                      return (
                        <button
                          key={area.value}
                          type="button"
                          onClick={() => handleSelectAreaChip(area.value)}
                          aria-pressed={isAreaSelected}
                          className={`inline-flex min-h-[34px] shrink-0 whitespace-nowrap snap-start items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                            isAreaSelected
                              ? "border-accent bg-accent/10 text-accent dark:border-sky-400/60 dark:bg-sky-500/15 dark:text-sky-200"
                              : "border-slate-200 dark:border-white/12 bg-white/80 dark:bg-slate-900/70 text-ink-muted hover:border-accent/40 hover:text-primary dark:hover:text-white"
                          }`}
                        >
                          {isAreaSelected && <Check size={12} className="shrink-0" aria-hidden="true" />}
                          <span>{area.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Address Text Input */}
                  <div className="relative">
                    <input
                      ref={locationInputRef}
                      id={id("location")}
                      data-field="location"
                      type="text"
                      autoComplete="street-address"
                      enterKeyHint="done"
                      value={locationText}
                      onChange={(e) => {
                        setLocationText(e.target.value);
                        if (!e.target.value.trim()) {
                          setVerifiedLocation(null);
                          setGpsStatus("idle");
                        }
                      }}
                      placeholder={
                        gpsStatus === "locating"
                          ? "GPS-Standort wird automatisch ermittelt…"
                          : "Straße, Hausnr., PLZ oder Ort (optional)"
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-slate-900 pl-3.5 pr-24 py-2 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 transition-all"
                    />

                    <div className="absolute inset-y-0 right-1.5 flex items-center gap-1">
                      {locationText.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setLocationText("");
                            setVerifiedLocation(null);
                            setGpsStatus("idle");
                          }}
                          title="Eingabe leeren"
                          aria-label="Eingabe leeren"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-faint hover:bg-slate-200/70 dark:hover:bg-white/10 hover:text-primary dark:hover:text-white transition-colors cursor-pointer"
                        >
                          <X size={13} aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleOpenPinModal}
                        title="Standort auf Karte wählen"
                        aria-label="Standort auf Karte wählen"
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-red-600/12 hover:bg-red-600/20 text-red-700 dark:bg-red-500/20 dark:text-red-300 px-2 text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        <MapPin size={11} className="shrink-0" aria-hidden="true" />
                        <span>Karte</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Germany / Google Maps Visual Map Preview Card */}
                  <div className="relative overflow-hidden rounded-xl border border-slate-200/90 dark:border-white/12 bg-slate-100 dark:bg-slate-900">
                    <div className="relative h-[136px] sm:h-[154px] w-full">
                      {/* Preview from our own tile proxy: no request to Google/OSM from the browser */}
                      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                        <OsmTileMap
                          interactive={false}
                          command={mapPreviewCommand}
                          onMoveStart={() => {}}
                          onMoveEnd={() => {}}
                        />
                      </div>

                      {/* Center Pin Overlay */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full"
                      >
                        <div className="flex flex-col items-center">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white shadow-md ring-2 ring-white dark:ring-slate-900">
                            <MapPin size={17} className="fill-red-600 text-white" />
                          </div>
                          <div className="h-2 w-2 -mt-1 rotate-45 bg-red-600" />
                        </div>
                      </div>

                      {/* Full-card click target to open interactive Pin Picker Modal */}
                      <button
                        type="button"
                        onClick={handleOpenPinModal}
                        className="absolute inset-0 flex items-end justify-between gap-2 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent p-2.5 text-left transition-opacity hover:opacity-95 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-white truncate">
                            {verifiedLocation
                              ? locationText || verifiedLocation.zipAndCity
                              : "Deutschland / Osnabrück: Karte antippen für genauen Pin"}
                          </p>
                          <p className="text-[10px] text-white/80 truncate">
                            {verifiedLocation
                              ? `Pin: ${verifiedLocation.formattedCoords}`
                              : "Roten Pin auf Google Maps frei platzieren"}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1.5 text-[11px] font-semibold text-white shadow-sm">
                          <MapPin size={12} aria-hidden="true" />
                          <span>{verifiedLocation ? "Pin ändern" : "Pin setzen"}</span>
                        </span>
                      </button>
                    </div>

                    {verifiedLocation?.mapsUrl && (
                      <div className="flex items-center justify-between gap-2 border-t border-black/[0.06] dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-1.5 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300 truncate">
                          <CheckCircle2 size={12} className="shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          <span className="truncate">
                            {gpsStatus === "shared"
                              ? "GPS automatisch erkannt"
                              : gpsStatus === "map-pin"
                                ? "Karten-Pin übernommen"
                                : "Ort übernommen"}
                          </span>
                        </span>
                        <a
                          href={verifiedLocation.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-accent dark:text-sky-300 hover:underline shrink-0"
                        >
                          <span>In Google Maps öffnen</span>
                          <ExternalLink size={11} aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>

                  {gpsNotice && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                      {gpsNotice}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          {/* Minimal Datenschutz Checkbox */}
          <div>
            <label
              htmlFor={id("privacy")}
              className={`flex min-h-[46px] items-start gap-3 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed cursor-pointer transition-colors ${
                errors.privacy
                  ? "border-red-500/60 bg-red-500/[0.05] text-primary dark:text-slate-200"
                  : "border-black/[0.06] dark:border-white/10 bg-slate-50/60 dark:bg-slate-950/60 text-ink-muted"
              }`}
            >
              <input
                id={id("privacy")}
                data-field="privacy"
                type="checkbox"
                checked={privacyAccepted}
                onChange={(e) => {
                  setPrivacyAccepted(e.target.checked);
                  if (e.target.checked) clearFieldError("privacy");
                }}
                aria-invalid={Boolean(errors.privacy)}
                className="mt-0.5 h-5 w-5 sm:h-4 sm:w-4 shrink-0 rounded accent-accent cursor-pointer"
              />
              <span>
                Ich stimme der Verarbeitung meiner Angaben gemäß der{" "}
                <Link
                  href="/datenschutz"
                  className="font-semibold text-accent underline underline-offset-2"
                >
                  Datenschutzerklärung
                </Link>{" "}
                und der freiwilligen Weiterleitung zu{" "}
                <Link
                  href="/datenschutz#whatsapp"
                  className="font-semibold text-accent underline underline-offset-2"
                >
                  <span translate="no" className="notranslate">WhatsApp</span>
                </Link>{" "}
                zu.
              </span>
            </label>
            {errors.privacy && (
              <p role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
                <AlertCircle size={13} aria-hidden="true" />
                <span>{errors.privacy}</span>
              </p>
            )}
          </div>

          {submitErrorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-400"
            >
              <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>{submitErrorMsg}</span>
            </div>
          )}

          {/* Primary Direct WhatsApp Submit CTA */}
          <div className="space-y-2">
            <motion.button
              whileTap={prefersReducedMotion || isSubmitting ? undefined : { scale: 0.98 }}
              transition={{ type: "spring", stiffness: 520, damping: 26 }}
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-5 py-3 text-[17px] text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <span key="rf-submitting" className="inline-flex items-center gap-2">
                  <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                  <span>Wird geöffnet…</span>
                </span>
              ) : (
                <span key="rf-idle" className="inline-flex items-center gap-2">
                  <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
                  <span>
                    Per <span translate="no" className="notranslate">WhatsApp</span> senden
                  </span>
                  <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
                </span>
              )}
            </motion.button>
            <p className="text-center text-[11px] text-ink-faint">
              Anschließend öffnet sich{" "}
              <span translate="no" className="notranslate font-semibold">
                WhatsApp
              </span>{" "}
              mit Ihrer fertigen Nachricht direkt an{" "}
              <span translate="no" className="notranslate">
                {business.owner}
              </span>
              .
            </p>
          </div>
        </fieldset>
      </form>

      {/* Interactive Germany & Google Maps Pin Picker Modal */}
      <GoogleMapsPinModal
        isOpen={isPinModalOpen}
        initialLat={verifiedLocation?.lat}
        initialLng={verifiedLocation?.lng}
        initialZip={verifiedLocation?.zipAndCity || locationText}
        initialStreet={verifiedLocation?.streetAddress}
        onClose={() => setIsPinModalOpen(false)}
        onConfirm={handleConfirmMapPin}
      />
    </>
  );
}