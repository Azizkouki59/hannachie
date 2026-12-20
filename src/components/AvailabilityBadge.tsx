import { Clock, Plane, Car } from "lucide-react";
import { useLiveStatus } from "@/lib/useSiteStatus";

// Phone/WhatsApp availability: opening hours Mon–Sat 08:00–18:00 (Europe/Berlin),
// overridden live from the admin "Website" tab (unterwegs, geschlossen, Urlaub).
export default function AvailabilityBadge({
  className = "",
  tone = "dark",
  variant = "inline",
}: {
  className?: string;
  tone?: "dark" | "light";
  variant?: "inline" | "pill";
}) {
  const status = useLiveStatus();
  if (!status) {
    // Der Status hängt von der Uhrzeit ab und steht erst im Browser fest.
    // Im Hero (pill) den Platz unsichtbar freihalten, damit der Inhalt
    // darunter nicht verrutscht, wenn das Badge erscheint.
    if (variant !== "pill") return null;
    const surface =
      tone === "dark"
        ? "min-h-[40px] rounded-[8px] border border-white/15 bg-white/[0.06] px-3.5 py-1.5"
        : "min-h-[40px] rounded-[8px] border border-rule px-3.5 py-1.5";
    return (
      <span aria-hidden="true" className={`invisible inline-flex items-center gap-2 font-semibold ${surface} ${className}`}>
        <span className="h-2 w-2 shrink-0" />
        <span className="h-[14px] w-[14px] shrink-0" />
        <span>Morgen ab 08:00 Uhr erreichbar · WhatsApp jederzeit</span>
      </span>
    );
  }

  const isOpen = status.tone === "open";
  const text =
    tone === "dark"
      ? isOpen
        ? "text-emerald-300"
        : status.tone === "away" || status.tone === "vacation"
          ? "text-amber-300"
          : "text-white/75"
      : isOpen
        ? "text-emerald-800 dark:text-emerald-300"
        : status.tone === "away" || status.tone === "vacation"
          ? "text-amber-800 dark:text-amber-300"
          : "text-ink-muted dark:text-slate-300";

  const pillSurface =
    variant === "pill"
      ? tone === "dark"
        ? "min-h-[40px] rounded-[8px] border border-white/15 bg-white/[0.06] px-3.5 py-1.5"
        : isOpen
          ? "min-h-[40px] rounded-[8px] border border-emerald-600/25 bg-emerald-50/80 dark:border-emerald-400/25 dark:bg-emerald-950/40 px-3.5 py-1.5"
          : status.tone === "away" || status.tone === "vacation"
            ? "min-h-[40px] rounded-[8px] border border-amber-600/25 bg-amber-50/80 dark:border-amber-400/25 dark:bg-amber-950/40 px-3.5 py-1.5"
            : "min-h-[40px] rounded-[8px] border border-rule bg-surface dark:border-white/15 dark:bg-slate-900 px-3.5 py-1.5"
      : "";

  const dotColor = isOpen
    ? "bg-emerald-600 dark:bg-emerald-400"
    : status.tone === "away" || status.tone === "vacation"
      ? "bg-amber-600 dark:bg-amber-400"
      : "bg-ink-faint";

  const Icon = status.tone === "vacation" ? Plane : status.tone === "away" ? Car : Clock;

  return (
    <span className={`inline-flex items-center gap-2 font-semibold ${text} ${pillSurface} ${className}`} role="status">
      {variant === "pill" && (
        <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
      )}
      <Icon size={variant === "pill" ? 14 : 12} aria-hidden="true" className="shrink-0 opacity-85" />
      <span key={status.label}>
        {status.label}
        {status.note && <> · {status.note}</>}
        {status.whatsAppHint && (
          <>
            {" · "}
            <span translate="no" className="notranslate">
              WhatsApp
            </span>{" "}
            jederzeit
          </>
        )}
      </span>
    </span>
  );
}
