"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Car, CalendarClock, Info, Moon, PackageSearch, Plane, X } from "lucide-react";
import { business, type ServiceNotice } from "@/data/site";
import { useLiveStatus, useSiteNotices } from "@/lib/useSiteStatus";

export type ServiceNoticeBannerProps = {
  notice?: ServiceNotice | string | null;
};

export default function ServiceNoticeBanner({
  notice = business.serviceNotice,
}: ServiceNoticeBannerProps) {
  // Remember which message was closed, so a new one from the admin shows again.
  const [dismissed, setDismissed] = useState<string | null>(null);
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
          <div className="container-page flex items-center justify-between gap-2.5 sm:gap-4 py-2 sm:py-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
              <span
                key={isMaintenance ? "sn-maint" : "sn-cal"}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-300"
              >
                <BadgeIcon size={11} aria-hidden="true" />
                <span>{normalized.label}</span>
              </span>

              <p
                dir="auto"
                className="min-w-0 flex-1 text-xs sm:text-[13px] font-semibold leading-snug text-primary dark:text-amber-50"
              >
                <Info
                  size={13}
                  className="mr-1.5 inline-block -translate-y-px text-amber-700 dark:text-amber-300 sm:hidden"
                  aria-hidden="true"
                />
                <span>{normalized.message}</span>
                {extra && (
                  <span className="mt-0.5 block font-medium text-primary/80 dark:text-amber-100/85 sm:ml-2 sm:mt-0 sm:inline sm:border-l sm:border-amber-500/40 sm:pl-2">
                    {extra}
                  </span>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDismissed(dismissKey)}
              aria-label="Service-Hinweis schließen"
              className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] sm:h-9 sm:w-9 sm:min-h-0 sm:min-w-0 shrink-0 items-center justify-center rounded-xl text-amber-800/75 dark:text-amber-200/75 hover:bg-amber-500/15 hover:text-amber-950 dark:hover:text-white active:scale-95 transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
