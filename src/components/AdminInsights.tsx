"use client";
import { useMemo } from "react";
import { CalendarDays, Euro, Hourglass, TrendingUp } from "lucide-react";
import {
  calculateTicketTotals,
  formatEuro,
  normalizeSimpleStatus,
  type AdminRepairTicket,
} from "@/lib/adminTypes";
import { berlinParts } from "@/lib/siteStatus";

const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/** "vor 3 Std." / "vor 2 Tagen" – how long a customer has been waiting. */
export function formatWaiting(createdAt: string, now = Date.now()): { text: string; hours: number } {
  const t = Date.parse(createdAt);
  if (!Number.isFinite(t)) return { text: "", hours: 0 };
  const hours = Math.max(0, (now - t) / 3_600_000);
  if (hours < 1) return { text: "seit < 1 Std.", hours };
  if (hours < 24) return { text: `seit ${Math.floor(hours)} Std.`, hours };
  const days = Math.floor(hours / 24);
  return { text: `seit ${days} ${days === 1 ? "Tag" : "Tagen"}`, hours };
}

function ticketAmount(t: AdminRepairTicket): number {
  const fromCompletion = t.completionDetails?.finalGrossAmount ?? 0;
  if (fromCompletion > 0) return fromCompletion;
  return calculateTicketTotals(t.invoiceItems || []).grossTotal;
}

function completedOn(t: AdminRepairTicket): string {
  return (t.completionDetails?.confirmedAt || t.updatedAt || t.createdAt || "").slice(0, 10);
}

export default function AdminInsights({
  tickets,
  onShowNew,
  onShowSchedule,
}: {
  tickets: AdminRepairTicket[];
  onShowNew: () => void;
  onShowSchedule: () => void;
}) {
  const data = useMemo(() => {
    const now = Date.now();
    const { date: today } = berlinParts();
    const monthKey = today.slice(0, 7);
    const [y, m] = monthKey.split("-").map(Number);
    const prevMonthKey = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;

    let waitingCount = 0;
    let oldestWaiting: AdminRepairTicket | null = null;
    let todayCount = 0;
    let nextToday: AdminRepairTicket | null = null;
    let revenue = 0;
    let revenuePrev = 0;
    let sales = 0;
    let last7 = 0;
    let prev7 = 0;

    for (const t of tickets) {
      const st = normalizeSimpleStatus(t.status);
      if (st === "new") {
        waitingCount++;
        if (!oldestWaiting || t.createdAt < oldestWaiting.createdAt) oldestWaiting = t;
      }
      if (st !== "completed" && t.scheduledDate === today) {
        todayCount++;
        if (!nextToday || (t.scheduledSlot || "") < (nextToday.scheduledSlot || "")) nextToday = t;
      }
      if (st === "completed") {
        const day = completedOn(t);
        if (day.startsWith(monthKey)) {
          revenue += ticketAmount(t);
          sales++;
        } else if (day.startsWith(prevMonthKey)) {
          revenuePrev += ticketAmount(t);
        }
      }
      const age = (now - Date.parse(t.createdAt)) / 86_400_000;
      if (age <= 7) last7++;
      else if (age <= 14) prev7++;
    }

    return {
      waitingCount,
      oldest: oldestWaiting ? formatWaiting(oldestWaiting.createdAt, now) : null,
      todayCount,
      nextSlot: nextToday?.scheduledSlot || "",
      revenue,
      revenuePrev,
      sales,
      monthName: MONTHS[m - 1] || "",
      last7,
      prev7,
    };
  }, [tickets]);

  const urgent = data.oldest !== null && data.oldest.hours >= 24;
  const trend =
    data.prev7 > 0 ? Math.round(((data.last7 - data.prev7) / data.prev7) * 100) : data.last7 > 0 ? 100 : 0;

  const card =
    "flex min-h-[96px] flex-col justify-between gap-1.5 rounded-[22px] border bg-white dark:bg-slate-900 px-4 py-3.5 sm:px-5 sm:py-4 text-left shadow-[0_2px_10px_rgba(11,28,61,0.03)] transition-colors";

  return (
    <section aria-label="Überblick" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <button
        type="button"
        onClick={onShowNew}
        className={`${card} cursor-pointer ${
          urgent
            ? "border-red-300 bg-red-50/70 dark:border-red-500/50 dark:bg-red-950/30"
            : "border-primary/[0.08] dark:border-white/10 hover:border-accent/40 dark:hover:border-accent-light/40"
        }`}
      >
        <span className={`flex items-center gap-1.5 text-xs font-semibold ${urgent ? "text-red-700 dark:text-red-300" : "text-ink-muted"}`}>
          <Hourglass size={14} className={urgent ? "text-red-600 dark:text-red-400" : "text-accent dark:text-accent-light"} aria-hidden="true" /> Wartet auf Antwort
        </span>
        <span className="text-2xl font-extrabold tracking-tight text-primary dark:text-white tabular-nums">{data.waitingCount}</span>
        <span className={`text-[11px] ${urgent ? "font-semibold text-red-700 dark:text-red-300" : "text-ink-muted"}`}>
          {data.oldest ? `Älteste ${data.oldest.text}` : "Alles beantwortet"}
        </span>
      </button>

      <button
        type="button"
        onClick={onShowSchedule}
        className={`${card} cursor-pointer border-primary/[0.08] dark:border-white/10 hover:border-accent/40 dark:hover:border-accent-light/40`}
      >
        <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
          <CalendarDays size={14} className="text-accent dark:text-accent-light" aria-hidden="true" /> Termine heute
        </span>
        <span className="text-2xl font-extrabold tracking-tight text-primary dark:text-white tabular-nums">{data.todayCount}</span>
        <span className="text-[11px] text-ink-muted">
          {data.todayCount > 0 ? `Nächster: ${data.nextSlot || "nach Vereinbarung"}` : "Keine Termine"}
        </span>
      </button>

      <div className={`${card} border-primary/[0.08] dark:border-white/10`}>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
          <Euro size={14} className="text-accent dark:text-accent-light" aria-hidden="true" /> Umsatz {data.monthName}
        </span>
        <span className="text-2xl font-extrabold tracking-tight text-primary dark:text-white tabular-nums">{formatEuro(data.revenue)}</span>
        <span className="text-[11px] text-ink-muted">
          {data.sales} {data.sales === 1 ? "Abschluss" : "Abschlüsse"}
          {data.revenuePrev > 0 ? ` · Vormonat ${formatEuro(data.revenuePrev)}` : ""}
        </span>
      </div>

      <div className={`${card} border-primary/[0.08] dark:border-white/10`}>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted">
          <TrendingUp size={14} className="text-accent dark:text-accent-light" aria-hidden="true" /> Anfragen 7 Tage
        </span>
        <span className="text-2xl font-extrabold tracking-tight text-primary dark:text-white tabular-nums">{data.last7}</span>
        <span
          className={`text-[11px] ${
            trend > 0 ? "text-emerald-700 dark:text-emerald-400 font-semibold" : trend < 0 ? "text-amber-700 dark:text-amber-400 font-semibold" : "text-ink-muted"
          }`}
        >
          {data.prev7 === 0 && data.last7 === 0
            ? "Noch keine Anfragen"
            : `${trend > 0 ? "+" : ""}${trend} % zur Vorwoche`}
        </span>
      </div>
    </section>
  );
}
