"use client";
import React, { useState } from "react";
import {
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  ShoppingBag,
  X,
} from "lucide-react";
import { deviceTypes, osnabrueckServiceAreas, popularBrands } from "@/lib/repairRequest";
import {
  ADMIN_TIME_SLOTS,
  ADMIN_URGENCY_META,
  calculateTicketTotals,
  formatEuro,
  formatTicketDeviceLabel,
  hasCallablePhone,
  normalizeWorkflowStatus,
  type AdminRepairTicket,
  type AdminTimeSlot,
  type TicketCompletionOutcome,
} from "@/lib/adminTypes";

export interface OrderFormState {
  editingTicketId: string | null;
  name: string;
  phone: string;
  email: string;
  visitType: "home_visit" | "workshop";
  urgency: "normal" | "express" | "notfall";
  device: string;
  brand: string;
  model: string;
  problem: string;
  zip: string;
  streetAddress: string;
  scheduledDate: string;
  scheduledSlot: AdminTimeSlot;
  totalGross: string;
  technicianNotes: string;
  marketplaceItemId: string;
  marketplaceItemTitle: string;
}

export const EMPTY_ORDER_FORM: OrderFormState = {
  editingTicketId: null,
  name: "",
  phone: "",
  email: "",
  visitType: "workshop",
  urgency: "normal",
  device: "",
  brand: "",
  model: "",
  problem: "",
  zip: "49082 Osnabrück",
  streetAddress: "",
  scheduledDate: "",
  scheduledSlot: "Nach Vereinbarung",
  totalGross: "",
  technicianNotes: "",
  marketplaceItemId: "",
  marketplaceItemTitle: "",
};

export interface CatalogQuickOption {
  id: string;
  label: string;
  title: string;
  device: string;
  brand: string;
  model: string;
  priceStr: string;
}

const QUICK_DEVICE_CHIPS = [
  { label: "Waschmaschine", value: "Waschmaschine" },
  { label: "Geschirrspüler", value: "Geschirrspüler" },
  { label: "Kühlschrank", value: "Kühlschrank / Gefriergerät" },
  { label: "Backofen / Herd", value: "Backofen / Herd" },
  { label: "Trockner", value: "Wäschetrockner" },
] as const;

export interface CompletionModalState {
  ticket: AdminRepairTicket;
  outcome: TicketCompletionOutcome;
  workOrSaleSummary: string;
  hasCustomSummary: boolean;
  partsOrSerial: string;
  finalGrossInput: string;
  warrantyMonths: number;
  confirmedBy: string;
  updateWebsiteStock: boolean;
  openReceiptAfter: boolean;
}

