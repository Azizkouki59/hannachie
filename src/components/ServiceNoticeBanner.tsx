"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Car, CalendarClock, Moon, PackageSearch, Plane, X } from "lucide-react";
import { business, type ServiceNotice } from "@/data/site";
import { useLiveStatus, useSiteNotices } from "@/lib/useSiteStatus";

export type ServiceNoticeBannerProps = {
  notice?: ServiceNotice | string | null;
};

const DISMISS_KEY = "hannachi:notice-dismissed";

export default function ServiceNoticeBanner({
  notice = business.serviceNotice,
}: ServiceNoticeBannerProps) {
  // Remember which message was closed, so a new one from the admin shows again.
  // Persisted per tab session, so the bar stays closed while browsing between pages.
  const [dismissed, setDismissed] = useState<string | null>(null);
  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY));
    } catch {
      /* storage blocked: keep in-memory only */
    }
  }, []);
  const dismiss = (key: string) => {
    setDismissed(key);
    try {
      sessionStorage.setItem(DISMISS_KEY, key);
    } catch {
      /* ignore */
    }
  };
  const notices = useSiteNotices();
  const live = useLiveStatus();

  const normalized = (() => {
    // 1. Live status set in the admin (vacation, unterwegs, heute geschlossen).
    //    If a Hinweis is active too, it is shown right next to it.
    if (live?.manual && live.tone !== "open") {
      const label = live.tone === "vacation" ? "Urlaub" : live.tone === "away" ? "Unterwegs" : "Heute";
      const tail = live.tone === "vacation" ? " · WhatsApp-Nachrichten sind jederzeit möglich." : live.whatsAppHint ? " · WhatsApp jederzeit möglich." : "";
      return {
        active: true,
        type: "vacation" as const,
        icon: live.tone === "vacation" ? ("plane" as const) : live.tone === "away" ? ("car" as const) : ("moon" as const),
        label,
        message: `${live.label}${live.note ? ` · ${live.note}` : ""}${tail}`,
        extra: notices.announcement,
      };
    }
    // 2. Announcement written in the admin "Website" tab
    if (notices.announcement) {
      return { active: true, type: "vacation" as const, icon: "info" as const, label: "Aktuell", message: notices.announcement, extra: notices.upcomingVacation };
    }
    // 3. Planned vacation that starts soon
    if (notices.upcomingVacation) {
      return { active: true, type: "vacation" as const, icon: "plane" as const, label: "Vorankündigung", message: `${notices.upcomingVacation}. Anfragen gerne vorher per WhatsApp oder Telefon.` };
    }
    // 4. Static notice from site.ts
    if (!notice) return null;
    if (typeof notice === "string") {
      const trimmed = notice.trim();
      if (!trimmed) return null;
      return {
        active: true,
        type: "vacation" as const,
        icon: "info" as const,
        label: "Info",
        message: trimmed,
      };
    }
    const trimmed = notice.message?.trim() ?? "";
    if (!notice.active || !trimmed) return null;
    return {
      ...notice,
      icon: "info" as const,
      label: notice.label?.trim() || (notice.type === "maintenance" ? "Wartung" : "Urlaub / Hinweis"),
      message: trimmed,
    };
  })();

  const isMaintenance = normalized?.type === "maintenance";
  const extra = normalized && "extra" in normalized ? normalized.extra : null;
  const dismissKey = normalized ? `${normalized.message}|${extra ?? ""}` : "";
  const visible = normalized && dismissed !== dismissKey;
  const BadgeIcon = isMaintenance
    ? PackageSearch
    : normalized?.icon === "plane"
      ? Plane
      : normalized?.icon === "car"
        ? Car
        : normalized?.icon === "moon"
          ? Moon
          : CalendarClock;

  return (
    <AnimatePresence initial={false}>
      {visible && normalized && (
        <motion.div
          key="service-notice-banner"
          role="region"
          aria-live="polite"
          aria-label="Service-Hinweis"
          data-testid="service-notice-banner"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden border-b border-amber-500/30 bg-amber-50 dark:bg-amber-950/60 text-primary dark:text-amber-100"
        >
          <div className="container-page flex items-center gap-3 py-1.5">
            <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300">
              <BadgeIcon size={11} aria-hidden="true" />
              <span>{normalized.label}</span>
            </span>
            <p
              dir="auto"
              title={extra ? `${normalized.message} · ${extra}` : normalized.message}
              className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-primary dark:text-amber-50 line-clamp-2 sm:line-clamp-1"
            >
              {normalized.message}
              {extra && (
                <span className="hidden sm:inline text-primary/70 dark:text-amber-100/75"> · {extra}</span>
              )}
            </p>
            <button
              type="button"
              onClick={() => dismiss(dismissKey)}
              aria-label="Hinweis schließen"
              className="-mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-amber-900/70 dark:text-amber-200/75 hover:bg-amber-500/15 hover:text-amber-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
