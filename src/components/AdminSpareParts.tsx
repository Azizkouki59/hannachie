"use client";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Eye,
  EyeOff,
  ImageOff,
  Loader2,
  Minus,
  Package,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  DESCRIPTION_MAX,
  MAX_PARTS,
  PART_CONDITIONS,
  PART_DEVICES,
  TITLE_MAX,
  formatPriceCents,
  isPartVisible,
  partImageUrl,
  type PartCondition,
  type SparePart,
} from "@/lib/spareParts";
import { compressImageFileForUpload } from "@/lib/imageUpload";
import { publishSparePartsUpdated } from "@/lib/usePartners";

interface Props {
  token: string | null;
  onToast: (message: string, kind?: "success" | "error" | "info") => void;
}

type Draft = {
  title: string;
  brand: string;
  partNumber: string;
  device: string;
  condition: PartCondition;
  price: string;
  quantity: string;
  description: string;
  /** undefined = unchanged, null = remove, string = new data URL */
  image: string | null | undefined;
};

const EMPTY_DRAFT: Draft = {
  title: "",
  brand: "",
  partNumber: "",
  device: "",
  condition: "original",
  price: "",
  quantity: "1",
  description: "",
  image: undefined,
};

function draftFromPart(p: SparePart): Draft {
  return {
    title: p.title,
    brand: p.brand,
    partNumber: p.partNumber,
    device: p.device,
    condition: p.condition,
    price: p.priceCents === null ? "" : (p.priceCents / 100).toFixed(2).replace(".", ","),
    quantity: String(p.quantity),
    description: p.description,
    image: undefined,
  };
}

const inputCls =
  "w-full min-h-[44px] rounded-xl border border-primary/[0.12] dark:border-white/15 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-primary dark:text-white placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/40";
const labelCls = "block text-xs font-semibold text-ink-muted mb-1";