export function OrderFormModal({
  isOpen,
  form,
  error,
  catalogItems = [],
  onChange,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  form: OrderFormState;
  error: string | null;
  catalogItems?: CatalogQuickOption[];
  onChange: (next: OrderFormState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const [showExtra, setShowExtra] = useState(() =>
    Boolean(
      form.scheduledDate ||
        form.visitType === "home_visit" ||
        form.urgency !== "normal" ||
        form.email
    )
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-primary-dark/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/12 rounded-t-[28px] sm:rounded-[28px] max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-primary/[0.08] dark:border-white/10 shrink-0 bg-white dark:bg-slate-900">
          <h2 className="text-lg font-bold text-primary dark:text-white tracking-tight truncate">
            {form.editingTicketId ? `Vorgang ${form.editingTicketId} bearbeiten` : "Neuer Vorgang"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto p-4 sm:p-5 space-y-4 flex-1">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300"
              >
                {error}
              </div>
            )}

            {!form.editingTicketId && catalogItems.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Aus Website-Bestand verknüpfen (optional)
                </label>
                <select
                  value={form.marketplaceItemId}
                  onChange={(e) => {
                    const picked = catalogItems.find((item) => item.id === e.target.value);
                    if (!picked) {
                      onChange({ ...form, marketplaceItemId: "", marketplaceItemTitle: "" });
                      return;
                    }
                    onChange({
                      ...form,
                      marketplaceItemId: picked.id,
                      marketplaceItemTitle: picked.title,
                      device: picked.device || form.device,
                      brand: picked.brand || form.brand,
                      model: picked.model || form.model,
                      totalGross: picked.priceStr || form.totalGross,
                      problem: form.problem || `Kauf / Reservierung: ${picked.title}`,
                    });
                  }}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-surface dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                >
                  <option value="">– Frei eingeben –</option>
                  {catalogItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Kundenname *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => onChange({ ...form, name: e.target.value })}
                  placeholder="z. B. Maria Meyer"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Telefon</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => onChange({ ...form, phone: e.target.value })}
                  placeholder="z. B. 0170 123456"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm font-mono text-ink focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Gerät *</label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {QUICK_DEVICE_CHIPS.map((chip) => {
                  const selected = form.device.trim().toLowerCase() === chip.value.toLowerCase();
                  return (
                    <button
                      key={chip.value}
                      type="button"
                      onClick={() => onChange({ ...form, device: chip.value })}
                      className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? "border-accent bg-accent text-white"
                          : "border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 text-ink-muted hover:text-primary dark:hover:text-white hover:border-accent/50"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                required
                list="admin-device-suggestions"
                value={form.device}
                onChange={(e) => onChange({ ...form, device: e.target.value })}
                placeholder="z. B. Bosch Waschmaschine oder Ersatzteil"
                className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink focus:outline-none focus:border-accent"
              />
              <datalist id="admin-device-suggestions">
                {deviceTypes.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Marke (optional)</label>
                <input
                  type="text"
                  list="admin-brand-suggestions"
                  value={form.brand}
                  onChange={(e) => onChange({ ...form, brand: e.target.value })}
                  placeholder="z. B. Miele, Bosch"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                />
                <datalist id="admin-brand-suggestions">
                  {popularBrands.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Modell / E-Nr. (optional)</label>
                <input
                  type="text"
                  value={form.model}
                  onChange={(e) => onChange({ ...form, model: e.target.value })}
                  placeholder="z. B. WAN28160 / W1"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm font-mono text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink mb-1">Anliegen / Gesuchtes Teil</label>
                <input
                  type="text"
                  value={form.problem}
                  onChange={(e) => onChange({ ...form, problem: e.target.value })}
                  placeholder="z. B. Laugenpumpe, Türdichtung oder Kaufinteresse"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Preis (€ optional)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.totalGross}
                  onChange={(e) => onChange({ ...form, totalGross: e.target.value })}
                  placeholder="z. B. 89"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm font-mono text-ink"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowExtra((p) => !p)}
              aria-expanded={showExtra}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-primary/15 dark:border-white/15 bg-background dark:bg-slate-950 hover:border-accent text-xs font-semibold text-ink flex items-center justify-between cursor-pointer"
            >
              <span>Termin, Lieferung, E-Mail &amp; Notiz</span>
              {showExtra ? <ChevronUp className="w-4 h-4 text-ink-muted" /> : <ChevronDown className="w-4 h-4 text-ink-muted" />}
            </button>

            {showExtra && (
              <div className="space-y-3.5 pt-1 border-t border-primary/10 dark:border-white/10">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">E-Mail (optional)</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => onChange({ ...form, email: e.target.value })}
                      placeholder="kunde@beispiel.de"
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Übergabe-Art</label>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15">
                      <button
                        type="button"
                        onClick={() => onChange({ ...form, visitType: "workshop" })}
                        className={`min-h-[36px] px-2 rounded-lg text-xs font-bold cursor-pointer ${
                          form.visitType === "workshop"
                            ? "bg-primary text-white dark:bg-white dark:text-slate-900"
                            : "text-ink-muted"
                        }`}
                      >
                        Abholung
                      </button>
                      <button
                        type="button"
                        onClick={() => onChange({ ...form, visitType: "home_visit" })}
                        className={`min-h-[36px] px-2 rounded-lg text-xs font-bold cursor-pointer ${
                          form.visitType === "home_visit"
                            ? "bg-primary text-white dark:bg-white dark:text-slate-900"
                            : "text-ink-muted"
                        }`}
                      >
                        Lieferung vor Ort
                      </button>
                    </div>
                  </div>
                </div>

                {form.visitType === "home_visit" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">PLZ / Ort</label>
                      <select
                        value={form.zip}
                        onChange={(e) => onChange({ ...form, zip: e.target.value })}
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                      >
                        {osnabrueckServiceAreas.map((area) => (
                          <option key={area.value} value={area.value}>{area.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">Straße &amp; Hausnr.</label>
                      <input
                        type="text"
                        value={form.streetAddress}
                        onChange={(e) => onChange({ ...form, streetAddress: e.target.value })}
                        placeholder="z. B. Iburger Straße 5"
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Termin-Datum</label>
                    <input
                      type="date"
                      value={form.scheduledDate}
                      onChange={(e) => onChange({ ...form, scheduledDate: e.target.value })}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm font-mono text-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Uhrzeit</label>
                    <select
                      value={form.scheduledSlot}
                      onChange={(e) => onChange({ ...form, scheduledSlot: e.target.value as AdminTimeSlot })}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                    >
                      {ADMIN_TIME_SLOTS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">Dringlichkeit</label>
                    <select
                      value={form.urgency}
                      onChange={(e) => onChange({ ...form, urgency: e.target.value as OrderFormState["urgency"] })}
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                    >
                      {(["normal", "express", "notfall"] as const).map((u) => (
                        <option key={u} value={u}>{ADMIN_URGENCY_META[u].label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1">Interne Notiz</label>
                  <input
                    type="text"
                    value={form.technicianNotes}
                    onChange={(e) => onChange({ ...form, technicianNotes: e.target.value })}
                    placeholder="z. B. Teil bestellt, Kunde holt ab"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="shrink-0 px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-5 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 text-xs font-semibold text-ink-muted hover:text-primary dark:hover:text-white cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="min-h-[42px] flex-1 sm:flex-none px-6 py-2 rounded-full bg-accent hover:bg-accent-hover text-white font-semibold text-sm cursor-pointer"
            >
              {form.editingTicketId ? "Änderungen speichern" : "Vorgang speichern"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CompletionModal({
  state,
  saving,
  buildTemplate,
  onChange,
  onClose,
  onSubmit,
}: {
  state: CompletionModalState | null;
  saving: boolean;
  buildTemplate: (t: AdminRepairTicket, outcome: TicketCompletionOutcome, warrantyMonths: number) => string;
  onChange: (next: CompletionModalState) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  if (!state) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vorgang abschließen"
      className="fixed inset-0 z-50 bg-primary-dark/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/12 rounded-t-[28px] sm:rounded-[28px] max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-primary/[0.08] dark:border-white/10 shrink-0">
          <h2 className="text-lg font-bold text-primary dark:text-white truncate">
            Abschluss ({state.ticket.id})
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-ink-muted hover:text-primary dark:hover:text-white cursor-pointer"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto p-4 sm:p-5 space-y-4 flex-1">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const nextW = state.warrantyMonths === 6 ? 12 : state.warrantyMonths;
                  onChange({
                    ...state,
                    outcome: "sold",
                    warrantyMonths: nextW,
                    workOrSaleSummary: state.hasCustomSummary
                      ? state.workOrSaleSummary
                      : buildTemplate(state.ticket, "sold", nextW),
                  });
                }}
                className={`min-h-[50px] flex items-center gap-2 px-4 py-3 rounded-2xl border text-sm font-bold cursor-pointer ${
                  state.outcome === "sold"
                    ? "border-accent bg-accent text-white shadow-sm"
                    : "border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-ink"
                }`}
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Verkauft</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextW = state.warrantyMonths === 12 ? 6 : state.warrantyMonths;
                  onChange({
                    ...state,
                    outcome: "repaired",
                    warrantyMonths: nextW,
                    workOrSaleSummary: state.hasCustomSummary
                      ? state.workOrSaleSummary
                      : buildTemplate(state.ticket, "repaired", nextW),
                  });
                }}
                className={`min-h-[50px] flex items-center gap-2 px-4 py-3 rounded-2xl border text-sm font-bold cursor-pointer ${
                  state.outcome === "repaired"
                    ? "border-emerald-600 bg-emerald-700 text-white shadow-sm"
                    : "border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-ink"
                }`}
              >
                <BadgeCheck className="w-4 h-4 shrink-0" />
                <span>Übergabe / Garantie</span>
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">Belegtext / Details *</label>
              <textarea
                rows={3}
                required
                value={state.workOrSaleSummary}
                onChange={(e) =>
                  onChange({ ...state, hasCustomSummary: true, workOrSaleSummary: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink focus:outline-none focus:border-accent"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">E-Nr. / Serien-Nr. / Teil</label>
                <input
                  type="text"
                  value={state.partsOrSerial}
                  onChange={(e) => onChange({ ...state, partsOrSerial: e.target.value })}
                  placeholder="z. B. WDB030WCS"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm font-mono text-ink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Endbetrag inkl. MwSt. (€)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={state.finalGrossInput}
                  onChange={(e) => onChange({ ...state, finalGrossInput: e.target.value })}
                  placeholder="z. B. 149"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm font-mono font-bold text-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Garantie</label>
                <select
                  value={state.warrantyMonths}
                  onChange={(e) => {
                    const nextW = Number(e.target.value) || 0;
                    onChange({
                      ...state,
                      warrantyMonths: nextW,
                      workOrSaleSummary: state.hasCustomSummary
                        ? state.workOrSaleSummary
                        : buildTemplate(state.ticket, state.outcome, nextW),
                    });
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                >
                  <option value={12}>12 Monate schriftliche Garantie</option>
                  <option value={24}>24 Monate Garantie / Gewährleistung</option>
                  <option value={6}>6 Monate Funktionsgarantie</option>
                  <option value={0}>Ohne gesonderte Garantie</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Bestätigt durch</label>
                <input
                  type="text"
                  value={state.confirmedBy}
                  onChange={(e) => onChange({ ...state, confirmedBy: e.target.value })}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-sm text-ink"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              {(state.ticket.marketplaceItemId?.startsWith("g-") ||
                state.ticket.marketplaceItemId?.startsWith("p-")) && (
                <label className="flex items-center justify-between gap-3 rounded-xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950 px-3.5 py-2.5 text-xs font-semibold text-primary dark:text-white cursor-pointer">
                  <span>
                    {state.ticket.marketplaceItemId.startsWith("g-")
                      ? "Markengerät auf der Website als „Verkauft“ ausblenden"
                      : "Ersatzteil-Bestand auf der Website um 1 reduzieren"}
                  </span>
                  <input
                    type="checkbox"
                    checked={state.updateWebsiteStock}
                    onChange={(e) => onChange({ ...state, updateWebsiteStock: e.target.checked })}
                    className="h-4 w-4 accent-accent cursor-pointer"
                  />
                </label>
              )}

              <label className="flex items-center justify-between gap-3 rounded-xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950 px-3.5 py-2.5 text-xs font-semibold text-primary dark:text-white cursor-pointer">
                <span>Nach dem Speichern direkt Beleg öffnen</span>
                <input
                  type="checkbox"
                  checked={state.openReceiptAfter}
                  onChange={(e) => onChange({ ...state, openReceiptAfter: e.target.checked })}
                  className="h-4 w-4 accent-accent cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div className="shrink-0 px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-5 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 text-xs font-semibold text-ink-muted cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={saving}
              data-testid="confirm-completion-save-btn"
              className="min-h-[42px] flex-1 sm:flex-none px-6 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <BadgeCheck className="w-4 h-4 shrink-0" />
              <span>{saving ? "Wird gespeichert…" : "Speichern & Abschließen"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CustomerHistoryModal({
  histTickets,
  resolveTicketWithDraft,
  onClose,
  onOpenReceipt,
  onFocusTicket,
}: {
  histTickets: AdminRepairTicket[] | null;
  resolveTicketWithDraft: (t: AdminRepairTicket) => AdminRepairTicket;
  onClose: () => void;
  onOpenReceipt: (t: AdminRepairTicket) => void;
  onFocusTicket: (id: string) => void;
}) {
  if (!histTickets || histTickets.length === 0) return null;
  const primary = histTickets[0];
  const contactLabel = [
    hasCallablePhone(primary.phone) ? primary.phone : "",
    primary.email?.trim() || "",
  ]
    .filter(Boolean)
    .join(" · ");
  const totalRevenue = histTickets.reduce((sum, item) => {
    const totals = calculateTicketTotals(resolveTicketWithDraft(item).invoiceItems || []);
    return sum + totals.grossTotal;
  }, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kundenakte"
      className="fixed inset-0 z-50 bg-primary-dark/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/12 rounded-t-[28px] sm:rounded-[28px] max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-primary/[0.08] dark:border-white/10 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-accent dark:text-accent-light">Kundenakte</div>
            <h2 className="text-lg font-bold text-primary dark:text-white mt-0.5 truncate">
              {primary.name} {contactLabel && <span className="font-mono text-sm font-normal text-ink-muted">· {contactLabel}</span>}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-ink-muted hover:text-primary dark:hover:text-white cursor-pointer"
            aria-label="Schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950 p-4 text-center">
            <div>
              <div className="text-[11px] font-semibold text-ink-muted">Vorgänge</div>
              <div className="text-lg font-mono font-extrabold text-primary dark:text-white tabular-nums">{histTickets.length}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-ink-muted">Erledigt</div>
              <div className="text-lg font-mono font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {histTickets.filter((t) => normalizeWorkflowStatus(t.status) === "completed").length}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-ink-muted">Umsatz</div>
              <div className="text-lg font-mono font-extrabold text-primary dark:text-white tabular-nums">
                {totalRevenue > 0 ? formatEuro(totalRevenue) : "—"}
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {histTickets.map((ht) => {
              const totals = calculateTicketTotals(resolveTicketWithDraft(ht).invoiceItems || []);
              return (
                <div key={ht.id} className="rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-primary dark:text-white">{ht.id} · {new Date(ht.createdAt).toLocaleDateString("de-DE")}</span>
                    <span className="font-bold text-primary dark:text-white tabular-nums">
                      {totals.grossTotal > 0 ? formatEuro(totals.grossTotal) : "—"}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-primary dark:text-white">
                    {formatTicketDeviceLabel(ht)} {ht.model ? `(${ht.model})` : ""}
                  </div>
                  <p className="text-xs text-ink-muted">{ht.completionDetails?.workOrSaleSummary || ht.problem}</p>
                  <div className="pt-1 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(ht)}
                      className="min-h-[36px] px-4 rounded-full bg-accent text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" /> Beleg
                    </button>
                    <button
                      type="button"
                      onClick={() => onFocusTicket(ht.id)}
                      className="min-h-[36px] px-4 rounded-full border border-primary/[0.12] dark:border-white/15 bg-white dark:bg-slate-900 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-accent" /> Öffnen
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
