"use client";
import { useEffect, useMemo, useState } from "react";
import {
  Car,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Megaphone,
  MessageCircle,
  Moon,
  Plane,
  Star,
  Zap,
} from "lucide-react";
import {
  ANNOUNCEMENT_MAX,
  DEFAULT_SITE_STATUS,
  NOTE_MAX,
  berlinParts,
  findBlockedWording,
  resolveLiveStatus,
  type LiveMode,
  type SiteStatus,
} from "@/lib/siteStatus";
import { publishSiteStatus } from "@/lib/useSiteStatus";
import { business } from "@/data/site";
import { buildWhatsAppDirectUrl } from "@/utils/whatsapp";

interface Props {
  token: string | null;
  onToast: (message: string, kind?: "success" | "error" | "info") => void;
}

const MODES: Array<{ id: LiveMode; label: string; hint: string; icon: typeof Clock }> = [
  { id: "auto", label: "Automatisch", hint: "Nach Öffnungszeiten Mo–Sa 8–18", icon: Clock },
  { id: "available", label: "Jetzt erreichbar", hint: "Gilt bis heute Abend", icon: Zap },
  { id: "away", label: "Unterwegs", hint: "Gilt bis heute Abend", icon: Car },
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

export default function AdminWebsiteControl({ token, onToast }: Props) {
  const [saved, setSaved] = useState<SiteStatus>(DEFAULT_SITE_STATUS);
  const [draft, setDraft] = useState<SiteStatus>(DEFAULT_SITE_STATUS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [reviewName, setReviewName] = useState("");
  const [reviewPhone, setReviewPhone] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/site-status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; status?: SiteStatus } | null) => {
        if (!alive) return;
        if (data?.ok && data.status) {
          setSaved(data.status);
          setDraft(data.status);
        }
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const today = berlinParts().date;
  const preview = useMemo(() => resolveLiveStatus({ ...draft, setOn: today }), [draft, today]);
  const blocked = findBlockedWording(`${draft.note} ${draft.announcement.text}`);

  const save = async (next: SiteStatus, key: string, message: string) => {
    if (findBlockedWording(`${next.note} ${next.announcement.text}`)) {
      onToast("Bitte keine Reparatur-/Handwerks-Begriffe verwenden.", "error");
      return;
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
      if (!res.ok || !data?.ok || !data.status) {
        onToast(data?.error || "Speichern fehlgeschlagen.", "error");
        return;
      }
      setSaved(data.status);
      setDraft(data.status);
      publishSiteStatus(data.status);
      onToast(message, "success");
    } catch {
      onToast("Keine Verbindung zum Server.", "error");
    } finally {
      setSaving(null);
    }
  };

  const pickMode = (mode: LiveMode) => {
    if (mode === "vacation") {
      // Needs a date first – only update the draft.
      const until = draft.vacationUntil && draft.vacationUntil >= today ? draft.vacationUntil : "";
      setDraft({ ...draft, mode, vacationUntil: until });
      return;
    }
    void save({ ...draft, mode, vacationUntil: "" }, `mode-${mode}`, `Website zeigt jetzt: ${MODES.find((m) => m.id === mode)?.label}`);
  };

  const reviewMessage = `Hallo${reviewName.trim() ? ` ${reviewName.trim()}` : ""}, vielen Dank für Ihren Besuch bei Hannachi in Osnabrück! Wenn Sie zufrieden waren, freue ich mich sehr über eine kurze Google-Bewertung: ${business.mapsWriteReviewUrl} Viele Grüße, Kamal Hannachi`;
  const reviewWaHref = (() => {
    const digits = reviewPhone.replace(/\D/g, "").replace(/^00/, "").replace(/^0/, "49");
    // With a number: open that chat directly. Without: WhatsApp lets you pick the contact.
    return digits.length >= 8
      ? buildWhatsAppDirectUrl(reviewMessage, digits)
      : `https://wa.me/?text=${encodeURIComponent(reviewMessage)}`;
  })();

  const dirtyNote = draft.note !== saved.note || draft.vacationUntil !== saved.vacationUntil || (draft.mode === "vacation" && saved.mode !== "vacation");
  const dirtyAnnouncement =
    draft.announcement.text !== saved.announcement.text || draft.announcement.enabled !== saved.announcement.enabled;

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Lade Website-Status …
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-24 md:pb-0">
      {/* Live status */}
      <Card title="Live-Status auf der Website" subtitle="Ein Tipp, und die Website zeigt es sofort an (Kontakt, Startseite, Hinweis-Leiste)." icon={Zap}>
        <div className={`mb-4 flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-semibold ${TONE_STYLES[preview.tone]}`} role="status">
          <span className="text-[11px] font-bold uppercase tracking-wide shrink-0">Kunden sehen:</span>
          <span className="min-w-0">
            {preview.label}
            {preview.note ? ` · ${preview.note}` : ""}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5" role="radiogroup" aria-label="Status wählen">
          {MODES.map((m) => {
            const active = draft.mode === m.id;
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={saving !== null}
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

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {draft.mode === "vacation" && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-primary dark:text-slate-200">Urlaub bis einschließlich</span>
              <input
                type="date"
                min={today}
                value={draft.vacationUntil}
                onChange={(e) => setDraft({ ...draft, vacationUntil: e.target.value })}
                className="w-full min-h-[46px] rounded-xl border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 text-base text-ink focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
              />
            </label>
          )}
          <label className={`block ${draft.mode === "vacation" ? "" : "sm:col-span-2"}`}>
            <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-primary dark:text-slate-200">
              Kurze Notiz (optional)
              <span className="font-normal text-ink-muted tabular-nums">{draft.note.length}/{NOTE_MAX}</span>
            </span>
            <input
              type="text"
              maxLength={NOTE_MAX}
              value={draft.note}
              placeholder="z. B. Rückruf ab 15 Uhr"
              onChange={(e) => setDraft({ ...draft, note: e.target.value })}
              className="w-full min-h-[46px] rounded-xl border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 text-base text-ink focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
            />
          </label>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {NOTE_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setDraft({ ...draft, note: p })}
              className="min-h-[36px] rounded-full border border-primary/[0.1] dark:border-white/12 bg-surface dark:bg-slate-950/60 px-3.5 text-xs font-semibold text-ink-muted hover:border-accent/40 hover:text-primary dark:hover:text-white transition-colors cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>
        {(dirtyNote || draft.mode === "vacation") && (
          <button
            type="button"
            disabled={saving !== null || !dirtyNote}
            onClick={() => void save(draft, "note", draft.mode === "vacation" ? "Urlaub auf der Website eingetragen" : "Notiz gespeichert")}
            className="mt-4 inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-50 transition-colors cursor-pointer"
          >
            {saving === "note" ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
            {draft.mode === "vacation" ? "Urlaub speichern" : "Notiz speichern"}
          </button>
        )}
      </Card>

      {/* Announcement */}
      <Card title="Hinweis-Leiste oben auf der Website" subtitle="Für Neuigkeiten, Feiertage oder neue Ware (max. 120 Zeichen)." icon={Megaphone}>
        <label className="flex items-center justify-between gap-3 rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950/60 px-4 py-3 cursor-pointer">
          <span className="text-sm font-semibold text-primary dark:text-white">Hinweis anzeigen</span>
          <input
            type="checkbox"
            checked={draft.announcement.enabled}
            onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, enabled: e.target.checked } })}
            className="h-5 w-5 accent-accent cursor-pointer"
          />
        </label>
        <label className="mt-3.5 block">
          <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-primary dark:text-slate-200">
            Text
            <span className="font-normal text-ink-muted tabular-nums">{draft.announcement.text.length}/{ANNOUNCEMENT_MAX}</span>
          </span>
          <textarea
            rows={2}
            maxLength={ANNOUNCEMENT_MAX}
            value={draft.announcement.text}
            placeholder="z. B. Neue ausgewählte Markengeräte eingetroffen"
            onChange={(e) => setDraft({ ...draft, announcement: { ...draft.announcement, text: e.target.value } })}
            className="w-full rounded-xl border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 py-2.5 text-base text-ink focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
          />
        </label>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {ANNOUNCEMENT_PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setDraft({ ...draft, announcement: { enabled: true, text: p } })}
              className="min-h-[36px] max-w-full truncate rounded-full border border-primary/[0.1] dark:border-white/12 bg-surface dark:bg-slate-950/60 px-3.5 text-xs font-semibold text-ink-muted hover:border-accent/40 hover:text-primary dark:hover:text-white transition-colors cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>
        {blocked && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300">
            „{blocked}“ ist nicht erlaubt (keine Werbung für Reparatur/Handwerk). Bitte z. B. „Ersatzteile“, „Beratung“ oder „Markengeräte“ schreiben.
          </p>
        )}
        <button
          type="button"
          disabled={saving !== null || !dirtyAnnouncement || Boolean(blocked)}
          onClick={() =>
            void save(draft, "announcement", draft.announcement.enabled ? "Hinweis ist jetzt auf der Website sichtbar" : "Hinweis ausgeblendet")
          }
          className="mt-4 inline-flex min-h-[46px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-accent px-6 text-sm font-bold text-white hover:bg-accent-hover disabled:opacity-50 transition-colors cursor-pointer"
        >
          {saving === "announcement" ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
          Hinweis speichern
        </button>
      </Card>

      {/* Review request */}
      <Card title="Google-Bewertung anfragen" subtitle="Nach einem guten Kauf: fertige WhatsApp-Nachricht mit Bewertungs-Link senden." icon={Star}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-primary dark:text-slate-200">Vorname (optional)</span>
            <input
              type="text"
              value={reviewName}
              maxLength={40}
              onChange={(e) => setReviewName(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 text-base text-ink focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-primary dark:text-slate-200">Handynummer (optional)</span>
            <input
              type="tel"
              inputMode="tel"
              value={reviewPhone}
              maxLength={24}
              placeholder="0170 …"
              onChange={(e) => setReviewPhone(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 px-3.5 text-base text-ink focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
            />
          </label>
        </div>
        <p className="mt-3.5 rounded-2xl border border-primary/[0.06] dark:border-white/10 bg-surface dark:bg-slate-950/60 px-4 py-3 text-xs leading-relaxed text-ink-muted">{reviewMessage}</p>
        <div className="mt-3.5 flex flex-col sm:flex-row gap-2.5">
          <a
            href={reviewWaHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 text-sm font-bold text-white hover:bg-emerald-800 transition-colors"
          >
            <MessageCircle size={16} aria-hidden="true" /> Per WhatsApp senden
          </a>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(reviewMessage)
                .then(() => onToast("Nachricht kopiert", "success"))
                .catch(() => onToast("Kopieren nicht möglich", "error"));
            }}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 px-5 text-sm font-bold text-primary dark:text-white hover:border-accent/40 transition-colors cursor-pointer"
          >
            <Copy size={16} aria-hidden="true" /> Text kopieren
          </button>
        </div>
        <p className="mt-2.5 text-[11px] text-ink-muted">Nur an echte Kundinnen und Kunden senden, keine Gegenleistung für Bewertungen anbieten.</p>
      </Card>

      <div className="flex flex-wrap gap-2.5">
        <a href="/" target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary/[0.1] dark:border-white/12 bg-white dark:bg-slate-900 px-4.5 text-sm font-semibold text-primary dark:text-white hover:border-accent/40 transition-colors">
          <ExternalLink size={15} className="text-accent dark:text-accent-light" aria-hidden="true" /> Startseite ansehen
        </a>
        <a href="/kontakt" target="_blank" rel="noopener" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary/[0.1] dark:border-white/12 bg-white dark:bg-slate-900 px-4.5 text-sm font-semibold text-primary dark:text-white hover:border-accent/40 transition-colors">
          <ExternalLink size={15} className="text-accent dark:text-accent-light" aria-hidden="true" /> Kontaktseite ansehen
        </a>
      </div>
    </div>
  );
}
