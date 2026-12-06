"use client";
import { useEffect, useState } from "react";
import { MessageCircle, Package, Phone } from "lucide-react";
import {
  PART_CONDITIONS,
  formatPriceCents,
  partImageUrl,
  type SparePart,
} from "@/lib/spareParts";
import { business } from "@/data/site";
import { buildWhatsAppDirectUrl } from "@/utils/whatsapp";
import { triggerHapticFeedback } from "@/lib/haptics";

/**
 * Ersatzteile, die im Admin eingetragen wurden und auf Lager sind.
 * Rendert nichts, solange keine Teile verfügbar sind.
 */
export default function SparePartsShowcase() {
  const [parts, setParts] = useState<SparePart[]>([]);

  useEffect(() => {
    let alive = true;
    fetch("/api/spare-parts", { cache: "no-store", headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; parts?: SparePart[] } | null) => {
        if (alive && data?.ok && Array.isArray(data.parts)) setParts(data.parts);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  if (parts.length === 0) return null;

  return (
    <section
      id="ersatzteile-verfuegbar"
      aria-labelledby="parts-available-heading"
      className="relative scroll-mt-[60px] bg-white dark:bg-black py-20 sm:py-24"
    >
      <div className="container-page">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[13px] font-semibold tracking-[0.16em] uppercase text-accent dark:text-accent-light">
            Sofort verfügbar
          </p>
          <h2
            id="parts-available-heading"
            className="mt-3 text-[32px] sm:text-[44px] font-semibold leading-[1.08] tracking-[-0.03em] text-[#0b1c3d] dark:text-[#f5f5f7]"
          >
            Ersatzteile auf Lager
          </h2>
          <p className="mx-auto mt-4 max-w-[48ch] text-[17px] sm:text-[19px] text-[#4b5563] dark:text-[#a1a1a6]">
            Diese Teile sind bei uns in <span translate="no" className="notranslate">{business.city}</span>{" "}
            vorrätig. Kurz anfragen, reservieren und nach Termin abholen.
          </p>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {parts.map((p) => {
            const img = partImageUrl(p);
            const condition = PART_CONDITIONS.find((c) => c.id === p.condition)?.label;
            const meta = [p.brand, p.device].filter(Boolean).join(" · ");
            const message = [
              "Guten Tag Herr Hannachi,",
              `ich interessiere mich für das Ersatzteil „${p.title}“${p.brand ? ` (${p.brand})` : ""}${p.partNumber ? `, Nr. ${p.partNumber}` : ""}.`,
              "Ist es noch verfügbar?",
            ].join("\n");
            return (
              <li
                key={p.id}
                className="flex flex-col overflow-hidden rounded-[22px] border border-black/[0.07] dark:border-white/10 bg-white dark:bg-[#111] shadow-[0_1px_2px_rgba(11,28,61,0.04)]"
                data-testid="public-part-card"
              >
                <div className="aspect-[4/3] w-full bg-[#f4f7fc] dark:bg-[#0b1220] flex items-center justify-center">
                  {img ? (
                    <img
                      src={img}
                      alt={p.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <Package size={40} className="text-accent/40" aria-hidden="true" />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  {meta && <p className="text-[13px] text-[#6b7280] dark:text-[#a1a1a6]">{meta}</p>}
                  <h3 className="mt-1 text-[18px] font-semibold leading-snug text-[#0b1c3d] dark:text-white">
                    {p.title}
                  </h3>
                  {p.partNumber && (
                    <p className="mt-1 text-[13px] text-[#6b7280] dark:text-[#a1a1a6]">
                      Teile-Nr. <span className="tabular-nums">{p.partNumber}</span>
                    </p>
                  )}
                  {p.description && (
                    <p className="mt-2 whitespace-pre-line text-[14px] leading-relaxed text-[#4b5563] dark:text-[#a1a1a6]">
                      {p.description}
                    </p>
                  )}
                  <div className="mt-auto pt-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[20px] font-semibold tabular-nums text-[#0b1c3d] dark:text-white">
                        {formatPriceCents(p.priceCents)}
                      </p>
                      <p className="text-[12px] text-[#6b7280] dark:text-[#a1a1a6]">
                        {p.priceCents !== null ? "inkl. MwSt. · " : ""}
                        {condition}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <a
                      href={buildWhatsAppDirectUrl(message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => triggerHapticFeedback(35)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-4 text-[15px] font-medium text-white transition-colors"
                    >
                      <MessageCircle size={16} aria-hidden="true" />
                      Anfragen
                    </a>
                    <a
                      href={business.phoneHref}
                      aria-label={`Anrufen: ${business.phoneDisplay}`}
                      className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border border-black/[0.1] dark:border-white/15 text-[#0b1c3d] dark:text-white hover:border-accent transition-colors"
                    >
                      <Phone size={16} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mx-auto mt-6 max-w-[60ch] text-center text-[13px] text-[#6b7280] dark:text-[#86868b]">
          Solange Vorrat reicht. Abholung in{" "}
          <span translate="no" className="notranslate">{business.city}</span> nach Terminvereinbarung.
        </p>
      </div>
    </section>
  );
}
