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
      />

      <div className="bg-white dark:bg-slate-950 pb-14 sm:pb-20">
        <div className="container-page flex flex-col min-[480px]:flex-row items-center justify-center gap-3 sm:gap-4">
          <a
            href={business.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHapticFeedback(35)}
            className="inline-flex min-h-[48px] w-full min-[480px]:w-auto items-center justify-center gap-2 rounded-[8px] bg-accent hover:bg-accent-hover px-7 text-[17px] font-medium text-white transition-colors"
          >
            <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>
              Per <span translate="no" className="notranslate">WhatsApp</span> fragen
            </span>
          </a>
          <a
            href={business.phoneHref}
            onClick={() => triggerHapticFeedback(35)}
            className="inline-flex min-h-[48px] items-center justify-center gap-0.5 px-4 text-[17px] text-accent dark:text-accent-light hover:underline"
          >
            <span>Anrufen:&nbsp;</span>
            <span dir="ltr" translate="no" className="notranslate tabular-nums">
              {business.phoneDisplay}
            </span>
            <ChevronRight size={17} aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* The four core appliances */}
      <section className="py-20 sm:py-28 bg-surface dark:bg-slate-900/50">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-primary dark:text-slate-100">
              Worum geht es bei Ihnen?
            </h2>
            <p className="mt-4 text-[19px] sm:text-[21px] text-ink-muted dark:text-slate-300">
              Die vier häufigsten Anfragen aus{" "}
              <span translate="no" className="notranslate">
                Osnabrück
              </span>{" "}
              und Umgebung
            </p>
          </div>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {services.map((s) => (
              <article
                key={s.slug}
                className="flex h-full flex-col rounded-[14px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-7 text-center"
              >
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 dark:bg-accent/20 text-accent dark:text-accent-light">
                  <ApplianceLogo device={s.title} size={26} />
                </span>
                <h3 className="mt-5 text-[24px] font-semibold tracking-[-0.02em] leading-tight text-primary dark:text-slate-100">
                  <Link href={`/leistungen/${s.slug}`} className="hover:underline">
                    {s.title}
                  </Link>
                </h3>
                <p className="mt-2 text-[15px] leading-snug text-ink-muted dark:text-slate-300">
                  {s.short}
                </p>

                <ul className="mt-6 text-left border-t border-primary/[0.08] dark:border-white/10">
                  {s.symptoms.slice(0, 3).map((symptom) => (
                    <li key={symptom} className="border-b border-primary/[0.08] dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHapticFeedback(30);
                          openQuickRequest(s.title, symptom, "", "repair");
                        }}
                        className="group/sym flex min-h-[46px] w-full items-center justify-between gap-2 py-2.5 text-left text-[14px] text-primary dark:text-slate-100 cursor-pointer"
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

                <div className="mt-auto pt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHapticFeedback(35);
                      openQuickRequest(s.title, "", "", "repair");
                    }}
                    className="inline-flex min-h-[36px] items-center rounded-full bg-accent hover:bg-accent-hover px-4 text-[14px] font-medium text-white transition-colors cursor-pointer"
                  >
                    Anfragen
                  </button>
                  <Link
                    href={`/leistungen/${s.slug}`}
                    className="inline-flex min-h-[36px] items-center gap-0.5 text-[14px] text-accent dark:text-accent-light hover:underline"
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
      <section className="py-20 sm:py-28 bg-surface dark:bg-slate-900/50">
        <div className="container-page">
          <h2 className="text-center text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-primary dark:text-slate-100">
            So läuft es bei mir ab
          </h2>
          <ol className="mt-12 sm:mt-16 grid gap-10 md:grid-cols-3 md:gap-8 text-center">
            {serviceSteps.map((item) => (
              <li key={item.step}>
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent text-[19px] font-semibold text-white tabular-nums">
                  {item.step}
                </span>
                <h3 className="mt-5 text-[24px] font-semibold tracking-[-0.02em] text-primary dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="mx-auto mt-2 max-w-[30ch] text-[17px] leading-snug text-ink-muted dark:text-slate-300">
                  {item.desc}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Brands */}
      <section className="py-20 sm:py-28 bg-white dark:bg-slate-950 text-center">
        <div className="container-page">
          <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-primary dark:text-slate-100">
            Originalteile für alle gängigen Marken
          </h2>
          <ul
            translate="no"
            className="notranslate mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-4 text-[21px] sm:text-[24px] font-semibold tracking-[-0.02em] text-ink-faint dark:text-slate-400"
          >
            {supportedManufacturers.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <p className="mx-auto mt-10 max-w-[56ch] text-[14px] leading-relaxed text-ink-muted dark:text-slate-400">
            {business.warrantyNotice}{" "}
            <Link
              href="/impressum#garantie"
              className="text-accent dark:text-accent-light hover:underline"
            >
              Garantiebedingungen
            </Link>
          </p>
        </div>
      </section>

      <ContactCta />
    </>
  );
}
