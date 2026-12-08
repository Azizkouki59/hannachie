"use client";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Refrigerator,
  Trash2,
  X,
} from "lucide-react";
import {
  APPLIANCE_CATEGORIES,
  APPLIANCE_CONDITIONS,
  APPLIANCE_DESC_MAX,
  APPLIANCE_STATUS_META,
  APPLIANCE_TITLE_MAX,
  MAX_APPLIANCES,
  applianceImageUrl,
  formatPriceCents,
  isApplianceVisible,
  type ApplianceCondition,
  type ApplianceItem,
  type ApplianceStatus,
} from "@/lib/appliances";
import { findUnsafePartnerWording } from "@/lib/partners";
import { compressImageFileForUpload } from "@/lib/imageUpload";
import { publishAppliancesUpdated } from "@/lib/usePartners";

interface Props {
  token: string | null;
  onToast: (message: string, kind?: "success" | "error" | "info") => void;
}

type Draft = {
  title: string;
  brand: string;
  category: string;
  modelNumber: string;
  condition: ApplianceCondition;
  warrantyMonths: string;
  energyClass: string;
  price: string;
  status: ApplianceStatus;
  description: string;
  image: string | null | undefined;
};

const EMPTY_DRAFT: Draft = {
  title: "",
  brand: "",
  category: "Waschmaschine",
  modelNumber: "",
  condition: "gebraucht",
  warrantyMonths: "12",
  energyClass: "",
  price: "",
  status: "verfuegbar",
  description: "",
  image: undefined,
};

function draftFromItem(a: ApplianceItem): Draft {
  return {
    title: a.title,
    brand: a.brand,
    category: a.category,
    modelNumber: a.modelNumber,
    condition: a.condition,
    warrantyMonths: String(a.warrantyMonths),
    energyClass: a.energyClass,
    price: a.priceCents === null ? "" : (a.priceCents / 100).toFixed(2).replace(".", ","),
    status: a.status,
    description: a.description,
    image: undefined,
  };
}

const inputCls =
  "w-full min-h-[44px] rounded-xl border border-primary/[0.12] dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-primary dark:text-white placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/40";
const labelCls = "block text-xs font-semibold text-ink-muted mb-1";

