"use client";
import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  History,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Save,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  ADMIN_TIME_SLOTS,
  ADMIN_URGENCY_META,
  WORKFLOW_STATUS_OPTIONS,
  calculateTicketTotals,
  formatEuro,
  formatTicketDeviceLabel,
  getCustomerIdentityKey,
  getTodayIsoDate,
  hasCallablePhone,
  normalizeWorkflowStatus,
  type AdminRepairTicket,
  type AdminTimeSlot,
  type PipelineSortMode,
  type PipelineStats,
  type TicketCompletionOutcome,
  type WorkflowAdminStatus,
} from "@/lib/adminTypes";
import {
  WHATSAPP_TEMPLATE_OPTIONS,
  buildAdminEmailReplyUrl,
  buildAdminWhatsAppReplyUrl,
} from "@/lib/adminClient";
import { formatWaiting } from "@/lib/formatWaiting";
import { isSafeGoogleMapsUrl } from "@/utils/sanitize";
import type { PartsShopPartnerConfig } from "@/lib/partners";

export interface TicketDraftFields {
  grossPriceInput: string;
  noteInput: string;
}

interface Props {
  tickets: AdminRepairTicket[];
  filteredTickets: AdminRepairTicket[];
  stats: PipelineStats;
  statusFilter: WorkflowAdminStatus | "all";
  onChangeStatusFilter: (next: WorkflowAdminStatus | "all") => void;
  sortMode: PipelineSortMode;
  onChangeSortMode: (next: PipelineSortMode) => void;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  partsShop: PartsShopPartnerConfig;
  draftsById: Record<string, TicketDraftFields>;
  onChangeDraft: (ticketId: string, next: TicketDraftFields) => void;
  isTicketDraftDirty: (ticket: AdminRepairTicket) => boolean;
  resolveTicketWithDraft: (ticket: AdminRepairTicket) => AdminRepairTicket;
  ticketsByCustomer: Map<string, AdminRepairTicket[]>;
  onUpdateTicket: (
    id: string,
    patch: Partial<AdminRepairTicket>,
    msg: string,
    upsert?: AdminRepairTicket
  ) => void;
  onSavePriceAndNote: (ticket: AdminRepairTicket, forceToast?: boolean) => void;
  onDeleteTicket: (id: string) => void;
  onOpenNewOrder: () => void;
  onOpenEditOrder: (ticket: AdminRepairTicket) => void;
  onOpenCompletion: (ticket: AdminRepairTicket, preferredOutcome?: TicketCompletionOutcome) => void;
  onOpenReceipt: (ticket: AdminRepairTicket) => void;
  onOpenCustomerHistory: (key: string) => void;
  onGoToSchedule: () => void;
  onCopyText: (text: string, label: string) => void;
}

function safeShortDateLabel(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  if (isoDate === getTodayIsoDate(0)) return "Heute";
  if (isoDate === getTodayIsoDate(1)) return "Morgen";
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}

