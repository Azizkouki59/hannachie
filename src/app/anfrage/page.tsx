"use client";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, MessageSquareText, PackageSearch } from "lucide-react";
import { PageHeader } from "@/components/ui";
import RepairForm from "@/components/RepairForm";
import { buildRouteMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRouteMetadata("/anfrage");

export default function AnfragePage({
  searchParams,
}: {
  searchParams?: { geraet?: string; symptom?: string };
}) {
  const geraetParam = searchParams?.geraet || "";
  const symptomParam = searchParams?.symptom || "";

  return (
    <>
      <PageHeader
        title="Kurz und direkt anfragen"
        intro="Tragen Sie einfach Name, Gerät und Ihr Anliegen ein, anschließend öffnet sich direkt Ihr WhatsApp-Chat mit Kamal Hannachi."
      />

      <section className="py-8 sm:py-14 bg-surface dark:bg-slate-950">
        <div className="container-page">
          <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
          <RepairForm
            defaultDevice={geraetParam}
            defaultSymptom={symptomParam}
            defaultMode="repair"
          />

          <div className="grid gap-4 sm:gap-5 sm:grid-cols-3">
            <div className="rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-6 text-left">
              <MessageSquareText size={18} className="text-accent dark:text-accent-light mb-3" aria-hidden="true" />
              <p className="font-semibold text-[17px] text-primary dark:text-slate-100">1. Persönlich beraten</p>
              <p className="mt-1 text-[14px] text-ink-muted leading-relaxed">
                Ihre Nachricht landet direkt bei Inhaber{" "}
                <span translate="no" className="notranslate">
                  Kamal Hannachi
                </span>
                , ganz ohne Umwege.
              </p>
            </div>
            <div className="rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-6 text-left">
              <PackageSearch size={18} className="text-accent dark:text-accent-light mb-3" aria-hidden="true" />
              <p className="font-semibold text-[17px] text-primary dark:text-slate-100">2. Passendes Teil finden</p>
              <p className="mt-1 text-[14px] text-ink-muted leading-relaxed">
                Mit dem Typenschild (
                <span translate="no" className="notranslate">
                  E-Nr.
                </span>
                ) suche ich genau das richtige Originalteil heraus.
              </p>
            </div>
            <div className="rounded-[28px] border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-6 text-left">
              <CalendarCheck size={18} className="text-accent dark:text-accent-light mb-3" aria-hidden="true" />
              <p className="font-semibold text-[17px] text-primary dark:text-slate-100">3. Termin abstimmen</p>
              <p className="mt-1 text-[14px] text-ink-muted leading-relaxed">
                Wir machen in Ruhe eine Zeit zum Abholen oder Besprechen in{" "}
                <span translate="no" className="notranslate">
                  Osnabrück
                </span>{" "}
                aus.
              </p>
            </div>
          </div>

          <div className="text-center pt-1">
            <Link
              href="/#3d-explorer"
              className="inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-semibold text-accent dark:text-accent-light hover:underline"
            >
              <span>Ersatzteil im 3D-Modell finden</span>
              <ArrowRight size={14} className="shrink-0" />
            </Link>
          </div>
          </div>
        </div>
      </section>
    </>
  );
}