export default function AdminAppliances({ token, onToast }: Props) {
  const [items, setItems] = useState<ApplianceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ApplianceItem | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const request = async (method: string, path: string, body?: unknown) => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(path, {
      method,
      credentials: "include",
      cache: "no-store",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as
      | { ok?: boolean; error?: string; appliances?: ApplianceItem[]; appliance?: ApplianceItem }
      | null;
    if (!res.ok || !data?.ok) throw new Error(data?.error || "Speichern fehlgeschlagen.");
    return data;
  };

  useEffect(() => {
    let alive = true;
    request("GET", "/api/admin/appliances")
      .then((d) => alive && setItems(d.appliances ?? []))
      .catch((e: Error) => alive && onToast(e.message, "error"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const openNew = () => {
    if (items.length >= MAX_APPLIANCES) {
      onToast(`Maximal ${MAX_APPLIANCES} Geräte. Bitte verkaufte Einträge löschen.`, "error");
      return;
    }
    setEditing("new");
    setDraft(EMPTY_DRAFT);
    setImagePreview(null);
  };

  const openEdit = (a: ApplianceItem) => {
    setEditing(a);
    setDraft(draftFromItem(a));
    setImagePreview(applianceImageUrl(a));
  };

  const closeEditor = () => {
    setEditing(null);
    setImagePreview(null);
  };

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      let result = await compressImageFileForUpload(file, { maxEdge: 900, quality: 0.78 });
      if (result.dataUrl.length > 440_000) {
        result = await compressImageFileForUpload(file, { maxEdge: 640, quality: 0.7 });
      }
      setDraft((d) => ({ ...d, image: result.dataUrl }));
      setImagePreview(result.dataUrl);
    } catch {
      onToast("Foto konnte nicht gelesen werden.", "error");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = async () => {
    if (draft.title.trim().length < 2) {
      onToast("Bitte eine Gerätebezeichnung eingeben.", "error");
      return;
    }
    const unsafe = findUnsafePartnerWording(
      `${draft.title} ${draft.brand} ${draft.modelNumber} ${draft.description}`
    );
    if (unsafe) {
      onToast(`„${unsafe}“ darf rechtlich nicht verwendet werden.`, "error");
      return;
    }

    setSaving(true);
    const payload: Record<string, unknown> = {
      title: draft.title,
      brand: draft.brand,
      category: draft.category,
      modelNumber: draft.modelNumber,
      condition: draft.condition,
      warrantyMonths: Number(draft.warrantyMonths) || 0,
      energyClass: draft.energyClass,
      price: draft.price,
      status: draft.status,
      description: draft.description,
    };
    if (draft.image !== undefined) payload.image = draft.image;

    try {
      if (editing === "new") {
        const d = await request("POST", "/api/admin/appliances", payload);
        if (d.appliance) setItems((prev) => [d.appliance as ApplianceItem, ...prev]);
        publishAppliancesUpdated();
        onToast(
          draft.status !== "verkauft"
            ? "Markengerät ist jetzt auf der Website."
            : "Markengerät gespeichert (ausgeblendet).",
          "success"
        );
      } else if (editing) {
        const d = await request("PATCH", `/api/admin/appliances/${editing.id}`, payload);
        if (d.appliance) {
          setItems((prev) => prev.map((x) => (x.id === editing.id ? (d.appliance as ApplianceItem) : x)));
        }
        publishAppliancesUpdated();
        onToast("Änderungen gespeichert.", "success");
      }
      closeEditor();
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (a: ApplianceItem, status: ApplianceStatus) => {
    if (a.status === status) return;
    setBusyId(a.id);
    try {
      const d = await request("PATCH", `/api/admin/appliances/${a.id}`, { status });
      if (d.appliance) {
        setItems((prev) => prev.map((x) => (x.id === a.id ? (d.appliance as ApplianceItem) : x)));
      }
      publishAppliancesUpdated();
      onToast(
        status === "verkauft"
          ? "Als verkauft markiert – auf Website ausgeblendet."
          : `Status auf „${APPLIANCE_STATUS_META[status].label}“ geändert.`,
        "info"
      );
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (a: ApplianceItem) => {
    setBusyId(a.id);
    try {
      await request("DELETE", `/api/admin/appliances/${a.id}`);
      setItems((prev) => prev.filter((x) => x.id !== a.id));
      publishAppliancesUpdated();
      onToast("Markengerät gelöscht.", "success");
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  const visibleCount = items.filter(isApplianceVisible).length;
  const draftUnsafe = findUnsafePartnerWording(
    `${draft.title} ${draft.brand} ${draft.modelNumber} ${draft.description}`
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Lade Markengeräte …
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-24 md:pb-0" data-testid="admin-appliances">
      <section className="rounded-[24px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent dark:bg-accent/20 dark:text-accent-light">
              <Refrigerator size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-primary dark:text-white">
                Markengeräte auf der Website
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                {visibleCount > 0
                  ? `${visibleCount} Gerät${visibleCount === 1 ? "" : "e"} sichtbar. Geräte mit Status „Verkauft“ werden automatisch ausgeblendet.`
                  : "Zurzeit keine Geräte eingestellt – der Bereich ist auf der Website ausgeblendet."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openNew}
            data-testid="appliances-add-btn"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-4 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus size={16} aria-hidden="true" /> Gerät hinzufügen
          </button>
        </header>

        {items.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-primary/15 dark:border-white/15 px-5 py-10 text-center text-sm text-ink-muted">
            Noch keine Markengeräte eingetragen. Tippen Sie auf „Gerät hinzufügen“ – mit Foto, Preis und Garantie.
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-primary/[0.06] dark:divide-white/10">
            {items.map((a) => {
              const img = applianceImageUrl(a);
              const visible = isApplianceVisible(a);
              const busy = busyId === a.id;
              return (
                <li key={a.id} className="flex flex-wrap items-center gap-3 py-3.5" data-testid="appliance-row">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface dark:bg-slate-800 flex items-center justify-center">
                    {img ? (
                      <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <Refrigerator size={20} className="text-ink-muted" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-primary dark:text-white">{a.title}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {[a.brand, a.category, a.modelNumber, a.energyClass && `EEK ${a.energyClass}`]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-primary dark:text-white tabular-nums">
                        {formatPriceCents(a.priceCents)}
                      </span>
                      {a.warrantyMonths > 0 && (
                        <span className="text-ink-muted">{a.warrantyMonths} Mon. Garantie</span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                          a.status === "verfuegbar"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : a.status === "reserviert"
                              ? "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {visible ? <Eye size={12} aria-hidden="true" /> : <EyeOff size={12} aria-hidden="true" />}
                        {APPLIANCE_STATUS_META[a.status].publicLabel}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="inline-flex rounded-full border border-primary/[0.1] dark:border-white/15 bg-surface dark:bg-slate-950 p-0.5">
                      {(["verfuegbar", "reserviert", "verkauft"] as ApplianceStatus[]).map((st) => {
                        const active = a.status === st;
                        const label = st === "verfuegbar" ? "Frei" : st === "reserviert" ? "Reserviert" : "Verkauft";
                        return (
                          <button
                            key={st}
                            type="button"
                            disabled={busy}
                            onClick={() => void setStatus(a, st)}
                            className={`h-8 rounded-full px-2.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? st === "verfuegbar"
                                  ? "bg-emerald-600 text-white"
                                  : st === "reserviert"
                                    ? "bg-amber-500 text-white"
                                    : "bg-slate-700 text-white"
                                : "text-ink-muted hover:text-primary dark:hover:text-white"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      aria-label={`${a.title} bearbeiten`}
                      onClick={() => openEdit(a)}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-primary/[0.1] dark:border-white/15 px-3 text-xs font-semibold text-primary dark:text-white hover:bg-surface dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>Bearbeiten</span>
                    </button>

                    {confirmDeleteId === a.id ? (
                      <div className="inline-flex h-9 items-center gap-1 rounded-full border border-red-200 dark:border-red-500/35 bg-red-50 dark:bg-red-950/30 px-2.5 text-xs">
                        <span className="font-semibold text-red-700 dark:text-red-300">Löschen?</span>
                        <button
                          type="button"
                          onClick={() => void remove(a)}
                          disabled={busy}
                          className="rounded-full bg-red-600 px-2.5 py-0.5 font-semibold text-white cursor-pointer"
                        >
                          Ja
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 text-ink-muted cursor-pointer"
                        >
                          Nein
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`${a.title} löschen`}
                        onClick={() => setConfirmDeleteId(a.id)}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-red-200/80 dark:border-red-500/25 px-3 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        <span>Löschen</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing === "new" ? "Markengerät hinzufügen" : "Markengerät bearbeiten"}
          onClick={(e) => e.target === e.currentTarget && !saving && closeEditor()}
        >
          <div className="max-h-[92vh] w-full sm:max-w-lg overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-primary dark:text-white">
                {editing === "new" ? "Markengerät hinzufügen" : "Markengerät bearbeiten"}
              </h3>
              <button
                type="button"
                aria-label="Schließen"
                onClick={closeEditor}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              className="mt-4 space-y-3.5"
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <div className="flex items-center gap-3">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-surface dark:bg-slate-800 flex items-center justify-center">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Vorschau" className="h-full w-full object-cover" />
                  ) : (
                    <Camera size={22} className="text-ink-muted" aria-hidden="true" />
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-primary/[0.12] dark:border-white/15 px-3.5 text-sm font-semibold text-primary dark:text-white cursor-pointer hover:bg-surface dark:hover:bg-slate-800">
                    <Camera size={15} aria-hidden="true" />
                    {imagePreview ? "Foto ändern" : "Foto hinzufügen"}
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      data-testid="appliances-image-input"
                      onChange={(e) => void pickImage(e.target.files?.[0])}
                    />
                  </label>
                  {imagePreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((d) => ({ ...d, image: editing === "new" ? undefined : null }));
                        setImagePreview(null);
                      }}
                      className="min-h-[40px] rounded-full px-3 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      Foto entfernen
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className={labelCls} htmlFor="app-title">Bezeichnung *</label>
                <input
                  id="app-title"
                  className={inputCls}
                  maxLength={APPLIANCE_TITLE_MAX}
                  required
                  placeholder="z. B. Miele W1 Waschmaschine 8 kg"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="app-brand">Marke</label>
                  <input
                    id="app-brand"
                    className={inputCls}
                    maxLength={40}
                    placeholder="z. B. Miele"
                    list="app-brand-list"
                    value={draft.brand}
                    onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                  />
                  <datalist id="app-brand-list">
                    {["Miele", "Bosch", "Siemens", "AEG", "Bauknecht", "Liebherr", "Neff", "Constructa", "Samsung", "LG"].map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className={labelCls} htmlFor="app-cat">Kategorie</label>
                  <select
                    id="app-cat"
                    className={inputCls}
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  >
                    {APPLIANCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="app-model">Modell / E-Nr. (optional)</label>
                  <input
                    id="app-model"
                    className={inputCls}
                    maxLength={40}
                    placeholder="z. B. WDB030WCS"
                    value={draft.modelNumber}
                    onChange={(e) => setDraft({ ...draft, modelNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="app-eek">Energieklasse (optional)</label>
                  <input
                    id="app-eek"
                    className={inputCls}
                    maxLength={12}
                    placeholder="z. B. A oder A+++"
                    value={draft.energyClass}
                    onChange={(e) => setDraft({ ...draft, energyClass: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="app-cond">Zustand</label>
                  <select
                    id="app-cond"
                    className={inputCls}
                    value={draft.condition}
                    onChange={(e) => setDraft({ ...draft, condition: e.target.value as ApplianceCondition })}
                  >
                    {APPLIANCE_CONDITIONS.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls} htmlFor="app-warranty">Verkäufergarantie</label>
                  <select
                    id="app-warranty"
                    className={inputCls}
                    value={draft.warrantyMonths}
                    onChange={(e) => setDraft({ ...draft, warrantyMonths: e.target.value })}
                  >
                    <option value="12">12 Monate Garantie</option>
                    <option value="24">24 Monate Garantie</option>
                    <option value="6">6 Monate Garantie</option>
                    <option value="0">Ohne Garantie</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="app-price">Preis in € (leer = auf Anfrage)</label>
                  <input
                    id="app-price"
                    className={inputCls}
                    inputMode="decimal"
                    placeholder="z. B. 349,00"
                    value={draft.price}
                    onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="app-status">Status auf Website</label>
                  <select
                    id="app-status"
                    className={inputCls}
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as ApplianceStatus })}
                  >
                    <option value="verfuegbar">Sofort verfügbar</option>
                    <option value="reserviert">Reserviert</option>
                    <option value="verkauft">Verkauft (ausblenden)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className={labelCls} htmlFor="app-desc">Kurze Beschreibung (optional)</label>
                <textarea
                  id="app-desc"
                  className={`${inputCls} min-h-[80px]`}
                  maxLength={APPLIANCE_DESC_MAX}
                  placeholder="z. B. 1400 U/min, Schontrommel, Abholung nach Termin in Osnabrück."
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
                <p className="mt-1 text-right text-[11px] text-ink-muted tabular-nums">
                  {draft.description.length}/{APPLIANCE_DESC_MAX}
                </p>
              </div>

              {draftUnsafe && (
                <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                  „{draftUnsafe}“ darf rechtlich nicht verwendet werden.
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeEditor}
                  className="min-h-[46px] flex-1 rounded-full border border-primary/[0.12] dark:border-white/15 text-sm font-semibold text-primary dark:text-white cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={saving || Boolean(draftUnsafe)}
                  data-testid="appliances-save-btn"
                  className="min-h-[46px] flex-[2] inline-flex items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 size={15} className="animate-spin" />}
                  Speichern
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
