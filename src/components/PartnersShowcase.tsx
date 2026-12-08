"use client";
import { ExternalLink, Handshake, MapPin, Phone } from "lucide-react";
import { partnerImageUrl, partnerInitials } from "@/lib/partners";
import { usePartners } from "@/lib/usePartners";
import { useSiteContent } from "@/lib/useSiteStatus";

/**
 * Zeigt aktive Partner & Kooperationen, die im Admin ("Website & Partner") gepflegt wurden.
 * Rendert nichts, solange keine sichtbaren Partner hinterlegt sind.
 */
export default function PartnersShowcase() {
  const partners = usePartners();
  const content = useSiteContent();

  if (!content.sections.showPartners || partners.length === 0) return null;

  const gridCols =
    partners.length === 1
      ? "max-w-xl mx-auto grid-cols-1"
      : partners.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section
      id="partner"
      aria-labelledby="partners-heading"
      className="section border-t border-rule dark:border-white/10 bg-white dark:bg-slate-950"
    >
      <div className="container-page">
        <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="eyebrow">Starke Zusammenarbeit</p>
            <h2 id="partners-heading" className="type-heading type-h2 mt-2 text-ink dark:text-white">
              Unsere Partner &amp; Kooperationen
            </h2>
          </div>
          <p className="type-body lg:col-span-5 max-w-[44ch] text-ink-muted dark:text-slate-400">
            Für schnelle Ersatzteilbeschaffung, ausgewählte Markengeräte und zuverlässige Abläufe arbeiten wir mit starken Partnern zusammen.
          </p>
        </div>

        <ul className={`mt-10 sm:mt-14 grid gap-5 ${gridCols}`} aria-live="polite">
          {partners.map((partner) => {
            const img = partnerImageUrl(partner);
            const cleanTel = partner.phone ? partner.phone.replace(/[^\d+]/g, "") : "";
            return (
              <li
                key={partner.id}
                data-testid="public-partner-card"
                className="panel flex h-full flex-col justify-between gap-4 transition-[border-color,box-shadow] duration-200 hover:border-ink/25 dark:hover:border-white/25 hover:shadow-card-hover"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-800">
                      {img ? (
                        <img
                          src={img}
                          alt={partner.name}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain p-1.5"
                        />
                      ) : (
                        <span className="text-[15px] font-bold tracking-tight text-accent dark:text-accent-light">
                          {partnerInitials(partner.name)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      {partner.role && (
                        <span className="inline-flex items-center gap-1 rounded-[6px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-ink-muted dark:text-slate-300">
                          <Handshake size={11} className="text-accent dark:text-accent-light shrink-0" aria-hidden="true" />
                          {partner.role}
                        </span>
                      )}
                      <h3 className="mt-1.5 text-[18px] font-semibold leading-snug text-ink dark:text-white">
                        {partner.name}
                      </h3>
                      {partner.city && (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] text-ink-muted dark:text-slate-400">
                          <MapPin size={12} aria-hidden="true" />
                          <span>{partner.city}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {partner.description && (
                    <p className="mt-4 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-muted dark:text-slate-400">
                      {partner.description}
                    </p>
                  )}
                </div>

                {(partner.url || cleanTel) && (
                  <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-rule dark:border-white/10">
                    {partner.url && (
                      <a
                        href={partner.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 text-[14px] font-medium text-accent dark:text-accent-light hover:underline underline-offset-4"
                      >
                        <span>Website öffnen</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    )}
                    {cleanTel && (
                      <a
                        href={`tel:${cleanTel}`}
                        className="inline-flex min-h-[38px] items-center gap-1.5 text-[14px] font-medium text-ink-muted dark:text-slate-300 hover:text-ink dark:hover:text-white tabular-nums"
                      >
                        <Phone size={13} aria-hidden="true" />
                        <span>{partner.phone}</span>
                      </a>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
