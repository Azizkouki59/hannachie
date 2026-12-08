"use client";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Car,
  CheckCircle2,
  Clock,
  ExternalLink,
  Handshake,
  LayoutGrid,
  Loader2,
  Megaphone,
  Moon,
  Plane,
  Plus,
  RotateCcw,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import {
  ANNOUNCEMENT_MAX,
  BRAND_MAX,
  DEFAULT_BRANDS,
  DEFAULT_HOURS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_SITE_STATUS,
  HERO_SUBTITLE_MAX,
  HERO_TITLE_MAX,
  MAX_BRANDS,
  NOTE_MAX,
  QUOTE_TEXT_MAX,
  WEEK_ORDER,
  berlinParts,
  findBlockedWording,
  formatGermanDate,
  formatHoursSummary,
  normalizeSiteContent,
  normalizeSiteStatus,
  resolveLiveStatus,
  timeToMinutes,
  upcomingVacation,
  type LiveMode,
  type SiteContentConfig,
  type SiteStatus,
  type WeeklyHours,
} from "@/lib/siteStatus";
import { publishSiteStatus } from "@/lib/useSiteStatus";
import AdminPartnersControl from "@/components/admin/AdminPartnersControl";

interface Props {
  token: string | null;
  onToast: (message: string, kind?: "success" | "error" | "info") => void;
}

const MODES: Array<{ id: LiveMode; label: string; hint: string; icon: typeof Clock }> = [
  { id: "auto", label: "Automatisch", hint: "Nach Öffnungszeiten", icon: Clock },
  { id: "available", label: "Jetzt erreichbar", hint: "Heute, auch außerhalb der Zeiten", icon: Zap },
  { id: "away", label: "Unterwegs", hint: "Heute, mit Rückkehrzeit", icon: Car },
  { id: "closed", label: "Heute geschlossen", hint: "Morgen wieder automatisch", icon: Moon },
  { id: "vacation", label: "Urlaub", hint: "Bis zum gewählten Datum", icon: Plane },
];

const NOTE_PRESETS = ["Rückruf ab 15 Uhr", "Heute nur per WhatsApp", "Termine ab morgen wieder frei"];
const ANNOUNCEMENT_PRESETS = [
  "Neue ausgewählte Markengeräte eingetroffen, jetzt per WhatsApp anfragen.",
  "Ersatzteil gesucht? Foto vom Typenschild (E-Nr.) per WhatsApp senden.",
  "Zwischen den Feiertagen nur per WhatsApp erreichbar.",
];

