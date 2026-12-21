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
  Mail,
  MessageCircle,
  Phone,
  X,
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

function resolveTopic(defaultDevice: string, defaultBrand: string): string {
  const resolved = resolveInitialDevice(defaultDevice).device;
  if (defaultBrand && resolved) return `${defaultBrand} ${resolved}`;
  return resolved || defaultBrand || "";
}

type FormErrors = {
  name?: string;
  phone?: string;
  email?: string;
  problem?: string;
  privacy?: string;
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[+()\d\s/-]{6,30}$/;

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
    // The fallback button on the confirmation card handles manual opening
  }
}

function buildMailtoUrl(subject: string, body: string): string {
  return `mailto:${business.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function launchMailDirectly(url: string) {
  if (typeof window === "undefined" || !url) return;
  try {
    window.location.href = url;
  } catch {
    // The fallback button on the confirmation card handles manual opening
  }
}

const inputBase =
  "w-full min-h-[48px] rounded-[8px] border bg-white dark:bg-slate-950/90 px-4 py-3 text-base sm:text-[15px] text-ink dark:text-slate-100 placeholder:text-ink-faint outline-none transition-colors focus:ring-4";
const inputOk =
  "border-black/[0.12] dark:border-white/15 focus:border-accent focus:ring-accent/15";
const inputErr = "border-red-500 focus:border-red-500 focus:ring-red-500/15";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-center gap-1 text-[13px] text-red-600 dark:text-red-400">
      <AlertCircle size={13} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}

/**
 * Short request form: Name, Telefon, E-Mail (optional), Beschreibung Ihres Anliegens / Fehlerbeschreibung.
 * Sends a ready-made message to WhatsApp — no address, no map pin.
 */
export default function RepairForm({
  defaultDevice = "",
  defaultSymptom = "",
  defaultBrand = "",
  defaultMode = "repair",
  defaultMarketplaceItemId = "",
  defaultMarketplaceItemTitle = "",
  selectionSeq = 0,
  compact = false,
}: {
  defaultDevice?: string;
  defaultSymptom?: string;
  defaultBrand?: string;
  defaultMode?: InquiryMode;
  defaultRequestType?: RequestTypeId;
  defaultMarketplaceItemId?: string;
  defaultMarketplaceItemTitle?: string;
  selectionSeq?: number;
  compact?: boolean;
}) {
  const uid = useId();
  const prefersReducedMotion = useReducedMotion();
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [problem, setProblem] = useState(defaultSymptom || "");
  // Appliance chosen elsewhere on the site (e.g. a service tile) — shown as a removable tag
  const [topic, setTopic] = useState(() => resolveTopic(defaultDevice, defaultBrand));
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [submitErrorMsg, setSubmitErrorMsg] = useState<string | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [mailtoUrl, setMailtoUrl] = useState("");
  const [sentVia, setSentVia] = useState<"whatsapp" | "email">("whatsapp");
  const [messageText, setMessageText] = useState("");
  const [copied, setCopied] = useState(false);

  const id = (field: string) => `${uid}-${field}`;

  // Apply new pre-selections whenever another part of the page opens the form
  useEffect(() => {
    if (selectionSeq === 0) return;
    setTopic(resolveTopic(defaultDevice, defaultBrand));
    setProblem(defaultSymptom || "");
    setErrors({});
  }, [defaultDevice, defaultSymptom, defaultBrand, selectionSeq]);

  useEffect(() => {
    if (status === "success" && successRef.current) {
      successRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [status]);

  function clearFieldError(field: keyof FormErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function validateForm(): FormErrors {
    const next: FormErrors = {};
    if (name.trim().length < 2) {
      next.name = "Bitte Ihren Namen eingeben.";
    }
    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      next.phone = "Bitte Ihre Telefonnummer eingeben.";
    } else if (!PHONE_REGEX.test(cleanPhone) || cleanPhone.replace(/\D/g, "").length < 6) {
      next.phone = "Bitte eine gültige Telefonnummer eingeben.";
    }
    if (email.trim() && !EMAIL_REGEX.test(email.trim())) {
      next.email = "Bitte eine gültige E-Mail-Adresse eingeben.";
    }
    if (problem.trim().length < 3) {
      next.problem = "Bitte Ihr Anliegen bzw. den Fehler kurz beschreiben.";
    }
    if (!privacyAccepted) {
      next.privacy = "Bitte bestätigen Sie kurz die Datenschutzhinweise.";
    }
    return next;
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    sendRequest("whatsapp");
  }

  function sendRequest(channel: "whatsapp" | "email") {
    if (status === "submitting") return;

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstKey = Object.keys(validationErrors)[0];
      if (firstKey) {
        const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${firstKey}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      }
      return;
    }

    setErrors({});
    setSubmitErrorMsg(null);

    const submissionPayload: RepairValues = {
      ...emptyValues,
      inquiryMode: defaultMode,
      visitType: "workshop",
      device: topic.trim(),
      customDevice: "",
      brand: defaultBrand.trim(),
      model: "",
      problem: problem.trim(),
      urgency: "normal",
      callbackTime: "Jederzeit erreichbar",
      zip: "",
      streetAddress: "",
      mapsLocationUrl: "",
      locationVerified: false,
      coordinates: null,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      preferredChannel: "whatsapp",
      ...(defaultMarketplaceItemId ? { marketplaceItemId: defaultMarketplaceItemId } : {}),
      ...(defaultMarketplaceItemTitle ? { marketplaceItemTitle: defaultMarketplaceItemTitle } : {}),
    };

    const immediateHandoff = prepareImmediateWhatsAppHandoff(submissionPayload);
    if (!immediateHandoff.whatsappUrl) {
      setSubmitErrorMsg("Bitte prüfen Sie Ihre Angaben kurz und versuchen Sie es erneut.");
      setStatus("error");
      return;
    }

    const mailto = buildMailtoUrl(
      `Anfrage ${immediateHandoff.referenceId}: ${name.trim()}`,
      immediateHandoff.messageText
    );

    // Open WhatsApp or the mail app inside the click so browsers allow it
    hapticSuccess();
    if (channel === "email") {
      launchMailDirectly(mailto);
    } else {
      launchWhatsAppDirectly(immediateHandoff.whatsappUrl);
    }

    setSentVia(channel);
    setMailtoUrl(mailto);
    setWhatsappUrl(immediateHandoff.whatsappUrl);
    setMessageText(immediateHandoff.messageText);
    clearRepairDraft();
    setStatus("success");

    // Store the inquiry in the background without blocking WhatsApp or e-mail
    void submitRepairRequest(submissionPayload, honeypot, immediateHandoff.referenceId).catch(() => {
      // WhatsApp was already opened with the full message
    });
  }

  async function handleCopyMessage() {
    if (!messageText) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(messageText);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      // Clipboard not available — the message stays visible to copy by hand
    }
  }

  function handleReset() {
    setName("");
    setPhone("");
    setEmail("");
    setProblem("");
    setTopic("");
    setPrivacyAccepted(false);
    setErrors({});
    setSubmitErrorMsg(null);
    setWhatsappUrl("");
    setMailtoUrl("");
    setSentVia("whatsapp");
    setMessageText("");
    setCopied(false);
    setStatus("idle");
  }

  if (status === "success") {
    return (
      <div
        ref={successRef}
        className="w-full max-w-full rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-card space-y-5"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#30d158]/15 text-[#248a3d] dark:text-[#30d158]">
            <CheckCircle2 size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            {sentVia === "email" ? (
              <>
                <h3 className="text-lg sm:text-xl font-semibold text-ink dark:text-white">
                  Ihre E-Mail ist vorbereitet
                </h3>
                <p className="mt-1 text-[14px] text-ink-muted dark:text-slate-400 leading-relaxed">
                  Vielen Dank, {name.trim().split(" ")[0]}! Bitte senden Sie die E-Mail in Ihrem
                  E-Mail-Programm ab. Falls es sich nicht geöffnet hat, tippen Sie auf den Button
                  unten oder schreiben Sie an{" "}
                  <a
                    href={`mailto:${business.email}`}
                    translate="no"
                    className="notranslate font-medium text-accent dark:text-accent-light underline underline-offset-2"
                  >
                    {business.email}
                  </a>
                  .
                </p>
              </>
            ) : (
              <>
                <h3 className="text-lg sm:text-xl font-semibold text-ink dark:text-white">
                  <span translate="no" className="notranslate">WhatsApp</span> wird geöffnet
                </h3>
                <p className="mt-1 text-[14px] text-ink-muted dark:text-slate-400 leading-relaxed">
                  Vielen Dank, {name.trim().split(" ")[0]}! Falls sich{" "}
                  <span translate="no" className="notranslate">WhatsApp</span> nicht automatisch
                  geöffnet hat, tippen Sie auf den Button unten.
                </p>
              </>
            )}
          </div>
        </div>

        {messageText && (
          <pre className="whitespace-pre-wrap break-words rounded-[10px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-950/90 p-4 font-sans text-[14px] leading-relaxed text-ink dark:text-slate-100">
            {messageText}
          </pre>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {sentVia === "email" ? (
            <a
              href={mailtoUrl || `mailto:${business.email}`}
              onClick={() => triggerHapticFeedback(40)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[8px] bg-accent hover:bg-accent-hover px-4 py-3 text-[17px] text-white transition-colors"
            >
              <Mail size={17} className="shrink-0" aria-hidden="true" />
              <span>E-Mail öffnen</span>
            </a>
          ) : (
            <a
              href={whatsappUrl || business.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(40)}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[8px] bg-[#187a41] hover:bg-[#13663a] px-4 py-3 text-[17px] text-white transition-colors"
            >
              <MessageCircle size={17} className="shrink-0" aria-hidden="true" />
              <span>
                <span translate="no" className="notranslate">WhatsApp</span> öffnen
              </span>
            </a>
          )}

          <button
            type="button"
            onClick={() => void handleCopyMessage()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[8px] border border-accent px-4 py-3 text-[17px] text-accent dark:text-accent-light hover:bg-accent hover:text-white transition-colors cursor-pointer"
          >
            {copied ? (
              <span key="rf-copied" className="inline-flex items-center gap-1.5">
                <Check size={16} className="shrink-0" aria-hidden="true" />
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

        <div className="pt-3 border-t border-rule dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-[14px]">
          <a
            href={business.phoneHref}
            onClick={() => triggerHapticFeedback(35)}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-ink dark:text-white hover:text-accent transition-colors"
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
            className="inline-flex min-h-[44px] items-center gap-1 text-accent dark:text-accent-light hover:underline cursor-pointer"
          >
            <span>Neue Anfrage</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  const isSubmitting = status === "submitting";
  const labelClass = "block text-[14px] font-medium text-ink dark:text-white mb-1.5";

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className={`relative w-full max-w-full rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 shadow-card text-ink dark:text-slate-100 ${
        compact ? "p-5 sm:p-6" : "p-5 sm:p-7"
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
        {/* Name */}
        <div>
          <label htmlFor={id("name")} className={labelClass}>
            Name
          </label>
          <input
            id={id("name")}
            data-field="name"
            type="text"
            autoComplete="name"
            placeholder="Vor- und Nachname"
            aria-invalid={Boolean(errors.name)}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError("name");
            }}
            className={`${inputBase} ${errors.name ? inputErr : inputOk}`}
          />
          <FieldError message={errors.name} />
        </div>

        {/* Telefon & E-Mail */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor={id("phone")} className={labelClass}>
              Telefon
            </label>
            <input
              id={id("phone")}
              data-field="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="z. B. 0170 1234567"
              aria-invalid={Boolean(errors.phone)}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                clearFieldError("phone");
              }}
              className={`${inputBase} ${errors.phone ? inputErr : inputOk}`}
            />
            <FieldError message={errors.phone} />
          </div>

          <div>
            <label htmlFor={id("email")} className={labelClass}>
              E-Mail <span className="font-normal text-ink-faint">(optional)</span>
            </label>
            <input
              id={id("email")}
              data-field="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="name@beispiel.de"
              aria-invalid={Boolean(errors.email)}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearFieldError("email");
              }}
              className={`${inputBase} ${errors.email ? inputErr : inputOk}`}
            />
            <FieldError message={errors.email} />
          </div>
        </div>

        {/* Beschreibung Ihres Anliegens / Fehlerbeschreibung */}
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={id("problem")} className="text-[14px] font-medium text-ink dark:text-white">
              Beschreibung Ihres Anliegens / Fehlerbeschreibung
            </label>
            {topic && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface dark:bg-white/10 pl-3 pr-1 py-0.5 text-[13px] text-ink dark:text-white">
                {topic}
                <button
                  type="button"
                  onClick={() => setTopic("")}
                  aria-label={`${topic} entfernen`}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-ink-faint hover:text-ink dark:hover:text-white cursor-pointer"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </span>
            )}
          </div>
          <textarea
            id={id("problem")}
            data-field="problem"
            rows={compact ? 3 : 4}
            placeholder="Was ist passiert? z. B. Waschmaschine pumpt nicht ab."
            aria-invalid={Boolean(errors.problem)}
            value={problem}
            onChange={(e) => {
              setProblem(e.target.value);
              clearFieldError("problem");
            }}
            className={`${inputBase} resize-y min-h-[110px] ${errors.problem ? inputErr : inputOk}`}
          />
          <FieldError message={errors.problem} />
        </div>

        {/* Datenschutz */}
        <div>
          <label
            htmlFor={id("privacy")}
            className="flex items-start gap-3 py-1 text-[13px] leading-relaxed text-ink-muted dark:text-slate-400 cursor-pointer"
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
              Ich habe die{" "}
              <Link href="/datenschutz#anfrage" className="text-accent dark:text-accent-light underline underline-offset-2">
                Datenschutzerklärung
              </Link>{" "}
              gelesen. Meine Angaben werden nur zur Bearbeitung meiner Anfrage verwendet und – je
              nach meiner Wahl – über <span translate="no" className="notranslate">WhatsApp</span>{" "}
              oder mein E-Mail-Programm gesendet.
            </span>
          </label>
          <FieldError message={errors.privacy} />
        </div>

        {submitErrorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-red-500/10 px-4 py-3 text-[13px] text-red-600 dark:text-red-400"
          >
            <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>{submitErrorMsg}</span>
          </div>
        )}

        <div className="pt-1 space-y-2.5">
          <motion.button
            whileTap={prefersReducedMotion || isSubmitting ? undefined : { scale: 0.98 }}
            transition={{ type: "spring", stiffness: 520, damping: 26 }}
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#187a41] hover:bg-[#13663a] px-5 py-3 text-[17px] text-white transition-colors disabled:opacity-60 cursor-pointer"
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
              </span>
            )}
          </motion.button>
          <button
            type="button"
            onClick={() => sendRequest("email")}
            disabled={isSubmitting}
            data-testid="request-email-btn"
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[8px] border border-accent/40 bg-white dark:bg-transparent px-5 py-3 text-[17px] text-accent dark:text-accent-light dark:border-white/25 hover:border-accent hover:bg-accent/[0.04] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Mail size={18} className="shrink-0" aria-hidden="true" />
            <span>Per E-Mail senden</span>
          </button>
          <p className="text-center text-[12px] text-ink-faint">
            Öffnet <span translate="no" className="notranslate">WhatsApp</span> oder Ihr
            E-Mail-Programm mit der fertigen Nachricht an{" "}
            <span translate="no" className="notranslate">{business.owner}</span>.
          </p>
        </div>
      </fieldset>
    </form>
  );
}
