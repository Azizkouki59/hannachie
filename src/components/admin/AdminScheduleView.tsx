"use client";
import { Check, FileText, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import {
  formatTicketDeviceLabel,
  getTodayIsoDate,
  hasCallablePhone,
  type AdminRepairTicket,
} from "@/lib/adminTypes";
import {
  buildAdminEmailReplyUrl,
  buildAdminWhatsAppReplyUrl,
} from "@/lib/adminClient";
import { isSafeGoogleMapsUrl } from "@/utils/sanitize";

interface Props {
  scheduledTickets: AdminRepairTicket[];
  unscheduledOpenTickets: AdminRepairTicket[];
  resolveTicketWithDraft: (t: AdminRepairTicket) => AdminRepairTicket;
  onUpdateTicket: (id: string, patch: Partial<AdminRepairTicket>, msg: string) => void;
  onOpenCompletion: (t: AdminRepairTicket) => void;
  onOpenReceipt: (t: AdminRepairTicket) => void;
}

function safeCleanZip(zip?: string | null): string {
  return typeof zip === "string" ? zip.replace(" (Werkstatt)", "").trim() : "";
}

export default function AdminScheduleView({
  scheduledTickets,
  unscheduledOpenTickets,
  resolveTicketWithDraft,
  onUpdateTicket,
  onOpenCompletion,
  onOpenReceipt,
}: Props) {
  const todayIso = getTodayIsoDate(0);
  const tomorrowIso = getTodayIsoDate(1);

  const groups = [
    {
      key: "today",
      label: "Heute",
      badgeClass: "text-emerald-700 dark:text-emerald-400",
      list: scheduledTickets.filter((t) => t.scheduledDate === todayIso),
    },
    {
      key: "tomorrow",
      label: "Morgen",
      badgeClass: "text-amber-700 dark:text-amber-300",
      list: scheduledTickets.filter((t) => t.scheduledDate === tomorrowIso),
    },
    {
      key: "upcoming",
      label: "Weitere Termine",
      badgeClass: "text-ink-muted",
      list: scheduledTickets.filter(
        (t) => t.scheduledDate !== todayIso && t.scheduledDate !== tomorrowIso
      ),
    },
  ].filter((g) => g.list.length > 0);

  return (
    <section aria-label="Tagesplan und Termine" className="space-y-5">
      {scheduledTickets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-8 text-center shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
          <p className="text-sm font-medium text-ink-muted">
            Keine Termine eingetragen. Unten oder beim Vorgang auf „Bearbeiten“ tippen, um einen Termin zu setzen.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.key} className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h3 className={`text-xs font-semibold tabular-nums ${group.badgeClass}`}>
                  {group.label} ({group.list.length})
                </h3>
              </div>
              {group.list.map((t) => {
                const deviceHeading = formatTicketDeviceLabel(t);
                const resolved = resolveTicketWithDraft(t);
                const isToday = t.scheduledDate === todayIso;
                const isTomorrow = t.scheduledDate === tomorrowIso;
                const formattedDate = t.scheduledDate
                  ? new Date(`${t.scheduledDate}T12:00:00`).toLocaleDateString("de-DE", {
                      weekday: "short",
                      day: "2-digit",
                      month: "2-digit",
                    })
                  : "";
                const hasPhone = hasCallablePhone(t.phone);
                const cleanTel = (t.phone || "").replace(/[^\d+]/g, "");
                const emailHref = buildAdminEmailReplyUrl(resolved);

                return (
                  <article
                    key={t.id}
                    className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-5 sm:p-6 space-y-3.5 shadow-[0_2px_10px_rgba(11,28,61,0.03)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-primary/[0.06] dark:border-white/8">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono tabular-nums">
                        <span
                          className={`font-sans font-semibold ${
                            isToday
                              ? "text-emerald-700 dark:text-emerald-400"
                              : isTomorrow
                                ? "text-amber-700 dark:text-amber-300"
                                : "text-primary dark:text-white"
                          }`}
                        >
                          {isToday ? "Heute" : isTomorrow ? "Morgen" : formattedDate}
                        </span>
                        <span aria-hidden="true" className="text-ink-faint">·</span>
                        <span dir="ltr" translate="no" className="notranslate font-semibold text-primary dark:text-white">
                          {t.scheduledSlot}
                        </span>
                        <span aria-hidden="true" className="text-ink-faint">·</span>
                        <span dir="ltr" translate="no" className="notranslate text-ink-muted">
                          {t.id}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenCompletion(t)}
                        className="min-h-[38px] px-4 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-600 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Erledigt</span>
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-base sm:text-lg font-bold text-primary dark:text-white">
                        <span dir="auto">{t.name}</span>{" "}
                        <span aria-hidden="true" className="text-ink-faint font-normal">·</span>{" "}
                        <span className="text-accent dark:text-accent-light font-semibold">{deviceHeading}</span>
                      </h3>
                      <p dir="auto" className="text-sm text-ink-muted leading-relaxed">{t.problem}</p>
                      {(hasPhone || t.email?.trim()) && (
                        <p className="text-xs font-mono text-ink-muted pt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                          {hasPhone && <span dir="ltr" translate="no" className="notranslate">{t.phone}</span>}
                          {t.email?.trim() && <span dir="ltr" translate="no" className="notranslate">{t.email.trim()}</span>}
                        </p>
                      )}
                      {t.visitType === "home_visit" && (t.streetAddress || safeCleanZip(t.zip)) && (
                        <p dir="auto" className="text-xs text-ink-muted">
                          {[t.streetAddress, safeCleanZip(t.zip)].filter(Boolean).join(", ")}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2 pt-1">
                      {hasPhone && (
                        <>
                          <a
                            href={`tel:${cleanTel}`}
                            className="min-h-[40px] px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5 shrink-0" />
                            <span>Anrufen</span>
                          </a>
                          <a
                            href={buildAdminWhatsAppReplyUrl(resolved, "appointment")}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Termin bestätigen</span>
                          </a>
                          <a
                            href={buildAdminWhatsAppReplyUrl(resolved, "on_the_way")}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-primary dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Auf dem Weg</span>
                          </a>
                        </>
                      )}
                      {emailHref && (
                        <a
                          href={emailHref}
                          className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-primary dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5 text-accent dark:text-accent-light shrink-0" />
                          <span>E-Mail</span>
                        </a>
                      )}
                      {t.visitType === "home_visit" && (
                        <a
                          href={
                            isSafeGoogleMapsUrl(t.mapsLocationUrl)
                              ? t.mapsLocationUrl
                              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                  [t.streetAddress, safeCleanZip(t.zip)].filter(Boolean).join(", ")
                                )}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-xs font-semibold text-primary dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MapPin className="w-3.5 h-3.5 text-accent dark:text-accent-light shrink-0" />
                          <span>Route</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(t)}
                        className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-xs font-semibold text-primary dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <FileText className="w-3.5 h-3.5 text-accent dark:text-accent-light shrink-0" />
                        <span>Beleg</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {unscheduledOpenTickets.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-5 sm:p-6 space-y-3 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
          <h3 className="text-xs font-semibold text-ink-muted">
            Offene Vorgänge ohne Termin ({unscheduledOpenTickets.length})
          </h3>
          <div className="divide-y divide-primary/[0.06] dark:divide-white/8">
            {unscheduledOpenTickets.map((t) => (
              <div
                key={t.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="text-sm">
                  <span dir="ltr" translate="no" className="notranslate font-mono text-xs text-ink-muted">
                    {t.id}
                  </span>{" "}
                  <span aria-hidden="true" className="text-ink-faint">·</span>{" "}
                  <span dir="auto" className="font-semibold text-primary dark:text-white">{t.name}</span>{" "}
                  <span className="text-ink-muted">({formatTicketDeviceLabel(t)})</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTicket(
                        t.id,
                        { scheduledDate: todayIso, status: "in_progress" },
                        `Vorgang ${t.id} für Heute eingeplant`
                      )
                    }
                    className="min-h-[38px] sm:min-h-[36px] px-4 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    Auf Heute
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTicket(
                        t.id,
                        { scheduledDate: tomorrowIso, status: "in_progress" },
                        `Vorgang ${t.id} für Morgen eingeplant`
                      )
                    }
                    className="min-h-[38px] sm:min-h-[36px] px-4 py-1.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-xs font-semibold text-primary dark:text-white cursor-pointer transition-colors"
                  >
                    Auf Morgen
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
