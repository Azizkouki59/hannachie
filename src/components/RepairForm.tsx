"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  Phone,
} from "lucide-react";
import { business } from "@/data/site";
import {
  clearRepairDraft,
  emptyValues,
  prepareImmediateWhatsAppHandoff,
  submitRepairRequest,
  type InquiryMode,
  type RepairValues,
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
];

const QUICK_DEVICE_CHIPS = [
  { label: "Waschmaschine", value: "Waschmaschine" },
  { label: "Geschirrspüler", value: "Geschirrspüler" },
  { label: "Kühlschrank", value: "Kühlschrank / Gefriergerät" },
  { label: "Backofen / Herd", value: "Backofen / Herd" },
  { label: "Trockner", value: "Wäschetrockner" },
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

  function validateForm(): SimpleFormErrors {
    const next: SimpleFormErrors = {};
    if (firstName.trim().length < 2) {
      next.firstName = "Bitte Vorname eingeben.";
    }
    if (lastName.trim().length < 2) {
      next.lastName = "Bitte Nachname eingeben.";
    }
    if (device.trim().length < 2) {
      next.device = "Bitte Gerät angeben (z. B. Waschmaschine).";
    }
    if (problem.trim().length < 3) {
      next.problem = "Bitte das Problem kurz beschreiben.";
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      next.email = "Bitte eine gültige E-Mail-Adresse eingeben.";
    }
    if (!privacyAccepted) {
      next.privacy = "Bitte kurz den Datenschutz bestätigen.";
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
    const submissionPayload: RepairValues = {
      ...emptyValues,
      inquiryMode: defaultMode,
      visitType: "workshop",
      device: device.trim(),
      customDevice: "",
      brand: "",
      model: "",
      problem: problem.trim(),
      urgency: "normal",
      callbackTime: "Jederzeit erreichbar",
      zip: "",
      streetAddress: "",
      mapsLocationUrl: "",
      name: fullName,
      phone: "",
      email: email.trim(),
      preferredChannel: "whatsapp",
    };

    const immediateHandoff = prepareImmediateWhatsAppHandoff(submissionPayload);
    if (!immediateHandoff.whatsappUrl) {
      setSubmitErrorMsg("Bitte prüfen Sie Ihre Angaben kurz und versuchen Sie es erneut.");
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
        className="w-full max-w-full rounded-2xl border border-emerald-500/30 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-5"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-lg sm:text-xl font-bold text-primary dark:text-white">
              <span translate="no" className="notranslate">WhatsApp</span> wird geöffnet
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed">
              Vielen Dank, {firstName.trim()}! Falls sich{" "}
              <span translate="no" className="notranslate">WhatsApp</span> nicht automatisch
              geöffnet hat, tippen Sie einfach auf den Button unten.
            </p>
          </div>
        </div>

        {messageText && (
          <pre className="whitespace-pre-wrap break-words rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-slate-950 p-3.5 font-sans text-xs sm:text-sm leading-relaxed text-primary dark:text-slate-200">
            {messageText}
          </pre>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={whatsappUrl || business.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHapticFeedback(40)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors"
          >
            <MessageCircle size={17} className="shrink-0" aria-hidden="true" />
            <span>
              <span translate="no" className="notranslate">WhatsApp</span> öffnen
            </span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopyMessage()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-primary/15 dark:border-white/15 bg-surface dark:bg-slate-800 px-4 py-3 text-sm font-bold text-primary dark:text-slate-100 hover:border-accent transition-colors cursor-pointer"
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

        <div className="pt-2 border-t border-primary/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <a
            href={business.phoneHref}
            onClick={() => triggerHapticFeedback(35)}
            className="inline-flex min-h-[44px] items-center gap-1.5 font-bold text-primary dark:text-slate-200 hover:text-accent transition-colors"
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
            className="inline-flex min-h-[44px] items-center gap-1.5 font-bold text-accent hover:underline cursor-pointer"
          >
            <span>Neue Anfrage schreiben</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  const isSubmitting = status === "submitting";

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className={`relative overflow-hidden w-full max-w-full rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 text-primary dark:text-slate-100 shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${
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
              className={`w-full min-h-[46px] rounded-xl border bg-slate-50/75 dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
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
              Nachname <span className="text-accent">*</span>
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
              className={`w-full min-h-[46px] rounded-xl border bg-slate-50/75 dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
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

        {/* 2. Gerät */}
        <div>
          <label
            htmlFor={id("device")}
            className="block text-xs sm:text-sm font-semibold text-primary dark:text-slate-100 mb-1.5"
          >
            Gerät <span className="text-accent">*</span>
          </label>
          <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Gerät schnell wählen">
            {QUICK_DEVICE_CHIPS.map((chip) => {
              const isSelected = device.trim().toLowerCase() === chip.value.toLowerCase();
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    triggerHapticFeedback(20);
                    setDevice(chip.value);
                    clearFieldError("device");
                  }}
                  aria-pressed={isSelected}
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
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
            placeholder="z. B. Bosch Waschmaschine, Miele Geschirrspüler, Kühlschrank"
            className={`w-full min-h-[46px] rounded-xl border bg-slate-50/75 dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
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
            placeholder="Kurz beschreiben: Problem, gesuchtes Ersatzteil (gerne mit E-Nr.) oder Gerätewunsch…"
            className={`w-full min-h-[88px] rounded-xl border bg-slate-50/75 dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all resize-y ${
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
            E-Mail <span className="text-accent">*</span>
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
            className={`w-full min-h-[46px] rounded-xl border bg-slate-50/75 dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-primary dark:text-slate-100 placeholder:text-ink-faint focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 transition-all ${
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

        {/* Minimal Datenschutz Checkbox */}
        <div>
          <label
            htmlFor={id("privacy")}
            className={`flex min-h-[46px] items-start gap-3 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed cursor-pointer transition-colors ${
              errors.privacy
                ? "border-red-500/60 bg-red-500/[0.05] text-primary dark:text-slate-200"
                : "border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-950/60 text-ink-muted"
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
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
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
            Öffnet{" "}
            <span translate="no" className="notranslate font-semibold">
              WhatsApp
            </span>{" "}
            direkt mit Ihrer fertigen Nachricht an{" "}
            <span translate="no" className="notranslate">
              {business.owner}
            </span>
            .
          </p>
        </div>
      </fieldset>
    </form>
  );
}