export default function AdminSpareParts({ token, onToast }: Props) {
  const [parts, setParts] = useState<SparePart[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<SparePart | "new" | null>(null);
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
      | { ok?: boolean; error?: string; parts?: SparePart[]; part?: SparePart }
      | null;
    if (!res.ok || !data?.ok) throw new Error(data?.error || "Speichern fehlgeschlagen.");
    return data;
  };

  useEffect(() => {
    let alive = true;
    request("GET", "/api/admin/spare-parts")
      .then((d) => alive && setParts(d.parts ?? []))
      .catch((e: Error) => alive && onToast(e.message, "error"))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const openNew = () => {
    if (parts.length >= MAX_PARTS) {
      onToast(`Maximal ${MAX_PARTS} Ersatzteile. Bitte alte Einträge löschen.`, "error");
      return;
    }
    setEditing("new");
    setDraft(EMPTY_DRAFT);
    setImagePreview(null);
  };

  const openEdit = (p: SparePart) => {
    setEditing(p);
    setDraft(draftFromPart(p));
    setImagePreview(partImageUrl(p));
  };

  const closeEditor = () => {
    setEditing(null);
    setImagePreview(null);
  };

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      // Small edge keeps the stored data URL well below the server limit.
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
      onToast("Bitte eine Bezeichnung eingeben.", "error");
      return;
    }
    setSaving(true);
    const payload: Record<string, unknown> = {
      title: draft.title,
      brand: draft.brand,
      partNumber: draft.partNumber,
      device: draft.device,
      condition: draft.condition,
      price: draft.price,
      quantity: draft.quantity,
      description: draft.description,
    };
    if (draft.image !== undefined) payload.image = draft.image;
    try {
      if (editing === "new") {
        const d = await request("POST", "/api/admin/spare-parts", payload);
        if (d.part) setParts((prev) => [d.part as SparePart, ...prev]);
        publishSparePartsUpdated();
        onToast(
          Number(draft.quantity) > 0 ? "Ersatzteil ist jetzt auf der Website." : "Ersatzteil gespeichert (ausgeblendet).",
          "success"
        );
      } else if (editing) {
        const d = await request("PATCH", `/api/admin/spare-parts/${editing.id}`, payload);
        if (d.part) setParts((prev) => prev.map((p) => (p.id === editing.id ? (d.part as SparePart) : p)));
        publishSparePartsUpdated();
        onToast("Änderungen gespeichert.", "success");
      }
      closeEditor();
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  };

  const setQuantity = async (p: SparePart, quantity: number) => {
    if (quantity < 0 || quantity > 999) return;
    setBusyId(p.id);
    try {
      const d = await request("PATCH", `/api/admin/spare-parts/${p.id}`, { quantity });
      if (d.part) setParts((prev) => prev.map((x) => (x.id === p.id ? (d.part as SparePart) : x)));
      publishSparePartsUpdated();
      if (quantity === 0) onToast("Ausverkauft – auf der Website ausgeblendet.", "info");
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (p: SparePart) => {
    setBusyId(p.id);
    try {
      await request("DELETE", `/api/admin/spare-parts/${p.id}`);
      setParts((prev) => prev.filter((x) => x.id !== p.id));
      publishSparePartsUpdated();
      onToast("Ersatzteil gelöscht.", "success");
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  const visibleCount = parts.filter(isPartVisible).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Lade Ersatzteile …
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-24 md:pb-0" data-testid="admin-spare-parts">
      <section className="rounded-[24px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent dark:bg-accent/20 dark:text-accent-light">
              <Package size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-primary dark:text-white">
                Ersatzteile auf der Website
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                {visibleCount > 0
                  ? `${visibleCount} Teil${visibleCount === 1 ? "" : "e"} sichtbar. Teile mit Bestand 0 werden automatisch ausgeblendet.`
                  : "Zurzeit nichts sichtbar – der Bereich ist auf der Website ausgeblendet."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openNew}
            data-testid="parts-add-btn"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-4 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus size={16} aria-hidden="true" /> Teil hinzufügen
          </button>
        </header>

        {parts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-primary/15 dark:border-white/15 px-5 py-10 text-center text-sm text-ink-muted">
            Noch keine Ersatzteile eingetragen. Tippen Sie auf „Teil hinzufügen“ – mit Foto, Preis und Bestand.
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-primary/[0.06] dark:divide-white/10">
            {parts.map((p) => {
              const img = partImageUrl(p);
              const visible = isPartVisible(p);
              const busy = busyId === p.id;
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3" data-testid="parts-row">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface dark:bg-slate-800 flex items-center justify-center">
                    {img ? (
                      <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <ImageOff size={18} className="text-ink-muted" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-primary dark:text-white">{p.title}</p>
                    <p className="truncate text-xs text-ink-muted">
                      {[p.brand, p.device, p.partNumber && `Nr. ${p.partNumber}`].filter(Boolean).join(" · ") || "—"}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs">
                      <span className="font-semibold text-primary dark:text-white tabular-nums">
                        {formatPriceCents(p.priceCents)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ${
                          visible
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {visible ? <Eye size={12} aria-hidden="true" /> : <EyeOff size={12} aria-hidden="true" />}
                        {visible ? "Sichtbar" : "Ausverkauft"}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center rounded-full border border-primary/[0.12] dark:border-white/15">
                      <button
                        type="button"
                        aria-label="Bestand verringern"
                        disabled={busy || p.quantity === 0}
                        onClick={() => setQuantity(p, p.quantity - 1)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-primary dark:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="min-w-[2ch] text-center text-sm font-semibold tabular-nums text-primary dark:text-white" aria-label="Bestand">
                        {busy ? <Loader2 size={14} className="animate-spin inline" /> : p.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Bestand erhöhen"
                        disabled={busy}
                        onClick={() => setQuantity(p, p.quantity + 1)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-primary dark:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`${p.title} bearbeiten`}
                      onClick={() => openEdit(p)}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-primary/[0.1] dark:border-white/15 px-3 text-xs font-semibold text-primary dark:text-white hover:bg-surface dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span>Bearbeiten</span>
                    </button>
                    {confirmDeleteId === p.id ? (
                      <div className="inline-flex h-9 items-center gap-1 rounded-full border border-red-200 dark:border-red-500/35 bg-red-50 dark:bg-red-950/30 px-2.5 text-xs">
                        <span className="font-semibold text-red-700 dark:text-red-300">Löschen?</span>
                        <button
                          type="button"
                          onClick={() => remove(p)}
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
                        aria-label={`${p.title} löschen`}
                        onClick={() => setConfirmDeleteId(p.id)}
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
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing === "new" ? "Ersatzteil hinzufügen" : "Ersatzteil bearbeiten"}
          onClick={(e) => e.target === e.currentTarget && !saving && closeEditor()}
        >
          <div className="max-h-[92vh] w-full sm:max-w-lg overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-primary dark:text-white">
                {editing === "new" ? "Ersatzteil hinzufügen" : "Ersatzteil bearbeiten"}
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
                      data-testid="parts-image-input"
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
                <label className={labelCls} htmlFor="part-title">Bezeichnung *</label>
                <input
                  id="part-title"
                  className={inputCls}
                  maxLength={TITLE_MAX}
                  required
                  placeholder="z. B. Laugenpumpe"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="part-brand">Marke</label>
                  <input
                    id="part-brand"
                    className={inputCls}
                    maxLength={40}
                    placeholder="z. B. Bosch"
                    list="part-brand-list"
                    value={draft.brand}
                    onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                  />
                  <datalist id="part-brand-list">
                    {["Miele", "Bosch", "Siemens", "AEG", "Bauknecht", "Liebherr", "Neff", "Constructa", "Samsung", "LG"].map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className={labelCls} htmlFor="part-device">Gerät</label>
                  <select
                    id="part-device"
                    className={inputCls}
                    value={draft.device}
                    onChange={(e) => setDraft({ ...draft, device: e.target.value })}
                  >
                    <option value="">– bitte wählen –</option>
                    {PART_DEVICES.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="part-number">Teile-Nr. (optional)</label>
                  <input
                    id="part-number"
                    className={inputCls}
                    maxLength={40}
                    placeholder="z. B. 00145787"
                    value={draft.partNumber}
                    onChange={(e) => setDraft({ ...draft, partNumber: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="part-condition">Zustand</label>
                  <select
                    id="part-condition"
                    className={inputCls}
                    value={draft.condition}
                    onChange={(e) => setDraft({ ...draft, condition: e.target.value as PartCondition })}
                  >
                    {PART_CONDITIONS.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="part-price">Preis in € (leer = auf Anfrage)</label>
                  <input
                    id="part-price"
                    className={inputCls}
                    inputMode="decimal"
                    placeholder="z. B. 29,90"
                    value={draft.price}
                    onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="part-qty">Bestand (0 = ausblenden)</label>
                  <input
                    id="part-qty"
                    className={inputCls}
                    type="number"
                    min={0}
                    max={999}
                    inputMode="numeric"
                    value={draft.quantity}
                    onChange={(e) => setDraft({ ...draft, quantity: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls} htmlFor="part-desc">Kurze Beschreibung (optional)</label>
                <textarea
                  id="part-desc"
                  className={`${inputCls} min-h-[80px]`}
                  maxLength={DESCRIPTION_MAX}
                  placeholder="z. B. Passend für Serie 4 / 6, Originalverpackt."
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
                <p className="mt-1 text-right text-[11px] text-ink-muted tabular-nums">
                  {draft.description.length}/{DESCRIPTION_MAX}
                </p>
              </div>

              <p className="text-[11px] leading-relaxed text-ink-muted">
                Preise sind Endpreise inkl. MwSt. Bitte keine Reparatur- oder Handwerksbegriffe verwenden.
              </p>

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
                  disabled={saving}
                  data-testid="parts-save-btn"
                  className="min-h-[46px] flex-[2] inline-flex items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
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
