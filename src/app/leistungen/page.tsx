"use client";

import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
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
    step: "1",
    title: "Kurz melden",
    desc: "Schreiben Sie mir einfach per WhatsApp (am besten mit einem Foto vom Typenschild) oder rufen Sie direkt an.",
  },
  {
    step: "2",
    title: "Gemeinsam klären",
    desc: "Ich suche das passende Original-Ersatzteil nach der E-Nummer heraus oder sage Ihnen, welche Markengeräte gerade da sind.",
  },
  {
    step: "3",
    title: "Termin abstimmen",
    desc: "Wir machen ganz entspannt eine Zeit aus, damit Sie Ihr Teil oder Gerät in Ruhe in Osnabrück abholen können.",
  },
] as const;

export default function LeistungenPage() {
  const { openQuickRequest } = useQuickRequest();

  return (
    <>
      <PageHeader
        title="Geräte, Beratung & Ersatzteile"
        intro={`Für alle bekannten Marken, seit ${business.founded}, also seit über ${yearsOfExperience} Jahren persönlich in Osnabrück für Sie da.`}
      >
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
          <a
            href={business.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHapticFeedback(35)}
            className="btn-primary min-h-[48px] w-full sm:w-auto px-6"
          >
            <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>
              Per <span translate="no" className="notranslate">WhatsApp</span> fragen
            </span>
          </a>
          <a
            href={business.phoneHref}
            onClick={() => triggerHapticFeedback(35)}
            className="btn-ghost min-h-[48px] w-full sm:w-auto px-6"
          >
            <span>Anrufen:&nbsp;</span>
            <span dir="ltr" translate="no" className="notranslate tabular-nums">
              {business.phoneDisplay}
            </span>
          </a>
        </div>
      </PageHeader>

      {/* The four core appliances */}
      <section className="section border-t border-rule dark:border-white/10 bg-surface dark:bg-slate-900/50">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="type-heading type-h2 text-primary dark:text-slate-100">
              Worum geht es bei Ihnen?
            </h2>
            <p className="type-lead mt-3 text-ink-muted dark:text-slate-300">
              Die vier häufigsten Anfragen aus{" "}
              <span translate="no" className="notranslate">
                Osnabrück
              </span>{" "}
              und Umgebung
            </p>
          </div>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {services.map((s) => (
              <article
                key={s.slug}
                className="flex h-full flex-col rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 p-5 xl:p-6 text-center shadow-card"
              >
                <span className="mx-auto flex h-13 w-13 items-center justify-center rounded-full bg-accent/10 dark:bg-accent/20 text-accent dark:text-accent-light">
                  <ApplianceLogo device={s.title} size={24} />
                </span>
                <h3 className="mt-4 text-[20px] xl:text-[22px] font-semibold tracking-[-0.02em] leading-tight text-primary dark:text-slate-100">
                  <Link href={`/leistungen/${s.slug}`} className="hover:underline">
                    {s.title}
                  </Link>
                </h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-ink-muted dark:text-slate-300">
                  {s.short}
                </p>

                <ul className="mt-5 text-left border-t border-rule dark:border-white/10">
                  {s.symptoms.slice(0, 3).map((symptom) => (
                    <li key={symptom} className="border-b border-rule dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHapticFeedback(30);
                          openQuickRequest(s.title, symptom, "", "repair");
                        }}
                        className="group/sym flex min-h-[44px] w-full items-center justify-between gap-2 py-2.5 text-left text-[13.5px] text-primary dark:text-slate-100 cursor-pointer"
                      >
                        <span className="line-clamp-2 leading-snug">{symptom}</span>
                        <ChevronRight
                          size={15}
                          aria-hidden="true"
                          className="shrink-0 text-ink-faint group-hover/sym:text-accent transition-colors"
                        />
                      </button>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticFeedback(35);
                      openQuickRequest(s.title, "", "", "repair");
                    }}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-[8px] bg-accent hover:bg-accent-hover px-4 text-[14px] font-medium text-white transition-colors cursor-pointer"
                  >
                    Anfragen
                  </button>
                  <Link
                    href={`/leistungen/${s.slug}`}
                    className="inline-flex min-h-[40px] items-center gap-0.5 text-[14px] font-medium text-accent dark:text-accent-light hover:underline"
                  >
                    Mehr erfahren
                    <ChevronRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Full searchable directory */}
      <div className="bg-white dark:bg-slate-950">
        <ServicesDirectory />
      </div>

      {/* How it works — a real sequence, so the numbers carry meaning */}
      <section className="section bg-surface dark:bg-slate-900/50">
        <div className="container-page">
          <h2 className="type-heading type-h2 text-center text-primary dark:text-slate-100">
            So läuft es bei mir ab
          </h2>
          <ol className="mt-12 sm:mt-16 grid gap-8 md:grid-cols-3 md:gap-8 text-center">
            {serviceSteps.map((item) => (
              <li key={item.step} className="rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-card">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent text-[18px] font-semibold text-white tabular-nums">
                  {item.step}
                </span>
                <h3 className="mt-4 text-[21px] sm:text-[22px] font-semibold tracking-[-0.02em] text-primary dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="mx-auto mt-2 max-w-[32ch] text-[15.5px] leading-relaxed text-ink-muted dark:text-slate-300">
                  {item.desc}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Brands */}
      <section className="section bg-white dark:bg-slate-950 text-center">
        <div className="container-page">
          <h2 className="type-heading type-h2 text-primary dark:text-slate-100">
            Originalteile für alle gängigen Marken
          </h2>
          <ul
            translate="no"
            className="notranslate mx-auto mt-10 sm:mt-14 grid max-w-3xl grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-x-4 gap-y-3 text-[18px] sm:text-[20px] font-semibold tracking-[-0.015em] text-ink/75 dark:text-slate-300"
          >
            {supportedManufacturers.map((m) => (
              <li key={m} className="py-1">{m}</li>
            ))}
          </ul>
          <p className="mx-auto mt-8 max-w-[56ch] text-[14px] leading-relaxed text-ink-muted dark:text-slate-400">
            {business.warrantyNotice}
          </p>
        </div>
      </section>

      <ContactCta />
    </>
  );
}
