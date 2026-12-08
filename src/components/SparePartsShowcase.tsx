"use client";
import { useMemo, useState } from "react";
import { CalendarCheck, ExternalLink, MessageCircle, Package, Phone, ShoppingCart } from "lucide-react";
import {
  PART_CONDITIONS,
  formatPriceCents,
  partAvailability,
  partImageUrl,
} from "@/lib/spareParts";
import { business } from "@/data/site";
import { buildWhatsAppDirectUrl } from "@/utils/whatsapp";
import { triggerHapticFeedback } from "@/lib/haptics";
import { usePartsShop, usePublicSpareParts } from "@/lib/usePartners";
import { useEffectiveContact, useSiteContent } from "@/lib/useSiteStatus";
import { useQuickRequest } from "@/components/QuickRequestSheet";

/**
 * Ersatzteile & Markengeräte, die im Admin eingetragen wurden und auf Lager sind.
 * Rendert nichts, solange keine Artikel verfügbar sind oder im Admin ausgeblendet wurde.
 */
export default function SparePartsShowcase() {
  const parts = usePublicSpareParts();
  const content = useSiteContent();
  const contact = useEffectiveContact();
  const { openQuickRequest } = useQuickRequest();
  const partsShop = usePartsShop();
  const shopUrl = partsShop.url || business.partsShopUrl;
  const shopPartner = partsShop.name || business.partsShopPartner;
  const [device, setDevice] = useState<string>("");

  // Filter chips only for device groups that actually have parts in stock.
  const devices = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of parts) {
      const key = p.device || "Sonstiges";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [parts]);

  if (!content.sections.showPartsShowcase || parts.length === 0) return null;

  const hasAppliances = parts.some((p) => p.kind === "appliance");
  const hasParts = parts.some((p) => p.kind !== "appliance");
  const headingText =
    hasAppliances && hasParts
      ? "Ersatzteile & Geräte auf Lager"
      : hasAppliances
        ? "Markengeräte auf Lager"
        : "Ersatzteile auf Lager";

  const visible = device ? parts.filter((p) => (p.device || "Sonstiges") === device) : parts;

  return (
    <section
      id="ersatzteile-verfuegbar"
      aria-labelledby="parts-available-heading"
      className="section relative scroll-mt-[60px] bg-white dark:bg-slate-950"
    >
      <div className="container-page">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow">Sofort verfügbar</p>
            <h2
              id="parts-available-heading"
              className="type-heading type-h2 mt-2 text-ink dark:text-white"
            >
              {headingText}
            </h2>
          </div>
          <p className="type-body lg:col-span-5 max-w-[44ch] text-ink-muted dark:text-slate-400">
            Diese Teile sind bei uns in <span translate="no" className="notranslate">{business.city}</span>{" "}
            vorrätig. Kurz anfragen, reservieren und nach Termin abholen.
          </p>
        </div>

        {devices.length > 1 && (
          <div role="group" aria-label="Nach Gerät filtern" className="mt-8 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {[["", parts.length] as [string, number], ...devices].map(([key, count]) => {
              const active = device === key;
              return (
                <button
                  key={key || "alle"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevice(key)}
                  className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[14px] font-medium transition-colors ${
                    active
                      ? "border-primary bg-primary text-white dark:border-white dark:bg-white dark:text-primary"
                      : "border-rule bg-white text-ink hover:border-ink/40 dark:border-white/15 dark:bg-transparent dark:text-white dark:hover:border-white/40"
                  }`}
                >
                  {key || "Alle"}
                  <span className={`tabular-nums ${active ? "opacity-70" : "text-ink-muted dark:text-slate-400"}`}>{count}</span>
                </button>
              );
            })}
          </div>
        )}

        <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
          {visible.map((p) => {
            const img = partImageUrl(p);
            const condition = PART_CONDITIONS.find((c) => c.id === p.condition)?.label;
            const meta = [p.brand, p.device].filter(Boolean).join(" · ");
            const stock = partAvailability(p.quantity);
            const message = [
              "Guten Tag Herr Hannachi,",
              `ich interessiere mich für das Ersatzteil „${p.title}“${p.brand ? ` (${p.brand})` : ""}${p.partNumber ? `, Nr. ${p.partNumber}` : ""}.`,
              "Ist es noch verfügbar?",
            ].join("\n");
            return (
              <li
                key={p.id}
                className="flex flex-col overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900"
                data-testid="public-part-card"
              >
                <div className="relative aspect-[4/3] w-full bg-surface dark:bg-slate-800 flex items-center justify-center">
                  {img ? (
                    <img
                      src={img}
                      alt={p.title}
                      loading="lazy"
                      decoding="async"
                      className="absolute inset-0 h-full w-full object-contain p-3"
                    />
                  ) : (
                    <Package size={40} className="text-ink-faint" aria-hidden="true" />
                  )}
                  <span
                    className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold backdrop-blur ${
                      stock.state === "in_stock"
                        ? "bg-emerald-50/95 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
                        : "bg-amber-50/95 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${stock.state === "in_stock" ? "bg-emerald-600" : "bg-amber-500"}`}
                    />
                    {stock.label}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    {meta ? <p className="text-[13px] text-ink-muted dark:text-slate-400">{meta}</p> : <span />}
                    {p.kind === "appliance" && (
                      <span className="rounded-[6px] bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent dark:text-accent-light">
                        Markengerät
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-[18px] font-semibold leading-snug text-ink dark:text-white">
                    {p.title}
                  </h3>
                  {p.partNumber && (
                    <p className="mt-1 text-[13px] text-ink-muted dark:text-slate-400">
                      Teile-Nr. <span className="tabular-nums">{p.partNumber}</span>
                    </p>
                  )}
                  {p.description && (
                    <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-ink-muted dark:text-slate-400">
                      {p.description}
                    </p>
                  )}
                  <div className="mt-auto pt-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[20px] font-semibold tabular-nums text-ink dark:text-white">
                        {formatPriceCents(p.priceCents)}
                      </p>
                      <p className="text-[12px] text-ink-muted dark:text-slate-400">
                        {p.priceCents !== null ? "inkl. MwSt. · " : ""}
                        {condition}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHapticFeedback(35);
                        openQuickRequest(
                          p.device || "Ersatzteil",
                          `Ersatzteil-Anfrage / Reservierung: „${p.title}“${p.partNumber ? ` (Nr. ${p.partNumber})` : ""}${p.priceCents !== null ? ` – ${formatPriceCents(p.priceCents)}` : ""}`,
                          p.brand || "",
                          "repair",
                          { id: p.id, title: p.title }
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
                      aria-label={`Per WhatsApp zu ${p.title} schreiben`}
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
        <p className="type-meta mt-6 text-ink-muted dark:text-slate-400">
          Solange Vorrat reicht. Abholung in{" "}
          <span translate="no" className="notranslate">{business.city}</span> nach Terminvereinbarung.
        </p>

        {partsShop.enabled && (
          <div className="mt-6 flex flex-col gap-4 rounded-[14px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-900 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="min-w-0">
              <h3 className="text-[17px] font-semibold text-ink dark:text-white">
                Passendes Teil hier nicht auf Lager?
              </h3>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-muted dark:text-slate-400">
                Im Partner-Shop von{" "}
                <span translate="no" className="notranslate font-medium text-ink dark:text-slate-200">
                  {shopPartner}
                </span>{" "}
                {partsShop.note || "finden Sie rund 2 Millionen Ersatzteile aller Hersteller. Preise inkl. MwSt., zzgl. Versand."}
              </p>
            </div>
            <a
              href={shopUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(35)}
              data-testid="showcase-parts-shop-cta"
              aria-label={`Zum Ersatzteil-Shop von Partner ${shopPartner} (öffnet in neuem Tab)`}
              className="btn-primary shrink-0 px-5 text-[15px]"
            >
              <ShoppingCart size={16} aria-hidden="true" />
              <span>Zum Ersatzteil-Shop</span>
              <ExternalLink size={14} className="opacity-80" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
