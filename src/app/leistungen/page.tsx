"use client";

import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronRight,
  MessageCircle,
  Package,
  Phone,
  ShieldCheck,
} from "lucide-react";
import ContactCta from "@/components/ContactCta";
import ApplianceLogo from "@/components/ApplianceLogo";
import { PageHeader } from "@/components/ui";
import ServicesDirectory from "@/components/ServicesDirectory";
import { useQuickRequest } from "@/components/QuickRequestSheet";
import { brands, business, services, yearsOfExperience } from "@/data/site";
import { triggerHapticFeedback } from "@/lib/haptics";
import { buildRouteMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRouteMetadata("/leistungen");

const supportedManufacturers = [
  ...brands,
  "Liebherr",
  "Neff",
  "Constructa",
  "Samsung",
  "LG",
  "Beko",
  "Gorenje",
  "Jura",
  "DeLonghi",
];

const serviceSteps = [
  {
    step: "01",
    title: "Kurz melden",
    desc: "Per WhatsApp schreiben (gerne mit Foto vom Typenschild) oder direkt anrufen.",
  },
  {
    step: "02",
    title: "Persönliche Prüfung",
    desc: "Kamal Hannachi prüft das passende Original-Ersatzteil oder verfügbare Markengeräte.",
  },
  {
    step: "03",
    title: "Unkomplizierter Termin",
    desc: "Persönliche Übergabe oder Beratung nach Terminvereinbarung in Osnabrück.",
  },
] as const;

export default function LeistungenPage() {
  const { openQuickRequest } = useQuickRequest();

  return (
    <>
      <PageHeader
        title="Geräte, Beratung & Ersatzteile"
        intro={`Seit ${business.founded} (${yearsOfExperience}+ Jahre) in Osnabrück · Alle Marken & Fabrikate · Direkt per WhatsApp oder Telefon.`}
      />

      {/* Simple Direct Action Strip (No Nested Tabs) */}
      <section className="border-b border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 py-4">
        <div className="container-page flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-medium text-ink-muted">
            Gerät antippen oder direkt schreiben – ohne langes Suchen:
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={business.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => triggerHapticFeedback(35)}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <MessageCircle size={14} className="shrink-0" aria-hidden="true" />
              <span>
                Per <span translate="no" className="notranslate">WhatsApp</span> fragen
              </span>
            </a>
            <a
              href={business.phoneHref}
              onClick={() => triggerHapticFeedback(35)}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-primary dark:text-slate-100 hover:border-accent/50 transition-colors whitespace-nowrap"
            >
              <Phone size={14} className="text-accent shrink-0" aria-hidden="true" />
              <span dir="ltr" translate="no" className="notranslate tabular-nums">
                {business.phoneDisplay}
              </span>
            </a>
            <Link
              href="/marktplatz"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-primary dark:text-slate-100 hover:border-accent/50 transition-colors whitespace-nowrap"
            >
              <Package size={14} className="text-accent shrink-0" aria-hidden="true" />
              <span>Aktueller Bestand</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 1. The 4 Core Appliances at a Glance (Steady Cards, No 3D Wobble) */}
      <section className="py-8 sm:py-12 bg-surface dark:bg-slate-950 border-b border-slate-200/80 dark:border-white/10">
        <div className="container-page">
          <div className="mb-6">
            <p className="eyebrow">
              Die 4 häufigsten Geräte
            </p>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-primary dark:text-slate-100 tracking-tight">
              Schnellauswahl in{" "}
              <span translate="no" className="notranslate">
                Osnabrück
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {services.map((s) => (
              <article
                key={s.slug}
                className="card h-full rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between transition-colors hover:border-accent/35"
              >
                <div>
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/[0.08] text-accent border border-accent/15">
                      <ApplianceLogo device={s.title} size={20} />
                    </span>
                    <Link
                      href={`/leistungen/${s.slug}`}
                      className="text-base font-bold text-primary dark:text-slate-100 hover:text-accent transition-colors truncate"
                    >
                      {s.title}
                    </Link>
                  </div>

                  <p className="mt-2.5 text-xs text-ink-muted leading-relaxed">{s.short}</p>

                  <ul className="mt-3 border-t border-primary/8 dark:border-white/10 divide-y divide-primary/8 dark:divide-white/10">
                    {s.symptoms.slice(0, 3).map((symptom) => (
                      <li key={symptom}>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHapticFeedback(30);
                            openQuickRequest(s.title, symptom, "", "repair");
                          }}
                          className="group/sym flex min-h-[42px] w-full items-center justify-between gap-2 py-2 text-left text-xs font-medium text-primary dark:text-slate-200 hover:text-accent transition-colors cursor-pointer"
                        >
                          <span className="flex items-start gap-2 min-w-0">
                            <Check size={13} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                            <span className="line-clamp-2 leading-snug">{symptom}</span>
                          </span>
                          <ChevronRight
                            size={13}
                            aria-hidden="true"
                            className="shrink-0 text-ink-faint group-hover/sym:translate-x-0.5 group-hover/sym:text-accent transition-transform"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticFeedback(35);
                      openQuickRequest(s.title, "", "", "repair");
                    }}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <span>Anfragen</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                  <Link
                    href={`/leistungen/${s.slug}`}
                    className="inline-flex min-h-[42px] items-center gap-1 px-2 text-xs font-semibold text-ink-muted hover:text-accent transition-colors"
                  >
                    <span>Details</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Full Searchable Directory of All Appliances & Parts */}
      <div className="bg-surface dark:bg-slate-950">
        <ServicesDirectory />
      </div>

      {/* 3. Simple 3-Step Process & Supported Brands */}
      <section className="py-9 sm:py-12 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-white/10">
        <div className="container-page space-y-6">
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-surface dark:bg-slate-950 p-5 sm:p-7">
            <p className="eyebrow">
              So einfach funktioniert’s
            </p>
            <div className="mt-4 grid gap-5 md:gap-0 md:grid-cols-3 md:divide-x md:divide-slate-200/80 dark:md:divide-white/10">
              {serviceSteps.map((item, i) => (
                <div
                  key={item.step}
                  className={
                    i === 0
                      ? "md:pr-6"
                      : i === serviceSteps.length - 1
                        ? "pt-4 border-t border-slate-200/70 dark:border-white/10 md:border-t-0 md:pt-0 md:pl-6"
                        : "pt-4 border-t border-slate-200/70 dark:border-white/10 md:border-t-0 md:pt-0 md:px-6"
                  }
                >
                  <span className="text-xs font-semibold text-accent tabular-nums">
                    {item.step}. Schritt
                  </span>
                  <h3 className="mt-1 text-base font-bold text-primary dark:text-slate-100">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-ink-muted leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-surface dark:bg-slate-950 p-5 sm:p-7 space-y-3">
            <h2 className="text-base font-bold text-primary dark:text-slate-100">
              Unterstützte Marken &amp; Hersteller
            </h2>
            <p
              translate="no"
              className="notranslate text-sm font-semibold text-primary/90 dark:text-slate-200 leading-relaxed"
            >
              {supportedManufacturers.join(" · ")}
            </p>
            <p className="pt-2 border-t border-primary/8 dark:border-white/10 inline-flex items-start gap-2 text-xs text-ink-muted leading-relaxed">
              <ShieldCheck
                size={15}
                className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                {business.warrantyNotice}{" "}
                <Link
                  href="/impressum#garantie"
                  className="font-semibold text-accent underline underline-offset-2 hover:text-accent-dark"
                >
                  Garantiebedingungen
                </Link>
              </span>
            </p>
          </div>
        </div>
      </section>

      <ContactCta />
    </>
  );
}
