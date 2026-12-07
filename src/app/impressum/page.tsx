"use client";

import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { business } from "@/data/site";
import { buildRouteMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRouteMetadata("/impressum");

function NoTx({ children, ltr = false }: { children: React.ReactNode; ltr?: boolean }) {
  return (
    <span translate="no" dir={ltr ? "ltr" : undefined} className="notranslate">
      {children}
    </span>
  );
}

/** Eine Zeile im Pflichtangaben-Raster: Bezeichnung links, Wert rechts. */
function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:py-5 sm:grid-cols-[15rem_1fr] sm:gap-8">
      <dt className="text-[14px] font-medium text-ink-faint dark:text-slate-500">{label}</dt>
      <dd className="text-[16px] leading-relaxed text-ink dark:text-slate-200">{children}</dd>
    </div>
  );
}

export default function Impressum() {
  const { legal } = business;

  return (
    <>
      <section className="bg-white dark:bg-slate-950">
        <div className="container-page pt-14 pb-10 sm:pt-20 sm:pb-12">
          <div className="mx-auto max-w-3xl">
            <p className="text-[14px] font-semibold text-accent dark:text-accent-light">
              Rechtliches
            </p>
            <h1 className="type-display mt-3 text-[44px] sm:text-[60px] leading-[1.02] text-ink dark:text-white">
              Impressum
            </h1>
            <p className="mt-4 text-[17px] text-ink-muted dark:text-slate-400">
              Angaben gemäß <NoTx>§ 5 DDG</NoTx>
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-slate-950 pb-20 sm:pb-28">
        <div className="container-page">
          <div className="mx-auto max-w-3xl space-y-8">
            {/* Original-Impressum (wie auf hannachi.de) */}
            <article
              id="impressum"
              className="rounded-[14px] bg-primary text-white p-7 sm:p-10 dark:bg-[#0b0f14] dark:ring-1 dark:ring-white/10"
            >
              <div className="grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end">
                <address className="not-italic text-[17px] sm:text-[18px] leading-[1.65] text-white/85">
                  <strong className="block text-[26px] sm:text-[30px] font-semibold tracking-[-0.02em] text-white">
                    <NoTx>{business.owner}</NoTx>
                  </strong>
                  Elektrohaushaltsgeräte Service &amp; Ersatzteile-Shop
                  <br />
                  <NoTx>{business.street}</NoTx>
                  <br />
                  <NoTx ltr>
                    {business.zip} {business.city}
                  </NoTx>
                </address>

                <div className="flex flex-col gap-2.5 sm:items-end">
                  <a
                    href={business.phoneHref}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-white px-5 text-[15px] font-semibold text-ink hover:bg-white/90 transition-colors"
                  >
                    <Phone size={15} aria-hidden="true" />
                    <NoTx ltr>{business.phoneDisplay}</NoTx>
                  </a>
                  <a
                    href={`mailto:${business.email}`}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] border border-white/25 px-5 text-[15px] text-white hover:bg-white/10 transition-colors"
                  >
                    <Mail size={15} aria-hidden="true" />
                    <NoTx ltr>{business.email}</NoTx>
                  </a>
                </div>
              </div>
            </article>

            {/* Pflichtangaben */}
            <dl
              id="anbieter"
              className="divide-y divide-rule dark:divide-white/10 border-y border-rule dark:border-white/10"
            >
              <Row label="Inhaber">
                <NoTx>{business.owner}</NoTx> ({legal.legalForm})
              </Row>
              <Row label="Anschrift">
                <NoTx>{business.street}</NoTx>
                <br />
                <NoTx ltr>
                  {business.zip} {business.city}
                </NoTx>
                , Deutschland
              </Row>
              <Row label="Kontakt">
                Telefon:{" "}
                <a
                  href={business.phoneHref}
                  dir="ltr"
                  translate="no"
                  className="notranslate tabular-nums hover:text-accent dark:hover:text-accent-light"
                >
                  {business.phoneDisplay}
                </a>
                <br />
                E-Mail:{" "}
                <a
                  href={`mailto:${business.email}`}
                  dir="ltr"
                  translate="no"
                  className="notranslate text-accent dark:text-accent-light underline decoration-1 underline-offset-4 decoration-current/35 hover:decoration-current"
                >
                  {business.email}
                </a>
              </Row>
              {legal.ustIdNr && (
                <Row label={<>USt-IdNr. (<NoTx>§ 27a UStG</NoTx>)</>}>
                  <NoTx ltr>{legal.ustIdNr}</NoTx>
                </Row>
              )}
              {legal.wirtschaftsIdNr && (
                <Row label={<>W-IdNr. (<NoTx>§ 139c AO</NoTx>)</>}>
                  <NoTx ltr>{legal.wirtschaftsIdNr}</NoTx>
                </Row>
              )}
              <Row label={<>Verantwortlich nach <NoTx>§ 18 Abs. 2 MStV</NoTx></>}>
                <NoTx>{business.owner}</NoTx>, Anschrift wie oben
              </Row>
              <Row label="Verbraucher­streitbeilegung">
                Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer
                Verbraucherschlichtungsstelle teilzunehmen.
              </Row>
            </dl>

            <p className="flex flex-wrap items-center justify-between gap-3 text-[14px] text-ink-faint dark:text-slate-500">
              <span>© {new Date().getFullYear()} Hannachi.de</span>
              <Link
                href="/datenschutz"
                className="font-medium text-accent dark:text-accent-light hover:underline underline-offset-4"
              >
                Datenschutzerklärung
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