const TONE_STYLES: Record<string, string> = {
  open: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
  away: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
  vacation: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
  closed: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

function Card({ title, icon: Icon, children, subtitle }: { title: string; subtitle?: string; icon: typeof Clock; children: React.ReactNode }) {
  return (
    <section className="rounded-[24px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
      <header className="mb-4 flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent dark:bg-accent/20 dark:text-accent-light">
          <Icon size={18} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-primary dark:text-white">{title}</h2>
          {subtitle && <p className="text-xs sm:text-sm text-ink-muted mt-0.5">{subtitle}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

const DAY_LONG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

const inputCls =
  "w-full min-h-[46px] rounded-xl border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 text-base text-ink focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors";
const chipCls =
  "min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-60";
const chipIdle =
  "border-primary/[0.1] dark:border-white/12 bg-surface dark:bg-slate-950/60 text-ink-muted hover:border-accent/40 hover:text-primary dark:hover:text-white";
const chipActive = "border-accent bg-accent/10 text-accent dark:text-accent-light";
const primaryBtn =
  "inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-50 transition-colors cursor-pointer";

function addMinutesToNow(min: number): string {
  const { minutes } = berlinParts();
  // Round up to the next quarter hour, stay within today.
  const t = Math.min(23 * 60 + 45, Math.ceil((minutes + min) / 15) * 15);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function savedAtLabel(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const d = new Date(t);
  const time = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
  const sameDay = berlinParts(d).date === berlinParts().date;
  return sameDay ? `heute ${time} Uhr` : `${d.toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" })} ${time} Uhr`;
}

function hoursEqual(a: WeeklyHours, b: WeeklyHours): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export default function AdminWebsiteControl({ token, onToast }: Props) {
  const [subTab, setSubTab] = useState<"status" | "partners" | "content">("status");
  const [saved, setSaved] = useState<SiteStatus>(DEFAULT_SITE_STATUS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [, setTick] = useState(0);

  // Section drafts (each section saves on its own, nothing else is sent along).
  const [note, setNote] = useState("");
  const [awayCustom, setAwayCustom] = useState("");
  const [vacFrom, setVacFrom] = useState("");
  const [vacUntil, setVacUntil] = useState("");
  const [showVacation, setShowVacation] = useState(false);
  const [annText, setAnnText] = useState("");
  const [annEnabled, setAnnEnabled] = useState(false);
  const [annUntil, setAnnUntil] = useState("");
  const [hours, setHours] = useState<WeeklyHours>(DEFAULT_HOURS);
  const [contentDraft, setContentDraft] = useState<SiteContentConfig>(DEFAULT_SITE_CONTENT);
  const [newBrandInput, setNewBrandInput] = useState("");

  const applyLoaded = (status: SiteStatus) => {
    const s = normalizeSiteStatus(status);
    setSaved(s);
    setNote(s.note);
    setVacFrom(s.vacationFrom);
    setVacUntil(s.vacationUntil);
    setShowVacation(s.mode === "vacation");
    setAnnText(s.announcement.text);
    setAnnEnabled(s.announcement.enabled);
    setAnnUntil(s.announcement.until);
    setHours(s.hours);
    setContentDraft(s.content);
  };

  const load = () => {
    setLoading(true);
    setLoadError(false);
    return fetch("/api/site-status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { ok?: boolean; status?: SiteStatus }) => {
        if (data?.ok && data.status) applyLoaded(data.status);
        else setLoadError(true);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void load();
    // Re-render every 30 s so expiring states ("bis 14:30") update in the preview.
    const id = window.setInterval(() => setTick((t) => t + 1), 30_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const today = berlinParts().date;
  const current = normalizeSiteStatus(saved);
  const live = resolveLiveStatus(current);
  const planned = upcomingVacation(current);
  const activeMode: LiveMode = current.mode;

  /** Sends the saved status plus only the given changes. */
  const save = async (patch: Partial<SiteStatus>, key: string, message: string): Promise<boolean> => {
    const next: SiteStatus = { ...normalizeSiteStatus(saved), ...patch };
    const textToCheck = [
      next.note,
      next.announcement.text,
      next.content.heroTitle,
      next.content.heroSubtitle,
      next.content.quoteText,
      next.content.brands.join(" "),
    ].join(" ");
    if (findBlockedWording(textToCheck)) {
      onToast("Bitte keine Reparatur-/Handwerks-Begriffe verwenden.", "error");
      return false;
    }
    setSaving(key);
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch("/api/admin/site-status", {
        method: "PUT",
        credentials: "include",
        headers,
        body: JSON.stringify(next),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; status?: SiteStatus; error?: string } | null;
      if (res.status === 401) {
        onToast("Sitzung abgelaufen. Bitte neu anmelden.", "error");
        return false;
      }
      if (!res.ok || !data?.ok || !data.status) {
        onToast(data?.error || "Speichern fehlgeschlagen.", "error");
        return false;
      }
      const s = normalizeSiteStatus(data.status);
      setSaved(s);
      publishSiteStatus(s);
      onToast(message, "success");
      return true;
    } catch {
      onToast("Keine Verbindung zum Server. Bitte erneut versuchen.", "error");
      return false;
    } finally {
      setSaving(null);
    }
  };

  const pickMode = (mode: LiveMode) => {
    if (mode === "vacation") {
      setShowVacation(true);
      if (!vacUntil || vacUntil < today) setVacUntil(addDaysIso(today, 7));
      return;
    }
    setShowVacation(false);
    const label = MODES.find((m) => m.id === mode)?.label;
    void save(
      { mode, untilTime: "", vacationFrom: "", vacationUntil: "" },
      `mode-${mode}`,
      mode === "auto" ? "Website folgt wieder den Öffnungszeiten" : `Website zeigt jetzt: ${label}`
    );
  };

  const setUntil = (untilTime: string) => {
    if (untilTime && timeToMinutes(untilTime) <= berlinParts().minutes) {
      onToast("Diese Uhrzeit ist heute schon vorbei.", "error");
      return;
    }
    void save(
      { untilTime },
      `until-${untilTime || "day"}`,
      untilTime ? `Gespeichert: bis ${untilTime} Uhr, danach automatisch` : "Gilt jetzt für den ganzen Tag"
    );
  };

  const saveVacation = () => {
    if (!vacUntil || vacUntil < today) {
      onToast("Bitte das Urlaubsende wählen (heute oder später).", "error");
      return;
    }
    const from = vacFrom && vacFrom > today ? vacFrom : "";
    if (from && from > vacUntil) {
      onToast("Der Urlaubsbeginn liegt nach dem Urlaubsende.", "error");
      return;
    }
    void save(
      { mode: "vacation", vacationFrom: from, vacationUntil: vacUntil, untilTime: "" },
      "vacation",
      from
        ? `Urlaub geplant: ${formatGermanDate(from)}–${formatGermanDate(vacUntil)}. Startet automatisch.`
        : `Urlaub bis ${formatGermanDate(vacUntil)} ist jetzt auf der Website`
    );
  };

  const noteBlocked = findBlockedWording(note);
  const annBlocked = findBlockedWording(annText);
  const dirtyNote = note.trim() !== current.note;
  const dirtyAnnouncement =
    annText.trim() !== current.announcement.text ||
    (annEnabled && annText.trim().length > 0) !== current.announcement.enabled ||
    annUntil !== current.announcement.until;
  const dirtyHours = !hoursEqual(hours, current.hours);
  const hoursInvalid = hours.some((d) => d && (!d.open || !d.close || timeToMinutes(d.close) <= timeToMinutes(d.open)));
  const busy = saving !== null;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Lade Website-Status …
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-center text-ink-muted">
        <p className="text-sm font-semibold">Website-Status konnte nicht geladen werden.</p>
        <button type="button" onClick={() => void load()} className={primaryBtn}>
          <RotateCcw size={16} aria-hidden="true" /> Erneut versuchen
        </button>
      </div>
    );
  }

  const showUntil = activeMode === "away" || activeMode === "available";
  const untilChoices = [
    { label: "30 Min.", value: addMinutesToNow(30) },
    { label: "1 Std.", value: addMinutesToNow(60) },
    { label: "2 Std.", value: addMinutesToNow(120) },
    { label: "3 Std.", value: addMinutesToNow(180) },
  ].filter((c, i, arr) => arr.findIndex((x) => x.value === c.value) === i && timeToMinutes(c.value) > berlinParts().minutes);

  const activeBrandsList =
    contentDraft.brands.length > 0
      ? contentDraft.brands
      : contentDraft.sections.showBrands
      ? DEFAULT_BRANDS
      : [];

  const handleAddBrand = () => {
    const clean = newBrandInput.trim().slice(0, BRAND_MAX);
    if (clean.length < 2) {
      onToast("Bitte mindestens 2 Zeichen für den Markennamen eingeben.", "info");
      return;
    }
    if (activeBrandsList.some((b) => b.toLowerCase() === clean.toLowerCase())) {
      setNewBrandInput("");
      return;
    }
    const nextBrands = [...activeBrandsList, clean].slice(0, MAX_BRANDS);
    setContentDraft((c) => ({
      ...c,
      brands: nextBrands,
      sections: { ...c.sections, showBrands: true },
    }));
    setNewBrandInput("");
  };

  const handleRemoveBrand = (brandToRemove: string) => {
    const nextBrands = activeBrandsList.filter((b) => b !== brandToRemove);
    setContentDraft((c) => ({
      ...c,
      brands: nextBrands,
      sections: { ...c.sections, showBrands: nextBrands.length > 0 },
    }));
  };

  const normalizedContentDraft = normalizeSiteContent(contentDraft);
  const contentBlocked = findBlockedWording(
    `${normalizedContentDraft.heroTitle} ${normalizedContentDraft.heroSubtitle} ${normalizedContentDraft.quoteText} ${normalizedContentDraft.brands.join(" ")}`
  );
  const dirtyContent = JSON.stringify(normalizedContentDraft) !== JSON.stringify(current.content);

  return (
    <div className="space-y-5 pb-24 md:pb-0">
      <div className="inline-grid grid-cols-3 gap-1 rounded-full border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-1 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
        <button
          type="button"
          onClick={() => setSubTab("status")}
          className={`min-h-[40px] rounded-full px-3 sm:px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            subTab === "status" ? "bg-accent text-white shadow-xs" : "text-ink-muted hover:text-primary dark:hover:text-white"
          }`}
        >
          <Zap size={14} aria-hidden="true" />
          <span>Status &amp; Zeiten</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab("partners")}
          data-testid="website-tab-partners-btn"
          className={`min-h-[40px] rounded-full px-3 sm:px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            subTab === "partners" ? "bg-accent text-white shadow-xs" : "text-ink-muted hover:text-primary dark:hover:text-white"
          }`}
        >
          <Handshake size={14} aria-hidden="true" />
          <span>Partner</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab("content")}
          className={`min-h-[40px] rounded-full px-3 sm:px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            subTab === "content" ? "bg-accent text-white shadow-xs" : "text-ink-muted hover:text-primary dark:hover:text-white"
          }`}
        >
          <LayoutGrid size={14} aria-hidden="true" />
          <span>Texte &amp; Kontakt</span>
        </button>
      </div>

      {subTab === "partners" ? (
        <AdminPartnersControl token={token} onToast={onToast} />
      ) : subTab === "content" ? (
        <div className="space-y-5">
          <Card
            title="Startseite, Kontakt & Bereiche"
            subtitle="Änderungen erscheinen direkt auf der Website. Leere Felder verwenden den Standardtext."
            icon={LayoutGrid}
          >
            <div className="space-y-4">
              <label className="block sm:max-w-md">
                <span className="mb-1 flex items-center justify-between text-xs font-semibold text-ink-muted">
                  <span>Telefonnummer auf Website (optional)</span>
                  {contentDraft.contactPhone && (
                    <button
                      type="button"
                      onClick={() => setContentDraft((c) => ({ ...c, contactPhone: "" }))}
                      className="text-accent hover:underline cursor-pointer"
                    >
                      Zurücksetzen
                    </button>
                  )}
                </span>
                <input
                  type="tel"
                  maxLength={32}
                  value={contentDraft.contactPhone}
                  onChange={(e) => setContentDraft((c) => ({ ...c, contactPhone: e.target.value }))}
                  placeholder="Standard: 0170 3493494"
                  className={inputCls}
                />
              </label>

              <label className="block">
                <span className="mb-1 flex justify-between text-xs font-semibold text-ink-muted">
                  <span>Startseite Hauptüberschrift (optional)</span>
                  <span className="flex items-center gap-2 tabular-nums">
                    {contentDraft.heroTitle && (
                      <button
                        type="button"
                        onClick={() => setContentDraft((c) => ({ ...c, heroTitle: "" }))}
                        className="text-accent hover:underline cursor-pointer"
                      >
                        Zurücksetzen
                      </button>
                    )}
                    <span>{contentDraft.heroTitle.length}/{HERO_TITLE_MAX}</span>
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={HERO_TITLE_MAX}
                  value={contentDraft.heroTitle}
                  onChange={(e) => setContentDraft((c) => ({ ...c, heroTitle: e.target.value }))}
                  placeholder="Standard: Ersatzteile und Hausgeräte aller Fabrikate."
                  className={inputCls}
                />
              </label>

              <label className="block">
                <span className="mb-1 flex justify-between text-xs font-semibold text-ink-muted">
                  <span>Startseite Untertitel (optional)</span>
                  <span className="flex items-center gap-2 tabular-nums">
                    {contentDraft.heroSubtitle && (
                      <button
                        type="button"
                        onClick={() => setContentDraft((c) => ({ ...c, heroSubtitle: "" }))}
                        className="text-accent hover:underline cursor-pointer"
                      >
                        Zurücksetzen
                      </button>
                    )}
                    <span>{contentDraft.heroSubtitle.length}/{HERO_SUBTITLE_MAX}</span>
                  </span>
                </span>
                <textarea
                  rows={2}
                  maxLength={HERO_SUBTITLE_MAX}
                  value={contentDraft.heroSubtitle}
                  onChange={(e) => setContentDraft((c) => ({ ...c, heroSubtitle: e.target.value }))}
                  placeholder="Standard: Seit 1990 in Osnabrück: Original-Ersatzteile nach Typenschild..."
                  className="w-full rounded-xl border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:border-accent"
                />
              </label>

              <label className="block">
                <span className="mb-1 flex justify-between text-xs font-semibold text-ink-muted">
                  <span>Zitat von Kamal Hannachi (optional)</span>
                  <span className="flex items-center gap-2 tabular-nums">
                    {contentDraft.quoteText && (
                      <button
                        type="button"
                        onClick={() => setContentDraft((c) => ({ ...c, quoteText: "" }))}
                        className="text-accent hover:underline cursor-pointer"
                      >
                        Zurücksetzen
                      </button>
                    )}
                    <span>{contentDraft.quoteText.length}/{QUOTE_TEXT_MAX}</span>
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={QUOTE_TEXT_MAX}
                  value={contentDraft.quoteText}
                  onChange={(e) => setContentDraft((c) => ({ ...c, quoteText: e.target.value }))}
                  placeholder="Standard: Wir verkaufen Ihnen nur das, was Sie auch wirklich brauchen."
                  className={inputCls}
                />
              </label>

              <div className="pt-2 border-t border-primary/[0.08] dark:border-white/10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-muted">
                    Marken auf der Startseite ({activeBrandsList.length})
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    {activeBrandsList.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setContentDraft((c) => ({
                            ...c,
                            brands: [],
                            sections: { ...c.sections, showBrands: false },
                          }))
                        }
                        className="font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        Alle löschen
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setContentDraft((c) => ({
                          ...c,
                          brands: [],
                          sections: { ...c.sections, showBrands: true },
                        }))
                      }
                      className="font-semibold text-accent hover:underline cursor-pointer"
                    >
                      Standard-Marken
                    </button>
                  </div>
                </div>

                {activeBrandsList.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {activeBrandsList.map((brand) => (
                      <span
                        key={brand}
                        className="inline-flex items-center gap-1 rounded-full border border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 pl-3 pr-1.5 py-1 text-xs font-semibold text-primary dark:text-white"
                      >
                        <span>{brand}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveBrand(brand)}
                          aria-label={`${brand} löschen`}
                          title={`${brand} löschen`}
                          className="h-5 w-5 inline-flex items-center justify-center rounded-full text-ink-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted">Keine Marken ausgewählt (Leiste ausgeblendet).</p>
                )}

                {activeBrandsList.length < MAX_BRANDS && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={BRAND_MAX}
                      value={newBrandInput}
                      onChange={(e) => setNewBrandInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddBrand();
                        }
                      }}
                      placeholder="Neue Marke hinzufügen, z. B. Smeg"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={handleAddBrand}
                      className="inline-flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-xl border border-primary/[0.12] dark:border-white/15 bg-white dark:bg-slate-900 px-4 text-xs sm:text-sm font-semibold text-primary dark:text-white hover:border-accent cursor-pointer"
                    >
                      <Plus size={15} aria-hidden="true" />
                      Hinzufügen
                    </button>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-primary/[0.08] dark:border-white/10">
                <p className="mb-2.5 text-xs font-semibold text-ink-muted">Sichtbare Bereiche auf der Startseite</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    { key: "showBrands" as const, label: "Marken-Leiste" },
                    { key: "showAppliancesShowcase" as const, label: "Markengeräte auf Lager" },
                    { key: "showPartsShowcase" as const, label: "Ersatzteile auf Lager" },
                    { key: "showPartners" as const, label: "Unsere Partner" },
                    { key: "showReviews" as const, label: "Google-Bewertungen" },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950/60 px-3.5 py-2.5 cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-primary dark:text-white">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={contentDraft.sections[item.key]}
                        onChange={(e) =>
                          setContentDraft((c) => ({
                            ...c,
                            sections: { ...c.sections, [item.key]: e.target.checked },
                          }))
                        }
                        className="h-4.5 w-4.5 accent-accent cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {contentBlocked && (
                <p role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
                  „{contentBlocked}“ ist rechtlich nicht erlaubt. Bitte neutral formulieren.
                </p>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy || !dirtyContent || Boolean(contentBlocked)}
                  onClick={() =>
                    void save(
                      { content: normalizedContentDraft },
                      "content",
                      "Website-Inhalte gespeichert"
                    )
                  }
                  className={primaryBtn}
                >
                  {saving === "content" ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  Änderungen speichern
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setContentDraft(DEFAULT_SITE_CONTENT);
                    setNewBrandInput("");
                    void save({ content: DEFAULT_SITE_CONTENT }, "content-reset", "Standardtexte wiederhergestellt");
                  }}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 px-5 text-sm font-semibold text-primary dark:text-white hover:border-accent/40 cursor-pointer"
                >
                  <RotateCcw size={14} /> Alles auf Standard
                </button>
              </div>
            </div>
          </Card>
        </div>
      ) : (
      <>
      {/* Live status */}
      <Card title="Live-Status auf der Website" subtitle="Ein Tipp, und die Website zeigt es sofort an: Hinweis-Leiste oben, Kontaktseite und Fußzeile." icon={Zap}>
        <div className={`mb-4 flex flex-col gap-1 rounded-2xl border px-4 py-3 text-sm font-semibold sm:flex-row sm:items-center sm:gap-2 ${TONE_STYLES[live.tone]}`} role="status" aria-live="polite">
          <span className="text-[11px] font-bold uppercase tracking-wide shrink-0">Kunden sehen jetzt:</span>
          <span className="min-w-0">
            {live.label}
            {live.note ? ` · ${live.note}` : ""}
          </span>
        </div>
        {planned && (
          <div className="-mt-2 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
            <span className="flex items-center gap-2">
              <Plane size={14} aria-hidden="true" /> Geplant: {planned.label}. Wird oben auf der Website angekündigt und startet automatisch.
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => pickMode("auto")}
              className="rounded-full bg-white/80 dark:bg-slate-900 px-3 py-1 text-red-600 dark:text-red-400 hover:bg-white cursor-pointer"
            >
              Urlaub löschen
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5" role="radiogroup" aria-label="Status wählen">
          {MODES.map((m) => {
            const active = m.id === "vacation" ? activeMode === "vacation" || showVacation : activeMode === m.id && !showVacation;
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={busy}
                onClick={() => pickMode(m.id)}
                className={`relative flex min-h-[78px] flex-col items-start justify-between gap-1 rounded-2xl border px-3.5 py-3 text-left transition-colors cursor-pointer disabled:cursor-wait ${
                  active
                    ? "border-accent bg-accent text-white shadow-sm"
                    : "border-primary/[0.08] bg-surface text-ink hover:border-accent/40 dark:border-white/10 dark:bg-slate-950/60 dark:hover:border-accent-light/40"
                } ${m.id === "auto" ? "col-span-2 sm:col-span-1" : ""}`}
              >
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  {saving === `mode-${m.id}` ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Icon size={15} className={active ? "text-white" : "text-accent dark:text-accent-light"} aria-hidden="true" />}
                  {m.label}
                </span>
                <span className={`text-[11px] leading-tight ${active ? "text-white/90" : "text-ink-muted"}`}>{m.hint}</span>
              </button>
            );
          })}
        </div>

        {/* End time for "Unterwegs" / "Jetzt erreichbar" */}
        {showUntil && !showVacation && (
          <div className="mt-4 rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950/60 p-3.5">
            <p className="mb-2.5 text-xs font-semibold text-primary dark:text-slate-200">
              {activeMode === "away" ? "Zurück gegen …" : "Erreichbar bis …"}
              <span className="ml-1 font-normal text-ink-muted">danach schaltet die Website automatisch zurück</span>
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" disabled={busy} onClick={() => setUntil("")} className={`${chipCls} ${!current.untilTime ? chipActive : chipIdle}`}>
                Ganzer Tag
              </button>
              {untilChoices.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  disabled={busy}
                  onClick={() => setUntil(c.value)}
                  className={`${chipCls} ${current.untilTime === c.value ? chipActive : chipIdle}`}
                >
                  {c.label} <span className="opacity-70">({c.value})</span>
                </button>
              ))}
              <span className="flex items-center gap-1.5">
                <input
                  type="time"
                  step={900}
                  value={awayCustom}
                  onChange={(e) => setAwayCustom(e.target.value)}
                  aria-label="Eigene Uhrzeit"
                  className="min-h-[38px] rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-950 px-3 text-sm text-ink focus:outline-none focus:border-accent"
                />
                <button type="button" disabled={busy || !awayCustom} onClick={() => setUntil(awayCustom)} className={`${chipCls} ${chipIdle}`}>
                  Übernehmen
                </button>
              </span>
              {saving?.startsWith("until-") && <Loader2 size={15} className="animate-spin text-accent" aria-hidden="true" />}
            </div>
            {current.untilTime && (
              <p className="mt-2 text-[11px] font-semibold text-accent dark:text-accent-light">Aktiv bis {current.untilTime} Uhr</p>
            )}
          </div>
        )}

        {/* Vacation */}
        {showVacation && (
          <div className="mt-4 rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950/60 p-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-primary dark:text-slate-200">Urlaub ab (leer = ab sofort)</span>
                <input type="date" min={today} value={vacFrom} onChange={(e) => setVacFrom(e.target.value)} className={inputCls} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-primary dark:text-slate-200">Urlaub bis einschließlich</span>
                <input type="date" min={vacFrom && vacFrom > today ? vacFrom : today} value={vacUntil} onChange={(e) => setVacUntil(e.target.value)} className={inputCls} />
              </label>
            </div>
            <p className="mt-2 text-[11px] text-ink-muted">
              Mit Startdatum wird der Urlaub vorher oben auf der Website angekündigt und beginnt dann von selbst. Nach dem letzten Tag schaltet die Website automatisch zurück.
            </p>
            <div className="mt-3 flex flex-col sm:flex-row gap-2">
              <button type="button" disabled={busy || !vacUntil} onClick={saveVacation} className={primaryBtn}>
                {saving === "vacation" ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
                {vacFrom && vacFrom > today ? "Urlaub planen" : "Urlaub jetzt starten"}
              </button>
              {(activeMode === "vacation" || Boolean(planned)) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => pickMode("auto")}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-red-200 dark:border-red-500/30 bg-white dark:bg-slate-900 px-5 text-sm font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Urlaub löschen
                </button>
              )}
            </div>
          </div>
        )}

        {/* Note */}
        <label className="mt-4 block">
          <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-primary dark:text-slate-200">
            Kurze Notiz zum Status (optional)
            <span className="font-normal text-ink-muted tabular-nums">{note.length}/{NOTE_MAX}</span>
          </span>
          <input type="text" maxLength={NOTE_MAX} value={note} placeholder="z. B. Rückruf ab 15 Uhr" onChange={(e) => setNote(e.target.value)} className={inputCls} />
        </label>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {NOTE_PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setNote(p)} className={`${chipCls} ${note === p ? chipActive : chipIdle}`}>
              {p}
            </button>
          ))}
          {current.note && (
            <button type="button" disabled={busy} onClick={() => { setNote(""); void save({ note: "" }, "note", "Notiz entfernt"); }} className={`${chipCls} ${chipIdle}`}>
              Notiz entfernen
            </button>
          )}
        </div>
        {noteBlocked && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
            „{noteBlocked}“ ist nicht erlaubt. Bitte z. B. „Ersatzteile“, „Beratung“ oder „Markengeräte“ schreiben.
          </p>
        )}
        {dirtyNote && (
          <button type="button" disabled={busy || Boolean(noteBlocked)} onClick={() => void save({ note: note.trim() }, "note", "Notiz ist jetzt auf der Website")} className={`mt-4 ${primaryBtn}`}>
            {saving === "note" ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
            Notiz speichern
          </button>
        )}
        {current.updatedAt && (
          <p className="mt-4 flex items-center gap-1.5 text-[11px] text-ink-muted">
            <CheckCircle2 size={12} className="text-emerald-600" aria-hidden="true" /> Zuletzt gespeichert {savedAtLabel(current.updatedAt)} · Besucher sehen Änderungen innerhalb von ca. 1 Minute, ohne neu zu laden.
          </p>
        )}
      </Card>

      {/* Announcement */}
      <Card title="Hinweis-Leiste oben auf der Website" subtitle="Für Neuigkeiten, Feiertage oder neue Ware (max. 120 Zeichen)." icon={Megaphone}>
        <label className="flex items-center justify-between gap-3 rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950/60 px-4 py-3 cursor-pointer">
          <span className="text-sm font-semibold text-primary dark:text-white">
            Hinweis anzeigen
            {current.announcement.enabled && <span className="ml-2 rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Live</span>}
          </span>
          <input type="checkbox" checked={annEnabled} onChange={(e) => setAnnEnabled(e.target.checked)} className="h-5 w-5 accent-accent cursor-pointer" />
        </label>
        <label className="mt-3.5 block">
          <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-primary dark:text-slate-200">
            Text
            <span className="font-normal text-ink-muted tabular-nums">{annText.length}/{ANNOUNCEMENT_MAX}</span>
          </span>
          <textarea
            rows={2}
            maxLength={ANNOUNCEMENT_MAX}
            value={annText}
            placeholder="z. B. Neue ausgewählte Markengeräte eingetroffen"
            onChange={(e) => setAnnText(e.target.value)}
            className="w-full rounded-xl border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 py-2.5 text-base text-ink focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
          />
        </label>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {ANNOUNCEMENT_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setAnnText(p);
                setAnnEnabled(true);
              }}
              className={`${chipCls} max-w-full truncate ${annText === p ? chipActive : chipIdle}`}
            >
              {p}
            </button>
          ))}
        </div>
        <label className="mt-3.5 block sm:max-w-xs">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-primary dark:text-slate-200">
            <CalendarDays size={13} aria-hidden="true" /> Automatisch ausblenden nach (optional)
          </span>
          <input type="date" min={today} value={annUntil} onChange={(e) => setAnnUntil(e.target.value)} className={inputCls} />
        </label>
        {annBlocked && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
            „{annBlocked}“ ist nicht erlaubt (keine Werbung für Reparatur/Handwerk). Bitte z. B. „Ersatzteile“, „Beratung“ oder „Markengeräte“ schreiben.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !dirtyAnnouncement || Boolean(annBlocked) || (annEnabled && !annText.trim())}
            onClick={() => {
              const enabled = annEnabled && annText.trim().length > 0;
              void save(
                { announcement: { enabled, text: annText.trim(), until: annUntil } },
                "announcement",
                enabled
                  ? `Hinweis ist jetzt auf der Website sichtbar${annUntil ? ` (bis ${formatGermanDate(annUntil)})` : ""}`
                  : "Hinweis ausgeblendet"
              );
            }}
            className={primaryBtn}
          >
            {saving === "announcement" ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
            Hinweis speichern
          </button>
          {(current.announcement.enabled || current.announcement.text || annText.trim()) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setAnnEnabled(false);
                setAnnText("");
                setAnnUntil("");
                void save(
                  { announcement: { enabled: false, text: "", until: "" } },
                  "announcement-clear",
                  "Hinweis gelöscht"
                );
              }}
              className="inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-red-200 dark:border-red-500/30 bg-white dark:bg-slate-900 px-5 text-sm font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
            >
              <Trash2 size={15} aria-hidden="true" />
              Hinweis löschen
            </button>
          )}
        </div>
      </Card>

      {/* Opening hours */}
      <Card title="Öffnungszeiten" subtitle="Steuern „Jetzt erreichbar“, die Anzeige auf Kontaktseite und Fußzeile sowie die Angaben für Google." icon={Clock}>
        <div className="divide-y divide-primary/[0.06] dark:divide-white/10 rounded-2xl border border-primary/[0.08] dark:border-white/10">
          {WEEK_ORDER.map((day) => {
            const d = hours[day];
            const open = Boolean(d);
            const bad = d && d.open && d.close && timeToMinutes(d.close) <= timeToMinutes(d.open);
            const update = (value: { open: string; close: string } | null) => {
              const next = [...hours];
              next[day] = value;
              setHours(next);
            };
            return (
              <div key={day} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-2.5">
                <label className="flex w-32 items-center gap-2 text-sm font-semibold text-primary dark:text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={open}
                    onChange={(e) => update(e.target.checked ? { open: "08:00", close: "18:00" } : null)}
                    className="h-4.5 w-4.5 accent-accent cursor-pointer"
                  />
                  {DAY_LONG[day]}
                </label>
                {d ? (
                  <span className="flex items-center gap-1.5">
                    <input
                      type="time"
                      step={900}
                      value={d.open}
                      aria-label={`${DAY_LONG[day]} von`}
                      onChange={(e) => update({ ...d, open: e.target.value })}
                      className="min-h-[40px] rounded-lg border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-2.5 text-sm text-ink focus:outline-none focus:border-accent"
                    />
                    <span className="text-ink-muted">–</span>
                    <input
                      type="time"
                      step={900}
                      value={d.close}
                      aria-label={`${DAY_LONG[day]} bis`}
                      onChange={(e) => update({ ...d, close: e.target.value })}
                      className={`min-h-[40px] rounded-lg border bg-surface dark:bg-slate-950 px-2.5 text-sm text-ink focus:outline-none focus:border-accent ${bad ? "border-red-400" : "border-primary/[0.12] dark:border-white/12"}`}
                    />
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-ink-muted">Geschlossen</span>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={!hours[1]}
            onClick={() => setHours(hours.map((d, i) => (i >= 1 && i <= 5 ? (hours[1] ? { ...hours[1] } : null) : d)))}
            className={`${chipCls} ${chipIdle}`}
          >
            Montag auf Mo–Fr übertragen
          </button>
          <button type="button" onClick={() => setHours(DEFAULT_HOURS.map((d) => (d ? { ...d } : null)))} className={`${chipCls} ${chipIdle}`}>
            Standard (Mo–Sa 08–18)
          </button>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          Vorschau: <span className="font-semibold text-primary dark:text-white">{hoursInvalid ? "–" : formatHoursSummary(hours)}</span>
        </p>
        {hoursInvalid && (
          <p role="alert" className="mt-2 text-xs font-semibold text-red-700 dark:text-red-300">Bei jedem geöffneten Tag muss „bis“ nach „von“ liegen.</p>
        )}
        {dirtyHours && (
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            <button type="button" disabled={busy || hoursInvalid} onClick={() => void save({ hours }, "hours", "Öffnungszeiten sind jetzt auf der Website")} className={primaryBtn}>
              {saving === "hours" ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
              Öffnungszeiten speichern
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setHours(current.hours)}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 px-5 text-sm font-bold text-primary dark:text-white hover:border-accent/40 transition-colors cursor-pointer"
            >
              Verwerfen
            </button>
          </div>
        )}
      </Card>

      <div className="flex flex-wrap gap-2.5">
        <a href="/" target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary/[0.1] dark:border-white/12 bg-white dark:bg-slate-900 px-4.5 text-sm font-semibold text-primary dark:text-white hover:border-accent/40 transition-colors">
          <ExternalLink size={15} className="text-accent dark:text-accent-light" aria-hidden="true" /> Startseite ansehen
        </a>
        <a href="/kontakt" target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary/[0.1] dark:border-white/12 bg-white dark:bg-slate-900 px-4.5 text-sm font-semibold text-primary dark:text-white hover:border-accent/40 transition-colors">
          <ExternalLink size={15} className="text-accent dark:text-accent-light" aria-hidden="true" /> Kontaktseite ansehen
        </a>
      </div>
      </>
      )}
    </div>
  );
}
