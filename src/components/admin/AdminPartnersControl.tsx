"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Handshake,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_PARTNERS_CONFIG,
  DEFAULT_PARTS_SHOP,
  MAX_PARTNERS,
  PARTNER_ROLES,
  findUnsafePartnerWording,
  partnerImageUrl,
  partnerInitials,
  type PartnerItem,
  type PartnersConfig,
  type PartsShopPartnerConfig,
} from "@/lib/partners";
import { compressImageFileForUpload } from "@/lib/imageUpload";
import { publishPartnersUpdated } from "@/lib/usePartners";

interface Props {
  token: string | null;
  onToast: (message: string, kind?: "success" | "error" | "info") => void;
}

interface PartnerDraft {
  name: string;
  role: string;
  description: string;
  url: string;
  phone: string;
  city: string;
  visible: boolean;
  image: string | null | undefined;
}

const EMPTY_PARTNER_DRAFT: PartnerDraft = {
  name: "",
  role: "Kooperation",
  description: "",
  url: "",
  phone: "",
  city: "",
  visible: true,
  image: undefined,
};

function draftFromPartner(p: PartnerItem): PartnerDraft {
  return {
    name: p.name,
    role: p.role,
    description: p.description,
    url: p.url,
    phone: p.phone,
    city: p.city,
    visible: p.visible,
    image: undefined,
  };
}

const inputCls =
  "w-full min-h-[44px] rounded-xl border border-primary/[0.12] dark:border-white/15 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-primary dark:text-white placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 focus:ring-accent/35";
const labelCls = "block text-xs font-semibold text-ink-muted mb-1";

