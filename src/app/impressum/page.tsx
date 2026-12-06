"use client";

import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  FileText,
  Mail,
  MapPin,
  Phone,
  Recycle,
  Scale,
  ShieldCheck,
} from "lucide-react";
import AmbientBackground from "@/components/AmbientBackground";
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

const CARD =
  "scroll-mt-24 rounded-[28px] border border-black/[0.06] dark:border-white/10 bg-white/80 dark:bg-white/[0.03] backdrop-blur-sm p-6 sm:p-8 shadow-[0_1px_0_rgba(0,0,0,0.02),0_20px_40px_-24px_rgba(11,28,61,0.18)]";

export default function Impressum() {
  const { legal } = business;

  return (
    <>
      {/* Premium header */}
      <section className="relative overflow-hidden bg-[#f5f5f7] dark:bg-black">
        <AmbientBackground />
        <div className="container-page relative z-10 pt-16 pb-12 sm:pt-24 sm:pb-16 text-center">
          <p className="text-[15px] font-semibold tracking-[0.18em] uppercase text-[#bf4800] dark:text-[#ff9f0a]">
            Rechtliches
          </p>
          <h1 className="mt-3 text-[44px] sm:text-[64px] lg:text-[72px] font-semibold leading-[1.04] tracking-[-0.035em] text-[#1d1d1f] dark:text-[#f5f5f7]">
            Impressum
          </h1>
          <p className="mx-auto mt-4 max-w-[46ch] text-[17px] sm:text-[19px] text-[#6e6e73] dark:text-[#a1a1a6]">
            Angaben gemäß <NoTx>§ 5 DDG</NoTx> und <NoTx>§ 18 Abs. 2 MStV</NoTx>.
          </p>
        </div>
      </section>

      <section className="relative bg-[#f5f5f7] dark:bg-black pb-20 sm:pb-28 text-primary dark:text-slate-100">
        <div className="container-page">
          <div className="mx-auto max-w-3xl space-y-6 leading-relaxed">
            {/* Original Impressum (wie auf hannachi.de) */}
            <article
              id="impressum"
              className="relative overflow-hidden rounded-[32px] bg-[#0b1c3d] text-white p-7 sm:p-10 shadow-[0_30px_60px_-30px_rgba(11,28,61,0.6)]"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(96,165,250,0.35),transparent_70%)] blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-20 -bottom-28 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,159,10,0.22),transparent_70%)] blur-2xl"
              />
              <div className="relative">
                <p className="text-[14px] font-semibold text-[#ff9f0a]">
                  Elektrohaushaltsgeräte Service &amp; Ersatzteile-Shop Alle Fabricate
                </p>
                <h2 className="mt-4 whitespace-nowrap text-[18px] min-[400px]:text-[20px] sm:text-[26px] font-semibold tracking-[0.22em] sm:tracking-[0.4em] text-white">
                  E R S A T Z T E I L E
                </h2>
                <p className="mt-3 max-w-[60ch] text-[16px] sm:text-[17px] text-white/75">
                  Bei Verschleiß und im Reparaturfall halten wir Ersatzteile von den bekanntesten
                  deutschen Herstellerfirmen bereit. Einzelteile, die zur Reparatur anderer weniger
                  bekannter Markengeräte benötigt werden, fordern wir bei Bedarf umgehend für Sie an.
                </p>

                <div className="mt-8 h-px w-full bg-gradient-to-r from-white/25 via-white/10 to-transparent" />

                <div className="mt-8 grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end">
                  <address className="not-italic text-[17px] sm:text-[19px] leading-[1.6] text-white/90">
                    <strong className="block text-[24px] sm:text-[28px] font-semibold tracking-[-0.02em] text-white">
                      <NoTx>Kamal Hannachi</NoTx>
                    </strong>
                    Elektrohaushaltsgeräte Service &amp; Ersatzteile-Shop.
                    <br />
                    <NoTx>Iburger Straße 5</NoTx>
                    <br />
                    Im Hof
                    <br />
                    <NoTx ltr>49082 Osnabrück</NoTx>
                    <br />
                    Tel.:{" "}
                    <a
                      href={business.phoneHref}
                      dir="ltr"
                      translate="no"
                      className="notranslate tabular-nums underline decoration-white/30 underline-offset-4 hover:decoration-white"
                    >
                      0170/ 349 349 4
                    </a>
                  </address>
                  <div className="flex flex-col gap-2.5 sm:items-end">
                    <a
                      href={business.phoneHref}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-white px-5 text-[15px] font-semibold text-[#0b1c3d] hover:bg-white/90 transition-colors"
                    >
                      <Phone size={15} aria-hidden="true" /> Anrufen
                    </a>
                    <a
                      href={`mailto:${business.email}`}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-white/25 px-5 text-[15px] text-white hover:bg-white/10 transition-colors"
                    >
                      <Mail size={15} aria-hidden="true" />
                      <NoTx ltr>{business.email}</NoTx>
                    </a>
                  </div>
                </div>

                <p className="mt-10 text-[13px] text-white/50">Copyright 2026 - Hannachi.de</p>
              </div>
            </article>

            <div className="flex items-center justify-between gap-3 px-1 pt-6">
              <h2 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                Weitere Pflichtangaben
              </h2>
              <Link
                href="/datenschutz"
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-accent dark:text-accent-light hover:underline"
              >
                <FileText size={14} className="shrink-0" aria-hidden="true" />
                Datenschutz
              </Link>
            </div>

            {/* 1. Unternehmensangaben & Kontakt (§ 5 DDG) */}
            <section
              id="anbieter"
              className={`${CARD} space-y-5`}
            >
              <div className="flex items-center gap-2 text-accent dark:text-accent-light">
                <Building2 size={20} aria-hidden="true" />
                <h2 className="text-[19px] sm:text-[22px] tracking-[-0.02em] font-semibold text-primary dark:text-slate-100">
                  1. Angaben gemäß <NoTx>§ 5 DDG</NoTx> (Diensteanbieter &amp; Kontakt)
                </h2>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 text-sm sm:text-base">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-ink-faint">
                    Unternehmen &amp; Rechtsform
                  </p>
                  <p className="font-semibold text-base sm:text-lg text-primary dark:text-white">
                    <NoTx>{business.name}</NoTx> {business.tagline}
                  </p>
                  <p className="text-ink-muted dark:text-slate-300">
                    Inhaber ({legal.legalForm}):{" "}
                    <strong className="font-semibold text-primary dark:text-slate-100">
                      <NoTx>{business.owner}</NoTx>
                    </strong>
                  </p>
                  <p className="text-xs text-ink-muted dark:text-slate-400">
                    {business.legalLicense} (seit{" "}
                    <NoTx ltr>{business.founded}</NoTx>)
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-ink-faint">
                    Ladungsfähige Geschäftsanschrift
                  </p>
                  <address className="not-italic text-ink-muted dark:text-slate-300 flex items-start gap-2">
                    <MapPin size={16} className="text-accent shrink-0 mt-1" aria-hidden="true" />
                    <span>
                      <NoTx>{business.street}</NoTx>
                      <br />
                      <NoTx ltr>
                        {business.zip} {business.city}
                      </NoTx>
                      <br />
                      Deutschland
                      <br />
                      <span className="text-xs font-semibold text-accent">
                        Termine nach Vereinbarung (kein offener Ladenbetrieb)
                      </span>
                    </span>
                  </address>
                </div>
              </div>

              <div className="border-t border-black/[0.06] dark:border-white/10 pt-5 grid gap-4 sm:grid-cols-2 text-sm sm:text-base">
                <div className="flex items-start gap-2.5">
                  <Phone size={16} className="text-accent shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold text-ink-faint">
                      Telefon &amp; <NoTx>WhatsApp</NoTx>
                    </span>
                    <a
                      href={business.phoneHref}
                      dir="ltr"
                      translate="no"
                      className="notranslate inline-block font-semibold text-primary dark:text-white hover:text-accent transition-colors tabular-nums"
                    >
                      {business.phoneDisplay}
                    </a>
                    <span className="block text-xs text-ink-muted dark:text-slate-400">
                      {business.hours}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Mail size={16} className="text-accent shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold text-ink-faint">
                      Elektronische Post (E-Mail)
                    </span>
                    <a
                      href={`mailto:${business.email}`}
                      dir="ltr"
                      translate="no"
                      className="notranslate inline-block font-semibold text-accent dark:text-accent-light underline underline-offset-4"
                    >
                      {business.email}
                    </a>
                    <span className="block text-xs text-ink-muted dark:text-slate-400">
                      Direkte Kontaktaufnahme ohne kostenpflichtige Hotline
                    </span>
                  </div>
                </div>
              </div>

              {/* Gewerbeanmeldung, Kammer & Umsatzsteuer */}
              <div className="border-t border-black/[0.06] dark:border-white/10 pt-5 space-y-2.5 text-xs sm:text-sm text-ink-muted dark:text-slate-300">
                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Gewerbeanmeldung (<NoTx>§ 14 GewO</NoTx>):
                  </strong>{" "}
                  {legal.tradeAuthority}.
                </p>
                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Zuständige Kammer:
                  </strong>{" "}
                  {legal.chamber}.
                </p>
                {legal.ustIdNr ? (
                  <p>
                    <strong className="font-semibold text-primary dark:text-slate-100">
                      Umsatzsteuer-Identifikationsnummer gemäß <NoTx>§ 27a UStG</NoTx>:
                    </strong>{" "}
                    <span dir="ltr" translate="no" className="notranslate font-mono">
                      {legal.ustIdNr}
                    </span>
                  </p>
                ) : (
                  <p>
                    <strong className="font-semibold text-primary dark:text-slate-100">
                      Steuer- &amp; Rechnungshinweis:
                    </strong>{" "}
                    {legal.vatTransparencyNote}
                  </p>
                )}
                {legal.wirtschaftsIdNr && (
                  <p>
                    <strong className="font-semibold text-primary dark:text-slate-100">
                      Wirtschafts-Identifikationsnummer (W-IdNr.) gemäß <NoTx>§ 139c AO</NoTx>:
                    </strong>{" "}
                    <span dir="ltr" translate="no" className="notranslate font-mono">
                      {legal.wirtschaftsIdNr}
                    </span>
                  </p>
                )}
              </div>
            </section>

            {/* 2. Gewerbeart & Abgrenzung zur Handwerksordnung (HwO) */}
            <section
              id="gewerbe"
              className={`${CARD} space-y-3`}
            >
              <div className="flex items-center gap-2 text-accent dark:text-accent-light">
                <ShieldCheck size={20} aria-hidden="true" />
                <h2 className="text-[19px] sm:text-[22px] tracking-[-0.02em] font-semibold text-primary dark:text-slate-100">
                  2. Gewerbeart (<NoTx>§ 14 GewO</NoTx>) &amp; Abgrenzung zur Handwerksordnung (<NoTx>HwO</NoTx>)
                </h2>
              </div>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <strong className="font-semibold text-primary dark:text-slate-200">
                  Tätigkeitsbereich:
                </strong>{" "}
                <strong>{business.legalLicense}</strong>.
              </p>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <strong className="font-semibold text-primary dark:text-slate-200">
                  Klare Abgrenzung zur <NoTx>Anlage A HwO</NoTx>:
                </strong>{" "}
                {business.hwoDisclaimer}
              </p>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <strong className="font-semibold text-primary dark:text-slate-200">
                  Kein Online-Shop / Preisangaben (<NoTx>PAngV</NoTx>):
                </strong>{" "}
                {legal.pangvNotice}
              </p>
            </section>

            {/* 3. Gesetzliche Gewährleistung (§ 476 BGB) & Schriftliche Verkäufergarantie (§ 479 BGB) */}
            <section
              id="garantie"
              className={`${CARD} space-y-4`}
            >
              <div className="flex items-center gap-2 text-accent dark:text-accent-light">
                <Scale size={20} aria-hidden="true" />
                <h2 className="text-[19px] sm:text-[22px] tracking-[-0.02em] font-semibold text-primary dark:text-slate-100">
                  3. Gesetzliche Mängelrechte (<NoTx>§ 476 BGB</NoTx>) &amp; Verkäufergarantie (<NoTx>§ 479 BGB</NoTx>)
                </h2>
              </div>

              <div className="space-y-3 text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Gesetzliche Gewährleistung (inkl. Gebrauchtwaren):
                  </strong>{" "}
                  {legal.usedGoodsBgb476Note}
                </p>

                <div className="rounded-xl border border-black/[0.06] dark:border-white/10 bg-surface dark:bg-slate-950/60 p-4 sm:p-5 space-y-2.5 text-xs sm:text-sm">
                  <p className="font-semibold text-primary dark:text-white">
                    Pflichtangaben zur freiwilligen schriftlichen Verkäufergarantie (<NoTx>§ 479 BGB</NoTx>)
                  </p>
                  <p className="font-semibold text-primary dark:text-slate-100">
                    {legal.warrantyBgb479.statutoryRightsNotice}
                  </p>
                  <dl className="space-y-2 pt-1">
                    <div>
                      <dt className="font-semibold text-primary dark:text-slate-200">
                        Garantiegeber:
                      </dt>
                      <dd>{legal.warrantyBgb479.guarantor}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-primary dark:text-slate-200">
                        Räumlicher Geltungsbereich:
                      </dt>
                      <dd>{legal.warrantyBgb479.territorialScope}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-primary dark:text-slate-200">
                        Dauer &amp; Inhalt der Garantie:
                      </dt>
                      <dd>{legal.warrantyBgb479.durationAndContent}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-primary dark:text-slate-200">
                        Verfahren zur Geltendmachung:
                      </dt>
                      <dd>{legal.warrantyBgb479.claimProcedure}</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </section>

            {/* 4. Hinweise nach ElektroG (§ 17 ElektroG) */}
            <section
              id="elektrog"
              className={`${CARD} space-y-3`}
            >
              <div className="flex items-center gap-2 text-accent dark:text-accent-light">
                <Recycle size={20} aria-hidden="true" />
                <h2 className="text-[19px] sm:text-[22px] tracking-[-0.02em] font-semibold text-primary dark:text-slate-100">
                  4. Hinweise zur Altgeräteentsorgung (<NoTx>§ 17 ElektroG</NoTx>)
                </h2>
              </div>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                {legal.elektroG.disposalNotice}
              </p>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                {legal.elektroG.returnOptions}
              </p>
              <p className="text-xs sm:text-sm text-ink-muted dark:text-slate-400">
                <strong className="font-semibold text-primary dark:text-slate-200">
                  Datenschutz bei Altgeräten:
                </strong>{" "}
                {legal.elektroG.dataDeletionNotice}
              </p>
            </section>

            {/* 5. Inhaltlich Verantwortlicher (§ 18 Abs. 2 MStV) */}
            <div className={`${CARD} space-y-2`}>
              <h2 className="text-[19px] sm:text-[22px] tracking-[-0.02em] font-semibold text-primary dark:text-slate-100">
                5. Verantwortlich für den Inhalt nach <NoTx>§ 18 Abs. 2 MStV</NoTx>
              </h2>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <NoTx>{business.owner}</NoTx>
                <br />
                <NoTx>{business.street}</NoTx>,{" "}
                <NoTx ltr>
                  {business.zip} {business.city}
                </NoTx>
                , Deutschland
              </p>
            </div>

            {/* 6. Unabhängiger Handel & Markenhinweis */}
            <div className={`${CARD} space-y-2`}>
              <h2 className="text-[19px] sm:text-[22px] tracking-[-0.02em] font-semibold text-primary dark:text-slate-100">
                6. Unabhängiger Fachhandel &amp; Markenhinweis
              </h2>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <NoTx>{business.name}</NoTx> {business.tagline} ist ein unabhängiger Fachhandelsbetrieb (
                <strong>
                  Handelsgewerbe gemäß <NoTx>§ 14 GewO</NoTx>
                </strong>
                ) für Elektrohaushaltsgeräte, persönliche Fachberatung, Original-Ersatzteile und ausgewählte Markengeräte auf
                Anfrage und kein autorisierter Werkskundendienst der genannten Hersteller. Alle
                aufgeführten Marken-, Produkt- und Herstellerbezeichnungen sind Eigentum der
                jeweiligen Rechteinhaber und dienen ausschließlich der eindeutigen Identifikation
                passender Original-Ersatzteile (z. B. nach Typenschild) sowie ausgewählter
                Markengeräte auf Anfrage.
              </p>
            </div>

            {/* 7. Verbraucherstreitbeilegung (§ 36 VSBG) — bewusst ohne abgeschaltete EU-OS-Plattform */}
            <section id="streitbeilegung" className={`${CARD} space-y-2`}>
              <h2 className="text-[19px] sm:text-[22px] tracking-[-0.02em] font-semibold text-primary dark:text-slate-100">
                7. Verbraucherstreitbeilegung (<NoTx>§ 36 VSBG</NoTx>)
              </h2>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                Wir sind weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer
                Verbraucherschlichtungsstelle teilzunehmen. Bei Rückfragen oder Anliegen wenden Sie
                sich bitte direkt an Inhaber <NoTx>{business.owner}</NoTx> (
                <NoTx ltr>{business.email}</NoTx> /{" "}
                <NoTx ltr>{business.phoneDisplay}</NoTx>).
              </p>
            </section>

            {/* 8. Haftung für Inhalte, Links, Fremdbewertungen & Urheberrecht */}
            <div className={`${CARD} space-y-4 text-xs sm:text-sm text-ink-muted dark:text-slate-400`}>
              <div>
                <h3 className="font-semibold text-primary dark:text-slate-200">
                  Haftung für Inhalte &amp; externe Links
                </h3>
                <p className="mt-1">
                  Als Diensteanbieter sind wir gemäß den allgemeinen Gesetzen für eigene Inhalte auf
                  diesen Seiten verantwortlich. Für Inhalte externer Websites Dritter (z. B.{" "}
                  <NoTx>Google Maps</NoTx>, <NoTx>WhatsApp</NoTx> oder{" "}
                  <NoTx>Facebook</NoTx>), auf die direkt oder indirekt
                  verwiesen wird, übernehmen wir keine Gewähr; verantwortlich ist stets der
                  jeweilige Anbieter.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-primary dark:text-slate-200">
                  Hinweis zu <NoTx>Google-Maps</NoTx>-Kundenbewertungen
                </h3>
                <p className="mt-1">
                  Auf dieser Website dargestellte Kundenrezensionen sind Auszüge öffentlich
                  einsehbarer Bewertungen Dritter auf <NoTx>Google Maps</NoTx> und geben ausschließlich die
                  persönlichen Eindrücke der jeweiligen Verfasser wieder. Sie stellen kein Angebot
                  handwerklicher Reparaturleistungen dar.
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-primary dark:text-slate-200">Urheberrecht</h3>
                <p className="mt-1">
                  Die durch den Seitenbetreiber erstellten Inhalte, Texte und Fotografien auf diesen
                  Seiten unterliegen dem deutschen Urheberrecht. Eine Vervielfältigung oder
                  Verwendung bedarf der vorherigen schriftlichen Zustimmung des Inhabers.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
