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
        title="Einfach anfragen"
        intro="Kurz ausfüllen — Name, Gerät, Problem und E-Mail eingeben und direkt per WhatsApp senden."
      />

      <section className="py-8 sm:py-14 bg-[#f5f5f7] dark:bg-[#0a0a0a]">
        <div className="container-page">
          <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
          <RepairForm
            defaultDevice={geraetParam}
            defaultSymptom={symptomParam}
            defaultMode="repair"
          />

          <div className="grid gap-4 sm:gap-5 sm:grid-cols-3">
            <div className="rounded-[28px] bg-white dark:bg-[#1d1d1f] p-6 text-left">
              <MessageSquareText size={18} className="text-[#1d1d1f] dark:text-white mb-3" aria-hidden="true" />
              <p className="font-semibold text-[17px] text-primary dark:text-slate-100">1. Beratung</p>
              <p className="mt-1 text-[14px] text-ink-muted leading-relaxed">
                Direkt mit Inhaber{" "}
                <span translate="no" className="notranslate">
                  Kamal Hannachi
                </span>
                .
              </p>
            </div>
            <div className="rounded-[28px] bg-white dark:bg-[#1d1d1f] p-6 text-left">
              <PackageSearch size={18} className="text-[#1d1d1f] dark:text-white mb-3" aria-hidden="true" />
              <p className="font-semibold text-[17px] text-primary dark:text-slate-100">2. Ersatzteilsuche</p>
              <p className="mt-1 text-[14px] text-ink-muted leading-relaxed">
                Passgenau nach Typenschild (
                <span translate="no" className="notranslate">
                  E-Nr.
                </span>
                ).
              </p>
            </div>
            <div className="rounded-[28px] bg-white dark:bg-[#1d1d1f] p-6 text-left">
              <CalendarCheck size={18} className="text-[#1d1d1f] dark:text-white mb-3" aria-hidden="true" />
              <p className="font-semibold text-[17px] text-primary dark:text-slate-100">3. Termin</p>
              <p className="mt-1 text-[14px] text-ink-muted leading-relaxed">
                Nach Vereinbarung in{" "}
                <span translate="no" className="notranslate">
                  Osnabrück
                </span>
                .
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
