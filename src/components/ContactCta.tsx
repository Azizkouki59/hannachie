"use client";
import Link from "next/link";
import { Phone, MessageCircle, ArrowRight, PackageSearch } from "lucide-react";
import { business, yearsOfExperience } from "@/data/site";
import { useQuickRequest } from "@/components/QuickRequestSheet";

export default function ContactCta() {
  const { openQuickRequest } = useQuickRequest();

  return (
    <section className="relative overflow-hidden bg-primary-dark text-white border-t border-white/10">
      {/* Subtle ambient background */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -right-32 h-[420px] w-[420px] rounded-full bg-[#38BDF8]/10 blur-[120px]" />
        <div className="absolute -bottom-24 -left-24 h-[340px] w-[340px] rounded-full bg-[#0071e3]/12 blur-[100px]" />
      </div>

      <div className="container-page relative grid gap-6 sm:gap-8 lg:gap-10 py-10 sm:py-12 lg:py-14 lg:grid-cols-12 lg:items-center">
        {/* Text */}
        <div className="lg:col-span-7">
          <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs font-medium text-accent-light">
            <span>Seit {business.founded} · <span translate="no" className="notranslate">{business.city}</span></span>
            <span aria-hidden="true" className="text-white/35">·</span>
            <span>Termine nach Vereinbarung</span>
          </div>
          <h2 className="text-2xl font-bold leading-[1.18] sm:text-3xl lg:text-[32px] text-balance">
            Direkt anrufen oder per <span translate="no" className="notranslate">WhatsApp</span> schreiben.{" "}
            <span className="text-accent-light">Persönlich für Sie da.</span>
          </h2>
          <p className="mt-3 max-w-lg text-sm sm:text-base leading-relaxed text-white/75">
            Sie sprechen immer direkt mit Inhaber{" "}
            <span translate="no" className="notranslate font-semibold text-white/95">{business.owner}</span>{" "}
            · <span className="font-medium text-white/85">{business.hours}</span>
          </p>
          {/* Trust micro-items */}
          <p className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-white/65">
            <span>{yearsOfExperience}+ Jahre Erfahrung</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span>Originalteile nach <span translate="no" className="notranslate">E-Nr.</span></span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span>Geräte auf Anfrage</span>
          </p>
        </div>

        {/* Direct Phone + WhatsApp + Optional Form */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5 lg:col-span-5">
          <div className="col-span-2 lg:col-span-1 space-y-1.5">
            <a
              href={business.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-variant="hover-emerald"
              className="btn-whatsapp-hover group inline-flex min-h-[48px] w-full items-center justify-between gap-2 rounded-full bg-emerald-700 px-4 sm:px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-800 hover:-translate-y-px active:scale-[0.98]"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <span className="whatsapp-hover-icon shrink-0" aria-hidden="true">
                  <MessageCircle size={16} />
                </span>
                <span className="truncate">
                  Direkt per <span translate="no" className="notranslate">WhatsApp</span> schreiben
                </span>
              </span>
              <ArrowRight size={15} className="shrink-0 transition-transform group-hover:translate-x-0.5" />
            </a>
            <p className="text-center text-[11px] leading-snug text-white/55">
              Freiwillige Weiterleitung zu <span translate="no" className="notranslate">WhatsApp</span> (Meta) ·{" "}
              <Link
                href="/datenschutz#whatsapp"
                className="underline underline-offset-2 hover:text-white/90 transition-colors"
              >
                Datenschutz
              </Link>
            </p>
          </div>
          <a
            href={business.phoneHref}
            className="col-span-1 group inline-flex min-h-[48px] w-full items-center justify-center sm:justify-between gap-1.5 sm:gap-2 rounded-full bg-accent px-3 sm:px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:bg-accent-dark hover:-translate-y-px active:scale-[0.98] min-w-0"
          >
            <span className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0">
              <Phone size={15} className="shrink-0" />
              <span className="truncate sm:hidden">
                <span dir="ltr" translate="no" className="notranslate tabular-nums">{business.phoneDisplay}</span>
              </span>
              <span className="hidden sm:inline truncate">
                Anrufen: <span dir="ltr" translate="no" className="notranslate tabular-nums">{business.phoneDisplay}</span>
              </span>
            </span>
            <ArrowRight size={14} className="hidden sm:block shrink-0 transition-transform group-hover:translate-x-0.5" />
          </a>
          <button
            type="button"
            onClick={() => openQuickRequest("", "", "", "repair")}
            className="col-span-1 flex min-h-[48px] lg:min-h-[44px] w-full items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] hover:border-white/30 px-2.5 sm:px-4 py-2.5 text-center text-xs font-semibold text-white/85 transition-colors cursor-pointer min-w-0"
          >
            <PackageSearch size={14} className="text-accent-light shrink-0" />
            <span className="truncate">Kurzformular</span>
          </button>
        </div>
      </div>
    </section>
  );
}
