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
    desc: "Per WhatsApp schreiben, gerne mit Foto vom Typenschild, oder direkt anrufen.",
  },
  {
    step: "2",
    title: "Persönlicher Abgleich",
    desc: "Kamal Hannachi sucht das passende Original-Ersatzteil nach E-Nr. heraus oder nennt verfügbare Markengeräte.",
  },
  {
    step: "3",
    title: "Termin vereinbaren",
    desc: "Persönliche Übergabe oder Beratung nach Terminvereinbarung in Osnabrück.",
  },
] as const;

export default function LeistungenPage() {
  const { openQuickRequest } = useQuickRequest();

  return (
    <>
      <PageHeader
        title="Geräte, Beratung & Ersatzteile."
        intro={`Alle Marken. Seit ${business.founded}, also seit über ${yearsOfExperience} Jahren, in Osnabrück.`}
      />

      <div className="bg-white dark:bg-black pb-14 sm:pb-20">
        <div className="container-page flex flex-col min-[480px]:flex-row items-center justify-center gap-3 sm:gap-4">
          <a
            href={business.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => triggerHapticFeedback(35)}
            className="inline-flex min-h-[48px] w-full min-[480px]:w-auto items-center justify-center gap-2 rounded-full bg-accent hover:bg-accent-hover px-7 text-[17px] text-white transition-colors"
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
      <section className="py-20 sm:py-28 bg-[#f5f5f7] dark:bg-[#0a0a0a]">
        <div className="container-page">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
              Wählen Sie Ihr Gerät.
            </h2>
            <p className="mt-4 text-[19px] sm:text-[21px] text-[#6e6e73] dark:text-[#a1a1a6]">
              Die vier häufigsten Anfragen in{" "}
              <span translate="no" className="notranslate">
                Osnabrück
              </span>
              .
            </p>
          </div>

          <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {services.map((s) => (
              <article
                key={s.slug}
                className="flex h-full flex-col rounded-[28px] bg-white dark:bg-[#1d1d1f] p-7 text-center"
              >
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f5f5f7] dark:bg-white/10 text-[#1d1d1f] dark:text-white">
                  <ApplianceLogo device={s.title} size={26} />
                </span>
                <h3 className="mt-5 text-[24px] font-semibold tracking-[-0.02em] leading-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
                  <Link href={`/leistungen/${s.slug}`} className="hover:underline">
                    {s.title}
                  </Link>
                </h3>
                <p className="mt-2 text-[15px] leading-snug text-[#6e6e73] dark:text-[#a1a1a6]">
                  {s.short}
                </p>

                <ul className="mt-6 text-left border-t border-black/[0.08] dark:border-white/10">
                  {s.symptoms.slice(0, 3).map((symptom) => (
                    <li key={symptom} className="border-b border-black/[0.08] dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHapticFeedback(30);
                          openQuickRequest(s.title, symptom, "", "repair");
                        }}
                        className="group/sym flex min-h-[46px] w-full items-center justify-between gap-2 py-2.5 text-left text-[14px] text-[#1d1d1f] dark:text-[#f5f5f7] cursor-pointer"
                      >
                        <span className="line-clamp-2 leading-snug">{symptom}</span>
                        <ChevronRight
                          size={15}
                          aria-hidden="true"
                          className="shrink-0 text-[#86868b] group-hover/sym:text-accent transition-colors"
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
                    className="inline-flex min-h-[36px] items-center rounded-full bg-accent hover:bg-accent-hover px-4 text-[14px] text-white transition-colors cursor-pointer"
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
      <div className="bg-white dark:bg-black">
        <ServicesDirectory />
      </div>

      {/* How it works — a real sequence, so the numbers carry meaning */}
      <section className="py-20 sm:py-28 bg-[#f5f5f7] dark:bg-[#0a0a0a]">
        <div className="container-page">
          <h2 className="text-center text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            So einfach geht’s.
          </h2>
          <ol className="mt-12 sm:mt-16 grid gap-10 md:grid-cols-3 md:gap-8 text-center">
            {serviceSteps.map((item) => (
              <li key={item.step}>
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1d1d1f] dark:bg-white text-[19px] font-semibold text-white dark:text-black tabular-nums">
                  {item.step}
                </span>
                <h3 className="mt-5 text-[24px] font-semibold tracking-[-0.02em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {item.title}
                </h3>
                <p className="mx-auto mt-2 max-w-[30ch] text-[17px] leading-snug text-[#6e6e73] dark:text-[#a1a1a6]">
                  {item.desc}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Brands */}
      <section className="py-20 sm:py-28 bg-white dark:bg-black text-center">
        <div className="container-page">
          <h2 className="text-[36px] sm:text-[48px] font-semibold leading-[1.07] tracking-[-0.03em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            Ersatzteile für alle Marken.
          </h2>
          <ul
            translate="no"
            className="notranslate mx-auto mt-10 flex max-w-3xl flex-wrap justify-center gap-x-8 gap-y-4 text-[21px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[#86868b]"
          >
            {supportedManufacturers.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <p className="mx-auto mt-10 max-w-[56ch] text-[14px] leading-relaxed text-[#6e6e73] dark:text-[#a1a1a6]">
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
