import { Clock, Plane, Car } from "lucide-react";
import { useLiveStatus } from "@/lib/useSiteStatus";

// Phone/WhatsApp availability: opening hours Mon–Sat 08:00–18:00 (Europe/Berlin),
// overridden live from the admin "Website" tab (unterwegs, geschlossen, Urlaub).
export default function AvailabilityBadge({
  className = "",
  tone = "dark",
}: {
  className?: string;
  tone?: "dark" | "light";
}) {
  const status = useLiveStatus();
  if (!status) return null;

  const isOpen = status.tone === "open";
  const text =
    tone === "dark"
      ? isOpen
        ? "text-emerald-300"
        : status.tone === "away" || status.tone === "vacation"
          ? "text-amber-300"
          : "text-white/75"
      : isOpen
        ? "text-emerald-700 dark:text-emerald-400"
        : status.tone === "away" || status.tone === "vacation"
          ? "text-amber-700 dark:text-amber-400"
          : "text-ink-muted";
  const Icon = status.tone === "vacation" ? Plane : status.tone === "away" ? Car : Clock;

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold ${text} ${className}`} role="status">
      <Icon size={12} aria-hidden="true" className="shrink-0 opacity-85" />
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