function safeDateTimeLabel(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

function safeCleanZip(zip?: string | null): string {
  return typeof zip === "string" ? zip.replace(" (Werkstatt)", "").trim() : "";
}

export default function AdminOrdersWorkspace({
  tickets,
  filteredTickets,
  stats,
  statusFilter,
  onChangeStatusFilter,
  sortMode,
  onChangeSortMode,
  searchQuery,
  onChangeSearchQuery,
  partsShop,
  draftsById,
  onChangeDraft,
  isTicketDraftDirty,
  resolveTicketWithDraft,
  ticketsByCustomer,
  onUpdateTicket,
  onSavePriceAndNote,
  onDeleteTicket,
  onOpenNewOrder,
  onOpenEditOrder,
  onOpenCompletion,
  onOpenReceipt,
  onOpenCustomerHistory,
  onGoToSchedule,
  onCopyText,
}: Props) {
  const [openWaMenuId, setOpenWaMenuId] = useState<string | null>(null);
  const [expandedEditIds, setExpandedEditIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filterCards: Array<{
    key: WorkflowAdminStatus;
    label: string;
    count: number;
    activeCls: string;
    idleBorder: string;
    textCls: string;
  }> = [
    {
      key: "new",
      label: "Neu",
      count: stats.new,
      activeCls: "bg-accent/[0.08] dark:bg-accent/20 border-accent/45",
      idleBorder: "hover:border-accent/40",
      textCls: "text-accent dark:text-accent-light",
    },
    {
      key: "parts_ordered",
      label: "Bestellt",
      count: stats.parts_ordered,
      activeCls: "bg-violet-50/90 dark:bg-violet-500/15 border-violet-300 dark:border-violet-400/50",
      idleBorder: "hover:border-violet-300/70",
      textCls: "text-violet-800 dark:text-violet-300",
    },
    {
      key: "in_progress",
      label: "Bereit",
      count: stats.in_progress,
      activeCls: "bg-amber-50/80 dark:bg-amber-500/15 border-amber-300 dark:border-amber-400/50",
      idleBorder: "hover:border-amber-300/70",
      textCls: "text-amber-800 dark:text-amber-300",
    },
    {
      key: "completed",
      label: "Erledigt",
      count: stats.completed,
      activeCls: "bg-emerald-50/80 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/50",
      idleBorder: "hover:border-emerald-300/70",
      textCls: "text-emerald-800 dark:text-emerald-300",
    },
  ];

  const handlePartnerShopLookup = (model: string) => {
    if (model) {
      onCopyText(model, "E-Nr. kopiert (im Shop einfügen)");
    }
    if (partsShop.url && typeof window !== "undefined") {
      window.open(partsShop.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div className="space-y-4">
      {/* 4-Step Workflow Status Strip */}
      <section aria-label="Vorgänge Übersicht" className="grid grid-cols-2 sm:grid-cols-4 items-stretch gap-2.5 sm:gap-3.5">
        {filterCards.map((card) => {
          const active = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onChangeStatusFilter(active ? "all" : card.key)}
              className={`h-full min-h-[60px] flex items-center justify-between gap-2 text-left px-4 py-3 rounded-[20px] border transition-colors cursor-pointer shadow-[0_2px_10px_rgba(11,28,61,0.03)] ${
                active
                  ? card.activeCls
                  : `bg-white dark:bg-slate-900 border-primary/[0.08] dark:border-white/10 ${card.idleBorder}`
              }`}
            >
              <span className={`text-xs sm:text-sm font-semibold truncate ${card.textCls}`}>
                {card.label}
              </span>
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-primary dark:text-white tabular-nums">
                {card.count}
              </span>
            </button>
          );
        })}
      </section>

      {/* Search, Pipeline Sort & Summary */}
      <section className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[22px] p-3.5 sm:p-4 space-y-2.5 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              placeholder="Kunde, Telefon, Gerät oder E-Nr. suchen…"
              className="w-full min-h-[44px] pl-11 pr-10 py-2 rounded-full bg-surface dark:bg-slate-950 border border-primary/[0.1] dark:border-white/12 text-base sm:text-sm text-ink placeholder:text-ink-muted focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onChangeSearchQuery("")}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-ink-muted hover:text-ink cursor-pointer"
                aria-label="Suche löschen"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {stats.todayScheduled > 0 && (
              <button
                type="button"
                onClick={onGoToSchedule}
                className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Heute: {stats.todayScheduled} Termin{stats.todayScheduled === 1 ? "" : "e"}</span>
              </button>
            )}
            {statusFilter !== "all" && (
              <button
                type="button"
                onClick={() => onChangeStatusFilter("all")}
                className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer tabular-nums"
              >
                <X className="w-3.5 h-3.5" />
                <span>Alle ({stats.all})</span>
              </button>
            )}
          </div>
        </div>

        {/* Sort Pills & Pipeline Totals */}
        {tickets.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-primary/[0.06] dark:border-white/8 text-xs">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sortierung">
              {(
                [
                  { id: "priority", label: "Offene zuerst" },
                  { id: "newest", label: "Neueste" },
                  { id: "scheduled", label: "Nach Termin" },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChangeSortMode(s.id)}
                  className={`min-h-[30px] rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer ${
                    sortMode === s.id
                      ? "bg-primary text-white dark:bg-white dark:text-primary"
                      : "bg-surface dark:bg-slate-950 text-ink-muted hover:text-primary dark:hover:text-white"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-muted tabular-nums">
              <span>
                Offen: <strong className="text-primary dark:text-white">{stats.open}</strong>
              </span>
              {stats.completedGrossTotal > 0 && (
                <span>
                  Abgeschlossen:{" "}
                  <strong className="font-mono text-emerald-700 dark:text-emerald-400">
                    {formatEuro(stats.completedGrossTotal)}
                  </strong>
                </span>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Order Cards */}
      {tickets.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-10 text-center max-w-md mx-auto my-8 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
          <h2 className="text-base font-bold text-primary dark:text-white">Keine Anfragen vorhanden</h2>
          <p className="text-xs text-ink-muted mt-1">Neue Website-Anfragen oder eigene Einträge erscheinen hier automatisch.</p>
          <button
            type="button"
            onClick={onOpenNewOrder}
            className="mt-4 min-h-[42px] px-6 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.25]" />
            Neuer Vorgang
          </button>
        </section>
      ) : filteredTickets.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-8 text-center shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
          <p className="text-sm font-medium text-ink">Keine passenden Vorgänge gefunden</p>
          <button
            type="button"
            onClick={() => {
              onChangeStatusFilter("all");
              onChangeSearchQuery("");
            }}
            className="mt-3 px-5 py-2 rounded-full bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer"
          >
            Alle anzeigen ({tickets.length})
          </button>
        </section>
      ) : (
        <section className="space-y-4" aria-label="Kunden-Vorgänge">
          {filteredTickets.map((ticket) => {
            const wfStatus = normalizeWorkflowStatus(ticket.status);
            const isCompleted = wfStatus === "completed";
            const comp = ticket.completionDetails;
            const isEditOpen = Boolean(expandedEditIds[ticket.id]);
            const deviceHeading = formatTicketDeviceLabel(ticket);
            const draft = draftsById[ticket.id] || {
              grossPriceInput: "",
              noteInput: ticket.technicianNotes || "",
            };
            const isDirty = isTicketDraftDirty(ticket);
            const resolvedForTotals = resolveTicketWithDraft(ticket);
            const totals = calculateTicketTotals(resolvedForTotals.invoiceItems || []);
            const hasPhone = hasCallablePhone(ticket.phone);
            const whatsappHref = hasPhone ? buildAdminWhatsAppReplyUrl(resolvedForTotals) : "";
            const emailHref = buildAdminEmailReplyUrl(resolvedForTotals);
            const cleanTel = (ticket.phone || "").replace(/[^\d+]/g, "");
            const customerKey = getCustomerIdentityKey(ticket);
            const customerOrderCount = customerKey ? (ticketsByCustomer.get(customerKey)?.length ?? 1) : 1;
            const linkedTitle = comp?.marketplaceItemTitle || ticket.marketplaceItemTitle;
            const shortDate = safeShortDateLabel(ticket.scheduledDate);

            return (
              <article
                key={ticket.id}
                className={`bg-white dark:bg-slate-900 border rounded-[24px] p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,28,61,0.03)] transition-colors ${
                  isCompleted
                    ? "border-emerald-200 dark:border-emerald-500/30"
                    : "border-primary/[0.08] dark:border-white/10"
                }`}
              >
                {isCompleted && (
                  <div className="mb-3.5 px-3.5 py-2 rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <BadgeCheck className="w-4 h-4 shrink-0" />
                      Abgeschlossen · {comp?.outcome === "sold" ? "Verkauft" : "Übergabe / Garantie"}
                      {comp?.warrantyMonths ? ` · ${comp.warrantyMonths} Mon. Garantie` : ""}
                    </span>
                    {comp?.confirmedAt && (
                      <span className="font-mono text-[11px] opacity-80 tabular-nums">
                        {new Date(comp.confirmedAt).toLocaleDateString("de-DE")}
                      </span>
                    )}
                  </div>
                )}

                {/* Header: Name, Kontakt + 1-Tap 4-Step Status */}
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3.5 pb-4 border-b border-primary/[0.06] dark:border-white/8">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted font-mono tabular-nums">
                      <span dir="ltr" translate="no" className="notranslate font-semibold">
                        {ticket.id}
                      </span>
                      <span aria-hidden="true" className="text-ink-faint">·</span>
                      <span>{safeDateTimeLabel(ticket.createdAt)}</span>
                      {wfStatus === "new" &&
                        (() => {
                          const w = formatWaiting(ticket.createdAt);
                          if (!w.text) return null;
                          return (
                            <span
                              className={`font-sans text-xs font-semibold ${
                                w.hours >= 24 ? "text-red-600 dark:text-red-400" : "text-accent dark:text-accent-light"
                              }`}
                            >
                              · Wartet {w.text}
                            </span>
                          );
                        })()}
                      {ticket.urgency !== "normal" && (
                        <span className="font-sans font-semibold text-red-600 dark:text-red-400">
                          · {ADMIN_URGENCY_META[ticket.urgency]?.label}
                        </span>
                      )}
                    </div>

                    <h2 dir="auto" className="mt-1 text-lg sm:text-xl font-bold text-primary dark:text-white tracking-tight truncate">
                      {ticket.name}
                    </h2>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm text-ink-muted">
                      {hasPhone && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs sm:text-sm font-medium text-ink tabular-nums">
                          <Phone className="w-3.5 h-3.5 text-accent/70 shrink-0" />
                          <a href={`tel:${cleanTel}`} dir="ltr" translate="no" className="notranslate hover:text-accent underline decoration-primary/20 underline-offset-2">
                            {ticket.phone}
                          </a>
                          <button
                            type="button"
                            onClick={() => onCopyText(ticket.phone, "Telefonnummer")}
                            aria-label="Telefonnummer kopieren"
                            className="h-7 w-7 inline-flex items-center justify-center rounded-full hover:bg-surface dark:hover:bg-white/10 text-ink-faint hover:text-primary cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      )}
                      {ticket.email?.trim() && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-ink max-w-full">
                          <Mail className="w-3.5 h-3.5 text-accent/70 shrink-0" />
                          <a href={emailHref || `mailto:${ticket.email.trim()}`} className="truncate max-w-[240px] hover:text-accent underline decoration-primary/20 underline-offset-2">
                            {ticket.email.trim()}
                          </a>
                        </span>
                      )}
                      {ticket.visitType === "home_visit" && (
                        <span dir="auto" className="text-xs text-ink-muted">
                          {[ticket.streetAddress, safeCleanZip(ticket.zip)].filter(Boolean).join(", ") || "Osnabrück"}
                        </span>
                      )}
                    </div>

                    {linkedTitle && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-accent/10 dark:bg-accent/20 px-2.5 py-0.5 text-xs font-semibold text-accent dark:text-accent-light">
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Bestand: {linkedTitle}</span>
                      </div>
                    )}
                  </div>

                  {/* 1-Tap 4-Status Switcher: Neu | Bestellt | Bereit | Erledigt */}
                  <div className="grid grid-cols-4 w-full lg:w-auto items-stretch p-1 rounded-full bg-surface dark:bg-slate-950 border border-primary/[0.08] dark:border-white/10 gap-1 shrink-0">
                    {WORKFLOW_STATUS_OPTIONS.map((opt) => {
                      const active = wfStatus === opt.value;
                      const activeClass =
                        opt.value === "new"
                          ? "bg-white dark:bg-accent/25 text-accent dark:text-accent-light ring-1 ring-accent/25 shadow-2xs"
                          : opt.value === "parts_ordered"
                            ? "bg-white dark:bg-violet-500/20 text-violet-800 dark:text-violet-200 ring-1 ring-violet-200 dark:ring-violet-400/35 shadow-2xs"
                            : opt.value === "in_progress"
                              ? "bg-white dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 ring-1 ring-amber-200 dark:ring-amber-400/35 shadow-2xs"
                              : "bg-white dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-200 dark:ring-emerald-400/35 shadow-2xs";

                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            if (opt.value === "completed" && !isCompleted) {
                              onOpenCompletion(ticket);
                              return;
                            }
                            onUpdateTicket(
                              ticket.id,
                              { status: opt.value },
                              `Status: ${opt.label}`,
                              ticket
                            );
                          }}
                          className={`min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1 ${
                            active ? activeClass : "text-ink-muted hover:text-primary dark:hover:text-white"
                          }`}
                        >
                          {active && <Check className="w-3 h-3 stroke-[2.25] shrink-0" />}
                          <span>{opt.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Device, E-Nr., Problem & Active Summary */}
                <div className="py-3.5 border-b border-primary/[0.06] dark:border-white/8 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-primary dark:text-white">{deviceHeading}</span>
                    {ticket.model && (
                      <button
                        type="button"
                        onClick={() => onCopyText(ticket.model, "E-Nr. / Modell")}
                        title="E-Nr. / Modell kopieren"
                        className="inline-flex items-center gap-1 rounded-full border border-primary/[0.1] dark:border-white/15 bg-surface dark:bg-slate-950 px-2.5 py-0.5 text-xs font-mono text-primary dark:text-slate-200 hover:border-accent cursor-pointer"
                      >
                        <span>{ticket.model}</span>
                        <Copy className="w-3 h-3 text-ink-muted" />
                      </button>
                    )}
                  </div>
                  <p dir="auto" className="text-sm text-ink/90 dark:text-slate-200 leading-relaxed">
                    {ticket.problem}
                  </p>

                  {(shortDate || totals.grossTotal > 0 || ticket.technicianNotes) && (
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-xs text-ink-muted">
                      {shortDate && (
                        <span className="inline-flex items-center gap-1 font-medium text-ink tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-accent shrink-0" />
                          {shortDate}
                          {ticket.scheduledSlot && ticket.scheduledSlot !== "Nach Vereinbarung" ? ` · ${ticket.scheduledSlot}` : ""}
                        </span>
                      )}
                      {totals.grossTotal > 0 && (
                        <span dir="ltr" translate="no" className="notranslate font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {formatEuro(totals.grossTotal)}
                        </span>
                      )}
                      {ticket.technicianNotes && !isEditOpen && (
                        <span dir="auto" className="text-ink-muted truncate max-w-[320px]">
                          · {ticket.technicianNotes}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Contextual Pipeline Next-Step Strip */}
                <div className="py-2.5 border-b border-primary/[0.06] dark:border-white/8 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-ink-muted">Nächster Schritt:</span>

                  {wfStatus === "new" && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTicket(ticket.id, { status: "parts_ordered" }, "Als bestellt markiert", ticket)
                        }
                        className="min-h-[32px] px-3 rounded-full bg-violet-50 dark:bg-violet-950/50 border border-violet-200 dark:border-violet-700/50 text-violet-800 dark:text-violet-200 font-semibold inline-flex items-center gap-1 hover:bg-violet-100 cursor-pointer"
                      >
                        <ArrowRight className="w-3 h-3" /> Bestellt
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTicket(ticket.id, { status: "in_progress" }, "Als bereit markiert", ticket)
                        }
                        className="min-h-[32px] px-3 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-700/50 text-amber-800 dark:text-amber-200 font-semibold inline-flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
                      >
                        <ArrowRight className="w-3 h-3" /> Direkt Bereit
                      </button>
                      {ticket.model && partsShop.enabled && (
                        <button
                          type="button"
                          onClick={() => handlePartnerShopLookup(ticket.model)}
                          className="min-h-[32px] px-3 rounded-full border border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-primary dark:text-white font-semibold inline-flex items-center gap-1.5 hover:border-accent cursor-pointer"
                        >
                          <span>E-Nr. im Partner-Shop</span>
                          <ExternalLink className="w-3 h-3 text-accent" />
                        </button>
                      )}
                      {!ticket.model && hasPhone && (
                        <a
                          href={buildAdminWhatsAppReplyUrl(resolvedForTotals, "question")}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[32px] px-3 rounded-full border border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-primary dark:text-white font-semibold inline-flex items-center gap-1 hover:border-emerald-500"
                        >
                          <MessageCircle className="w-3 h-3 text-emerald-600" /> Typenschild fragen
                        </a>
                      )}
                    </>
                  )}

                  {wfStatus === "parts_ordered" && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTicket(ticket.id, { status: "in_progress" }, "Status: Bereit zur Abholung", ticket)
                        }
                        className="min-h-[32px] px-3 rounded-full bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-700/50 text-amber-800 dark:text-amber-200 font-semibold inline-flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
                      >
                        <ArrowRight className="w-3 h-3" /> Teil ist da (Bereit)
                      </button>
                      {ticket.model && partsShop.enabled && (
                        <button
                          type="button"
                          onClick={() => handlePartnerShopLookup(ticket.model)}
                          className="min-h-[32px] px-3 rounded-full border border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-primary dark:text-white font-semibold inline-flex items-center gap-1.5 hover:border-accent cursor-pointer"
                        >
                          <span>Partner-Shop</span>
                          <ExternalLink className="w-3 h-3 text-accent" />
                        </button>
                      )}
                      {hasPhone && (
                        <a
                          href={buildAdminWhatsAppReplyUrl(resolvedForTotals, "part_ordered")}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[32px] px-3 rounded-full border border-emerald-200 dark:border-emerald-700/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" /> Info: Teil bestellt
                        </a>
                      )}
                    </>
                  )}

                  {wfStatus === "in_progress" && (
                    <>
                      {!ticket.scheduledDate && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTicket(ticket.id, { scheduledDate: getTodayIsoDate(0) }, "Termin: Heute")
                            }
                            className="min-h-[32px] px-3 rounded-full border border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-primary dark:text-white font-semibold hover:border-accent cursor-pointer"
                          >
                            Termin: Heute
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateTicket(ticket.id, { scheduledDate: getTodayIsoDate(1) }, "Termin: Morgen")
                            }
                            className="min-h-[32px] px-3 rounded-full border border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-primary dark:text-white font-semibold hover:border-accent cursor-pointer"
                          >
                            Morgen
                          </button>
                        </>
                      )}
                      {hasPhone && (
                        <a
                          href={buildAdminWhatsAppReplyUrl(
                            resolvedForTotals,
                            ticket.scheduledDate ? "appointment" : "part_arrived"
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[32px] px-3 rounded-full border border-emerald-200 dark:border-emerald-700/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          {ticket.scheduledDate ? "Termin bestätigen" : "Abholbereit senden"}
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenCompletion(ticket)}
                        className="min-h-[32px] px-3 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Abschließen
                      </button>
                    </>
                  )}

                  {wfStatus === "completed" && (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(ticket)}
                        className="min-h-[32px] px-3 rounded-full border border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-primary dark:text-white font-semibold inline-flex items-center gap-1 hover:border-accent cursor-pointer"
                      >
                        <FileText className="w-3 h-3 text-accent" /> Kauf- &amp; Garantiebeleg
                      </button>
                      {hasPhone && (
                        <a
                          href={buildAdminWhatsAppReplyUrl(resolvedForTotals, "review_request")}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[32px] px-3 rounded-full border border-amber-200 dark:border-amber-700/50 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 font-semibold inline-flex items-center gap-1"
                        >
                          <Star className="w-3 h-3" /> Google-Bewertung
                        </a>
                      )}
                    </>
                  )}
                </div>

                {/* Single Clean Inline Drawer (Termin, Preis, Notiz + Aktionen) */}
                {isEditOpen && (
                  <div className="py-4 border-b border-primary/[0.06] dark:border-white/8 bg-surface/80 dark:bg-slate-950/60 -mx-5 px-5 sm:-mx-6 sm:px-6 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                      <div className="lg:col-span-3">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label htmlFor={`date-${ticket.id}`} className="text-xs font-medium text-ink-muted flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-accent" /> Termin
                          </label>
                          <div className="flex items-center gap-1 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateTicket(
                                  ticket.id,
                                  {
                                    scheduledDate: getTodayIsoDate(0),
                                    status: wfStatus === "new" ? "in_progress" : ticket.status,
                                  },
                                  "Termin auf Heute gesetzt"
                                )
                              }
                              className="px-2.5 py-0.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent text-primary dark:text-white font-medium cursor-pointer"
                            >
                              Heute
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateTicket(
                                  ticket.id,
                                  {
                                    scheduledDate: getTodayIsoDate(1),
                                    status: wfStatus === "new" ? "in_progress" : ticket.status,
                                  },
                                  "Termin auf Morgen gesetzt"
                                )
                              }
                              className="px-2.5 py-0.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent text-primary dark:text-white font-medium cursor-pointer"
                            >
                              Morgen
                            </button>
                          </div>
                        </div>
                        <input
                          id={`date-${ticket.id}`}
                          type="date"
                          value={ticket.scheduledDate || ""}
                          onChange={(e) =>
                            onUpdateTicket(
                              ticket.id,
                              {
                                scheduledDate: e.target.value,
                                status: e.target.value && wfStatus === "new" ? "in_progress" : ticket.status,
                              },
                              "Termin gespeichert"
                            )
                          }
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-primary/[0.12] dark:border-white/12 text-sm font-mono text-ink"
                        />
                      </div>

                      <div className="lg:col-span-3">
                        <label htmlFor={`slot-${ticket.id}`} className="block text-xs font-medium text-ink-muted mb-1.5 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-accent" /> Uhrzeit
                        </label>
                        <select
                          id={`slot-${ticket.id}`}
                          value={ticket.scheduledSlot || "Nach Vereinbarung"}
                          onChange={(e) =>
                            onUpdateTicket(
                              ticket.id,
                              { scheduledSlot: e.target.value as AdminTimeSlot },
                              "Uhrzeit gespeichert"
                            )
                          }
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-primary/[0.12] dark:border-white/12 text-sm text-ink"
                        >
                          {ADMIN_TIME_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>{slot}</option>
                          ))}
                        </select>
                      </div>

                      <div className="lg:col-span-2">
                        <label htmlFor={`price-${ticket.id}`} className="block text-xs font-medium text-ink-muted mb-1.5">
                          Preis (€)
                        </label>
                        <div className="relative">
                          <input
                            id={`price-${ticket.id}`}
                            type="text"
                            inputMode="decimal"
                            value={draft.grossPriceInput}
                            onChange={(e) =>
                              onChangeDraft(ticket.id, { ...draft, grossPriceInput: e.target.value })
                            }
                            onBlur={() => onSavePriceAndNote(ticket)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                onSavePriceAndNote(ticket, true);
                              }
                            }}
                            placeholder="z. B. 89"
                            className="w-full min-h-[42px] pl-3 pr-7 py-2 rounded-xl bg-white dark:bg-slate-900 border border-primary/[0.12] dark:border-white/12 text-sm font-mono font-semibold text-ink"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-ink-muted pointer-events-none">€</span>
                        </div>
                      </div>

                      <div className="lg:col-span-4">
                        <label htmlFor={`note-${ticket.id}`} className="block text-xs font-medium text-ink-muted mb-1.5">
                          Notiz
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id={`note-${ticket.id}`}
                            type="text"
                            value={draft.noteInput}
                            onChange={(e) =>
                              onChangeDraft(ticket.id, { ...draft, noteInput: e.target.value })
                            }
                            onBlur={() => onSavePriceAndNote(ticket)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                onSavePriceAndNote(ticket, true);
                              }
                            }}
                            placeholder="Kurze Notiz…"
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-primary/[0.12] dark:border-white/12 text-sm text-ink"
                          />
                          <button
                            type="button"
                            onClick={() => onSavePriceAndNote(ticket, true)}
                            className={`min-h-[42px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                              isDirty
                                ? "bg-accent hover:bg-accent-hover text-white"
                                : "border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 text-ink-muted"
                            }`}
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>{isDirty ? "Speichern" : "OK"}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-primary/[0.06] dark:border-white/10">
                      {ticket.visitType === "home_visit" && (
                        <a
                          href={
                            isSafeGoogleMapsUrl(ticket.mapsLocationUrl)
                              ? ticket.mapsLocationUrl
                              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                  [ticket.streetAddress, safeCleanZip(ticket.zip)].filter(Boolean).join(", ")
                                )}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5"
                        >
                          <MapPin className="w-3.5 h-3.5 text-accent" /> Route
                        </a>
                      )}
                      {customerKey && (
                        <button
                          type="button"
                          onClick={() => onOpenCustomerHistory(customerKey)}
                          className="min-h-[36px] px-3.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5 text-accent" />
                          {customerOrderCount > 1 ? `Kundenakte (${customerOrderCount})` : "Kundenakte"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenEditOrder(ticket)}
                        className="min-h-[36px] px-3.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 text-accent" /> Alle Daten
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCompletion(ticket, "sold")}
                        className="min-h-[36px] px-3.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-accent" />
                        {isCompleted ? "Abschluss ändern" : "Als verkauft abschließen"}
                      </button>

                      <div className="sm:ml-auto">
                        {confirmDeleteId === ticket.id ? (
                          <div className="min-h-[36px] inline-flex items-center gap-1.5 bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 rounded-full px-3 py-1">
                            <span className="text-xs font-semibold text-red-700 dark:text-red-300">Löschen?</span>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDeleteTicket(ticket.id);
                              }}
                              className="min-h-[26px] px-2.5 rounded-full bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Ja
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[26px] px-2 text-xs text-ink-muted cursor-pointer"
                            >
                              Nein
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(ticket.id)}
                            className="min-h-[36px] px-3 rounded-full text-ink-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Löschen
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 1-Tap Clean Action Row */}
                <div className="pt-3.5 flex flex-wrap items-center gap-2">
                  {hasPhone && (
                    <a
                      href={`tel:${cleanTel}`}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5"
                    >
                      <Phone className="w-4 h-4 shrink-0" />
                      <span>Anrufen</span>
                    </a>
                  )}

                  {hasPhone && whatsappHref && (
                    <div className="relative inline-flex items-stretch">
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-4 py-2 rounded-l-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span translate="no" className="notranslate">WhatsApp</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setOpenWaMenuId((p) => (p === ticket.id ? null : ticket.id))}
                        aria-label="WhatsApp-Vorlage wählen"
                        aria-expanded={openWaMenuId === ticket.id}
                        className="min-h-[40px] min-w-[36px] px-2 rounded-r-full bg-emerald-700 hover:bg-emerald-800 border-l border-emerald-500/40 text-white inline-flex items-center justify-center cursor-pointer"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>

                      {openWaMenuId === ticket.id && (
                        <>
                          <div
                            className="sm:hidden fixed inset-0 z-40 bg-primary-dark/50"
                            onClick={() => setOpenWaMenuId(null)}
                            aria-hidden="true"
                          />
                          <div
                            role="menu"
                            className="fixed inset-x-3 bottom-[76px] z-50 sm:inset-x-auto sm:absolute sm:left-0 sm:bottom-full sm:mb-1.5 sm:z-30 sm:w-72 rounded-[22px] border border-primary/[0.1] dark:border-white/15 bg-white dark:bg-slate-900 shadow-xl p-2 space-y-1"
                          >
                            <div className="px-2.5 py-1.5 flex items-center justify-between text-xs font-semibold text-ink-muted border-b border-primary/[0.06] dark:border-white/10">
                              <span>WhatsApp an {ticket.name}</span>
                              <button type="button" onClick={() => setOpenWaMenuId(null)} className="p-1 cursor-pointer">
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                            {WHATSAPP_TEMPLATE_OPTIONS.map((tpl) => (
                              <a
                                key={tpl.id}
                                href={buildAdminWhatsAppReplyUrl(resolvedForTotals, tpl.id)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  setOpenWaMenuId(null);
                                  if (tpl.id === "part_ordered" && !isCompleted) {
                                    onUpdateTicket(ticket.id, { status: "parts_ordered" }, "Status: Bestellt");
                                  } else if (tpl.id === "part_arrived" && !isCompleted) {
                                    onUpdateTicket(ticket.id, { status: "in_progress" }, "Status: Bereit");
                                  }
                                }}
                                className="block rounded-xl px-3 py-2 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                              >
                                <div className="text-xs font-semibold text-primary dark:text-white">{tpl.label}</div>
                                <div className="text-[11px] text-ink-muted">{tpl.shortDesc}</div>
                              </a>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {!hasPhone && emailHref && (
                    <a
                      href={emailHref}
                      className="min-h-[40px] px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span>E-Mail antworten</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenReceipt(ticket)}
                    className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-xs sm:text-sm font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-accent shrink-0" />
                    <span>Beleg</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEditIds((prev) => ({ ...prev, [ticket.id]: !prev[ticket.id] }))
                    }
                    aria-expanded={isEditOpen}
                    className={`sm:ml-auto min-h-[40px] px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                      isEditOpen || isDirty
                        ? "border-accent bg-accent text-white"
                        : "border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 text-ink-muted hover:text-primary dark:hover:text-white"
                    }`}
                  >
                    <span>{isEditOpen ? "Fertig" : "Bearbeiten"}</span>
                    {isEditOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
