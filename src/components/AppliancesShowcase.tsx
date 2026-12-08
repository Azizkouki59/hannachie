"use client";
import { useMemo, useState } from "react";
import { CalendarCheck, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import {
  APPLIANCE_CONDITIONS,
  APPLIANCE_STATUS_META,
  applianceImageUrl,
  formatPriceCents,
} from "@/lib/appliances";
import { business } from "@/data/site";
import { buildWhatsAppDirectUrl } from "@/utils/whatsapp";
import { triggerHapticFeedback } from "@/lib/haptics";
import { usePublicAppliances } from "@/lib/usePartners";
import { useEffectiveContact, useSiteContent } from "@/lib/useSiteStatus";
import { useQuickRequest } from "@/components/QuickRequestSheet";
import ApplianceLogo from "@/components/ApplianceLogo";

/**
 * Ausgewählte Markengeräte auf Lager (im Admin gepflegt).
 * Rendert nichts, solange keine verfügbaren oder reservierten Geräte eingetragen sind.
 */
export default function AppliancesShowcase() {
  const appliances = usePublicAppliances();
  const content = useSiteContent();
  const contact = useEffectiveContact();
  const { openQuickRequest } = useQuickRequest();
  const [category, setCategory] = useState("");

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of appliances) {
      const key = a.category || "Sonstiges";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [appliances]);

  if (!content.sections.showAppliancesShowcase || appliances.length === 0) return null;

  const visible = category
    ? appliances.filter((a) => (a.category || "Sonstiges") === category)
    : appliances;

  return (
    <section
      id="markengeraete-verfuegbar"
      aria-labelledby="appliances-available-heading"
      className="section relative scroll-mt-[60px] border-t border-rule dark:border-white/10 bg-surface dark:bg-slate-900/40"
    >
      <div className="container-page">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow">Ausgewählte Markengeräte</p>
            <h2
              id="appliances-available-heading"
              className="type-heading type-h2 mt-2 text-ink dark:text-white"
            >
              Aktuelle Geräte auf Lager
            </h2>
          </div>
          <p className="type-body lg:col-span-5 max-w-[44ch] text-ink-muted dark:text-slate-400">
            Direkt bei uns in <span translate="no" className="notranslate">{business.city}</span>{" "}
            verfügbar – persönlich beraten und inklusive schriftlicher Verkäufergarantie bei direktem Erwerb.
          </p>
        </div>

        {categories.length > 1 && (
          <div
            role="group"
            aria-label="Nach Gerätekategorie filtern"
            className="mt-8 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
          >
            {[["", appliances.length] as [string, number], ...categories].map(([key, count]) => {
              const active = category === key;
              return (
                <button
                  key={key || "alle"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(key)}
                  className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[14px] font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-white dark:border-white dark:bg-white dark:text-primary"
                      : "border-rule bg-white text-ink hover:border-ink/40 dark:border-white/15 dark:bg-transparent dark:text-white dark:hover:border-white/40"
                  }`}
                >
                  {key || "Alle"}
                  <span className={`tabular-nums ${active ? "opacity-70" : "text-ink-muted dark:text-slate-400"}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          {visible.map((a) => {
            const img = applianceImageUrl(a);
            const condition = APPLIANCE_CONDITIONS.find((c) => c.id === a.condition)?.label;
            const statusMeta = APPLIANCE_STATUS_META[a.status];
            const meta = [a.brand, a.category].filter(Boolean).join(" · ");
            const message = [
              "Guten Tag Herr Hannachi,",
              `ich interessiere mich für das Gerät „${a.title}“${a.brand ? ` (${a.brand})` : ""}${a.modelNumber ? `, Modell ${a.modelNumber}` : ""}${a.priceCents !== null ? ` (${formatPriceCents(a.priceCents)})` : ""}.`,
              "Ist es noch verfügbar?",
            ].join("\n");

            return (
              <li
                key={a.id}
                className="flex flex-col overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900"
                data-testid="public-appliance-card"
              >
                <div className="relative aspect-[4/3] w-full bg-surface-muted dark:bg-slate-800 flex items-center justify-center">
                  {img ? (
                    <img
                      src={img}
                      alt={a.title}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-contain p-3"
                    />
                  ) : (
                    <ApplianceLogo device={a.category || a.title} size={44} className="text-ink-faint" />
                  )}
                  <span
                    className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold backdrop-blur ${
                      a.status === "verfuegbar"
                        ? "bg-emerald-50/95 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        : "bg-amber-50/95 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        a.status === "verfuegbar" ? "bg-emerald-600" : "bg-amber-500"
                      }`}
                    />
                    {statusMeta.publicLabel}
                  </span>
                  {a.energyClass && (
                    <span className="absolute right-3 top-3 rounded-[6px] bg-white/95 dark:bg-slate-900/90 border border-rule dark:border-white/15 px-2 py-0.5 text-[11px] font-bold text-ink dark:text-white">
                      EEK {a.energyClass}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-6">
                  {meta && <p className="text-[13px] text-ink-muted dark:text-slate-400">{meta}</p>}
                  <h3 className="mt-1 text-[18px] font-semibold leading-snug text-ink dark:text-white">
                    {a.title}
                  </h3>
                  {a.modelNumber && (
                    <p className="mt-1 text-[13px] text-ink-muted dark:text-slate-400">
                      Modell / E-Nr. <span className="tabular-nums">{a.modelNumber}</span>
                    </p>
                  )}
                  {a.description && (
                    <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-ink-muted dark:text-slate-400">
                      {a.description}
                    </p>
                  )}

                  <div className="mt-auto pt-4 space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[20px] font-semibold tabular-nums text-ink dark:text-white">
                        {formatPriceCents(a.priceCents)}
                      </p>
                      {a.warrantyMonths > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-[6px] bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[11.5px] font-semibold text-emerald-800 dark:text-emerald-300">
                          <ShieldCheck size={12} aria-hidden="true" />
                          {a.warrantyMonths} Mon. Garantie
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-ink-muted dark:text-slate-400">
                      {a.priceCents !== null ? "inkl. MwSt. · " : ""}
                      {condition}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHapticFeedback(35);
                        openQuickRequest(
                          a.category || a.title,
                          `Reservierung / Kaufanfrage für „${a.title}“${a.modelNumber ? ` (${a.modelNumber})` : ""}${a.priceCents !== null ? ` – ${formatPriceCents(a.priceCents)}` : ""}`,
                          a.brand || "",
                          "repair",
                          { id: a.id, title: a.title }
                        );
                      }}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[8px] bg-accent hover:bg-accent-hover px-3.5 text-[14.5px] font-medium text-white transition-colors cursor-pointer"
                    >
                      <CalendarCheck size={16} aria-hidden="true" />
                      Reservieren
                    </button>
                    <a
                      href={buildWhatsAppDirectUrl(message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => triggerHapticFeedback(35)}
                      aria-label={`Per WhatsApp zu ${a.title} schreiben`}
                      title="Direkt per WhatsApp fragen"
                      className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-rule dark:border-white/15 text-emerald-700 dark:text-emerald-400 hover:border-emerald-500 transition-colors"
                    >
                      <MessageCircle size={17} aria-hidden="true" />
                    </a>
                    <a
                      href={contact.phoneHref}
                      aria-label={`Anrufen: ${contact.phoneDisplay}`}
                      className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-[8px] border border-rule dark:border-white/15 text-ink dark:text-white hover:border-accent transition-colors"
                    >
                      <Phone size={16} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