export default function AdminPartnersControl({ token, onToast }: Props) {
  const [config, setConfig] = useState<PartnersConfig>(DEFAULT_PARTNERS_CONFIG);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  // Parts-shop draft
  const [shopDraft, setShopDraft] = useState<PartsShopPartnerConfig>(DEFAULT_PARTS_SHOP);
  const [savingShop, setSavingShop] = useState(false);

  // Partners list state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<PartnerItem | "new" | null>(null);
  const [draft, setDraft] = useState<PartnerDraft>(EMPTY_PARTNER_DRAFT);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [savingPartner, setSavingPartner] = useState(false);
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
      | { ok?: boolean; error?: string; config?: PartnersConfig }
      | null;
    if (!res.ok || !data?.ok || !data.config) {
      throw new Error(data?.error || "Speichern fehlgeschlagen.");
    }
    return data.config;
  };

  const load = () => {
    setLoading(true);
    setLoadError(false);
    return request("GET", "/api/admin/partners")
      .then((cfg) => {
        setConfig(cfg);
        setShopDraft(cfg.partsShop);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const applyNewConfig = (next: PartnersConfig) => {
    setConfig(next);
    setShopDraft(next.partsShop);
    publishPartnersUpdated(next);
  };

  const saveShop = async (patch?: Partial<PartsShopPartnerConfig>, reset = false) => {
    const nextShop: PartsShopPartnerConfig = { ...shopDraft, ...patch };
    if (!reset && nextShop.enabled) {
      const unsafe = findUnsafePartnerWording(`${nextShop.name} ${nextShop.note}`);
      if (unsafe) {
        onToast(`„${unsafe}“ darf hier nicht verwendet werden.`, "error");
        return;
      }
    }
    const payload = reset ? { reset: true } : nextShop;
    setSavingShop(true);
    try {
      const next = await request("PUT", "/api/admin/partners/shop", payload);
      applyNewConfig(next);
      onToast(
        reset
          ? "Standard-Partner-Shop wiederhergestellt"
          : next.partsShop.enabled
            ? "Ersatzteil-Partner-Shop gespeichert"
            : "Ersatzteil-Partner-Shop auf Website ausgeblendet",
        "success"
      );
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setSavingShop(false);
    }
  };

  const openNew = () => {
    if (config.partners.length >= MAX_PARTNERS) {
      onToast(`Maximal ${MAX_PARTNERS} Partner möglich.`, "error");
      return;
    }
    setEditing("new");
    setDraft(EMPTY_PARTNER_DRAFT);
    setImagePreview(null);
  };

  const openEdit = (p: PartnerItem) => {
    setEditing(p);
    setDraft(draftFromPartner(p));
    setImagePreview(partnerImageUrl(p));
  };

  const closeEditor = () => {
    setEditing(null);
    setImagePreview(null);
  };

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      let result = await compressImageFileForUpload(file, { maxEdge: 640, quality: 0.82 });
      if (result.dataUrl.length > 440_000) {
        result = await compressImageFileForUpload(file, { maxEdge: 420, quality: 0.72 });
      }
      setDraft((d) => ({ ...d, image: result.dataUrl }));
      setImagePreview(result.dataUrl);
    } catch {
      onToast("Logo konnte nicht gelesen werden.", "error");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const savePartner = async () => {
    if (draft.name.trim().length < 2) {
      onToast("Bitte einen Partnernamen eingeben.", "error");
      return;
    }
    const unsafe = findUnsafePartnerWording(
      `${draft.name} ${draft.role} ${draft.description} ${draft.city}`
    );
    if (unsafe) {
      onToast(`„${unsafe}“ darf rechtlich nicht verwendet werden.`, "error");
      return;
    }

    setSavingPartner(true);
    const payload: Record<string, unknown> = {
      name: draft.name,
      role: draft.role,
      description: draft.description,
      url: draft.url,
      phone: draft.phone,
      city: draft.city,
      visible: draft.visible,
    };
    if (draft.image !== undefined) payload.image = draft.image;

    try {
      const next =
        editing === "new"
          ? await request("POST", "/api/admin/partners", payload)
          : await request("PATCH", `/api/admin/partners/${(editing as PartnerItem).id}`, payload);
      applyNewConfig(next);
      onToast(editing === "new" ? "Partner hinzugefügt." : "Partner aktualisiert.", "success");
      closeEditor();
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setSavingPartner(false);
    }
  };

  const toggleVisible = async (p: PartnerItem) => {
    setBusyId(p.id);
    try {
      const next = await request("PATCH", `/api/admin/partners/${p.id}`, { visible: !p.visible });
      applyNewConfig(next);
      onToast(
        !p.visible ? `${p.name} ist jetzt auf der Website sichtbar.` : `${p.name} ausgeblendet.`,
        "info"
      );
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const movePartner = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= config.partners.length) return;
    const ids = config.partners.map((p) => p.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    setBusyId(moved);
    try {
      const next = await request("PUT", "/api/admin/partners/reorder", { ids });
      applyNewConfig(next);
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const removePartner = async (p: PartnerItem) => {
    setBusyId(p.id);
    try {
      const next = await request("DELETE", `/api/admin/partners/${p.id}`);
      applyNewConfig(next);
      onToast(`${p.name} gelöscht.`, "success");
    } catch (e) {
      onToast((e as Error).message, "error");
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Lade Partner …
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-ink-muted">
        <p className="text-sm font-semibold">Partner konnten nicht geladen werden.</p>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-white cursor-pointer"
        >
          <RotateCcw size={15} aria-hidden="true" /> Erneut versuchen
        </button>
      </div>
    );
  }

  const shopDirty =
    shopDraft.enabled !== config.partsShop.enabled ||
    shopDraft.name.trim() !== config.partsShop.name ||
    shopDraft.url.trim() !== config.partsShop.url ||
    shopDraft.note.trim() !== config.partsShop.note;
  const shopUnsafe = findUnsafePartnerWording(`${shopDraft.name} ${shopDraft.note}`);
  const draftUnsafe = findUnsafePartnerWording(
    `${draft.name} ${draft.role} ${draft.description} ${draft.city}`
  );
  const visiblePartnersCount = config.partners.filter((p) => p.visible).length;

  return (
    <div className="space-y-5" data-testid="admin-partners-control">
      {/* 1. Hauptpartner: Ersatzteil-Onlineshop */}
      <section className="rounded-[24px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,28,61,0.03)] space-y-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent dark:bg-accent/20 dark:text-accent-light">
              <ShoppingCart size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-primary dark:text-white">
                Partner-Shop für Ersatzteile
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                Link im Menü, auf der Startseite &amp; bei der Typenschild-Hilfe (Standard: Elektro Gundlach / euras).
              </p>
            </div>
          </div>
          <label className="inline-flex items-center gap-2.5 rounded-full border border-primary/[0.1] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 py-2 text-xs font-semibold text-primary dark:text-white cursor-pointer">
            <span>{shopDraft.enabled ? "Auf Website aktiv" : "Ausgeblendet"}</span>
            <input
              type="checkbox"
              checked={shopDraft.enabled}
              disabled={savingShop}
              onChange={(e) => {
                const enabled = e.target.checked;
                setShopDraft((prev) => ({ ...prev, enabled }));
                void saveShop({ enabled });
              }}
              className="h-4.5 w-4.5 accent-accent cursor-pointer"
            />
          </label>
        </header>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls} htmlFor="parts-shop-name">Name des Partners</label>
            <input
              id="parts-shop-name"
              className={inputCls}
              maxLength={80}
              value={shopDraft.name}
              onChange={(e) => setShopDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder="z. B. Elektro Gundlach / euras (Osnabrück)"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="parts-shop-url">Shop-Link (URL)</label>
            <div className="flex gap-2">
              <input
                id="parts-shop-url"
                className={inputCls}
                maxLength={300}
                value={shopDraft.url}
                onChange={(e) => setShopDraft((d) => ({ ...d, url: e.target.value }))}
                placeholder="https://..."
              />
              {shopDraft.url && (
                <a
                  href={shopDraft.url.startsWith("http") ? shopDraft.url : `https://${shopDraft.url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Link im neuen Tab testen"
                  className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-primary/[0.12] dark:border-white/15 text-primary dark:text-white hover:border-accent"
                >
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className={labelCls} htmlFor="parts-shop-note">Kurzer Hinweistext</label>
          <input
            id="parts-shop-note"
            className={inputCls}
            maxLength={180}
            value={shopDraft.note}
            onChange={(e) => setShopDraft((d) => ({ ...d, note: e.target.value }))}
            placeholder="Preise inkl. MwSt., zzgl. Versand."
          />
        </div>

        {shopUnsafe && (
          <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
            „{shopUnsafe}“ darf rechtlich nicht verwendet werden.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {shopDirty && (
            <button
              type="button"
              disabled={savingShop || Boolean(shopUnsafe)}
              onClick={() => void saveShop()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-5 text-xs sm:text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {savingShop ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
              Shop-Änderungen speichern
            </button>
          )}
          <button
            type="button"
            disabled={savingShop}
            onClick={() => void saveShop(undefined, true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-primary/[0.12] dark:border-white/15 px-4 text-xs font-semibold text-ink-muted hover:text-primary dark:hover:text-white cursor-pointer"
          >
            <RotateCcw size={13} aria-hidden="true" /> Standard wiederherstellen
          </button>
        </div>
      </section>

      {/* 2. Weitere Partner & Kooperationen */}
      <section className="rounded-[24px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent dark:bg-accent/20 dark:text-accent-light">
              <Handshake size={18} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-primary dark:text-white">
                Partner &amp; Kooperationen auf der Website
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                {visiblePartnersCount > 0
                  ? `${visiblePartnersCount} Partner auf der Startseite sichtbar.`
                  : "Noch kein zusätzlicher Partner sichtbar – der Bereich bleibt auf der Website ausgeblendet."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openNew}
            data-testid="partner-add-btn"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-4 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus size={16} aria-hidden="true" /> Partner hinzufügen
          </button>
        </header>

        {config.partners.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-primary/15 dark:border-white/15 px-5 py-8 text-center text-sm text-ink-muted">
            Hier können Sie beliebig viele Partner eintragen, ein- oder ausblenden und sortieren (z. B. Lieferpartner, Marken-Partner oder Großhandel).
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-primary/[0.06] dark:divide-white/10">
            {config.partners.map((p, index) => {
              const img = partnerImageUrl(p);
              const busy = busyId === p.id;
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3" data-testid="partner-row">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-800 flex items-center justify-center">
                    {img ? (
                      <img src={img} alt="" className="h-full w-full object-contain p-1" />
                    ) : (
                      <span className="text-xs font-bold text-accent dark:text-accent-light">
                        {partnerInitials(p.name)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-primary dark:text-white">{p.name}</p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          p.visible
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {p.visible ? <Eye size={11} /> : <EyeOff size={11} />}
                        {p.visible ? "Sichtbar" : "Ausgeblendet"}
                      </span>
                    </div>
                    <p className="truncate text-xs text-ink-muted">
                      {[p.role, p.city, p.url ? p.url.replace(/^https?:\/\//, "") : ""].filter(Boolean).join(" · ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy || index === 0}
                      onClick={() => void movePartner(index, -1)}
                      aria-label="Nach oben"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={busy || index === config.partners.length - 1}
                      onClick={() => void movePartner(index, 1)}
                      aria-label="Nach unten"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void toggleVisible(p)}
                      aria-label={p.visible ? `${p.name} ausblenden` : `${p.name} anzeigen`}
                      title={p.visible ? "Ausblenden" : "Auf Website zeigen"}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {busy ? <Loader2 size={14} className="animate-spin" /> : p.visible ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`${p.name} bearbeiten`}
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-primary/[0.1] dark:border-white/15 px-3 text-xs font-semibold text-primary dark:text-white hover:bg-surface dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil size={13} />
                      <span className="hidden sm:inline">Bearbeiten</span>
                    </button>
                    {confirmDeleteId === p.id ? (
                      <div className="inline-flex h-9 items-center gap-1 rounded-full border border-red-200 dark:border-red-500/35 bg-red-50 dark:bg-red-950/30 px-2.5 text-xs">
                        <span className="font-semibold text-red-700 dark:text-red-300">Löschen?</span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void removePartner(p)}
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
                        onClick={() => setConfirmDeleteId(p.id)}
                        aria-label={`${p.name} löschen`}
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
          aria-label={editing === "new" ? "Partner hinzufügen" : "Partner bearbeiten"}
          onClick={(e) => e.target === e.currentTarget && !savingPartner && closeEditor()}
        >
          <div className="max-h-[92vh] w-full sm:max-w-lg overflow-y-auto rounded-t-[24px] sm:rounded-[24px] bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-primary dark:text-white">
                {editing === "new" ? "Partner hinzufügen" : "Partner bearbeiten"}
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
                void savePartner();
              }}
            >
              <div className="flex items-center gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-800 flex items-center justify-center">
                  {imagePreview ? (
                    <img src={imagePreview} alt="Logo" className="h-full w-full object-contain p-1" />
                  ) : (
                    <span className="text-sm font-bold text-accent dark:text-accent-light">
                      {draft.name.trim() ? partnerInitials(draft.name) : <Camera size={20} className="text-ink-muted" />}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-primary/[0.12] dark:border-white/15 px-3.5 text-xs font-semibold text-primary dark:text-white cursor-pointer hover:bg-surface dark:hover:bg-slate-800">
                    <Camera size={14} aria-hidden="true" />
                    {imagePreview ? "Logo ändern" : "Logo (optional)"}
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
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
                      className="min-h-[38px] rounded-full px-3 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                    >
                      Entfernen
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className={labelCls} htmlFor="partner-name">Name *</label>
                <input
                  id="partner-name"
                  className={inputCls}
                  maxLength={80}
                  required
                  placeholder="z. B. Elektro Muster GmbH"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="partner-role">Bereich / Rolle</label>
                  <input
                    id="partner-role"
                    className={inputCls}
                    list="partner-roles-list"
                    maxLength={40}
                    value={draft.role}
                    onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  />
                  <datalist id="partner-roles-list">
                    {PARTNER_ROLES.map((r) => (
                      <option key={r} value={r} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className={labelCls} htmlFor="partner-city">Ort (optional)</label>
                  <input
                    id="partner-city"
                    className={inputCls}
                    maxLength={60}
                    placeholder="z. B. Osnabrück"
                    value={draft.city}
                    onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls} htmlFor="partner-url">Website-Link (optional)</label>
                  <input
                    id="partner-url"
                    className={inputCls}
                    maxLength={300}
                    placeholder="https://..."
                    value={draft.url}
                    onChange={(e) => setDraft({ ...draft, url: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="partner-phone">Telefon (optional)</label>
                  <input
                    id="partner-phone"
                    className={inputCls}
                    maxLength={30}
                    placeholder="z. B. 0541 123456"
                    value={draft.phone}
                    onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls} htmlFor="partner-desc">Kurze Beschreibung (optional)</label>
                <textarea
                  id="partner-desc"
                  className={`${inputCls} min-h-[76px]`}
                  maxLength={220}
                  placeholder="z. B. Schnelle Lieferung von Hausgeräten und Originalteilen in der Region."
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </div>

              <label className="flex items-center justify-between gap-3 rounded-xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950/60 px-3.5 py-2.5 cursor-pointer">
                <span className="text-sm font-semibold text-primary dark:text-white">
                  Sofort auf der Website anzeigen
                </span>
                <input
                  type="checkbox"
                  checked={draft.visible}
                  onChange={(e) => setDraft({ ...draft, visible: e.target.checked })}
                  className="h-4.5 w-4.5 accent-accent cursor-pointer"
                />
              </label>

              {draftUnsafe && (
                <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 px-3.5 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                  „{draftUnsafe}“ darf rechtlich nicht verwendet werden.
                </p>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeEditor}
                  className="min-h-[44px] flex-1 rounded-full border border-primary/[0.12] dark:border-white/15 text-sm font-semibold text-primary dark:text-white cursor-pointer"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  disabled={savingPartner || Boolean(draftUnsafe)}
                  data-testid="partner-save-btn"
                  className="min-h-[44px] flex-[2] inline-flex items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {savingPartner && <Loader2 size={15} className="animate-spin" />}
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
