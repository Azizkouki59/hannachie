import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  Clock3,
  Database,
  ExternalLink,
  Eye,
  FileText,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { PageHeader } from "@/components/ui";
import { business } from "@/data/site";
import { buildRouteMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRouteMetadata("/datenschutz");

const ANCHORS = [
  { href: "#verantwortlicher", label: "Verantwortlicher" },
  { href: "#hosting", label: "Hosting & Logs" },
  { href: "#whatsapp", label: "Kontakt & WhatsApp" },
  { href: "#google", label: "Google & Standort" },
  { href: "#speicherdauer", label: "Cookies & Speicherdauer" },
  { href: "#rechte", label: "Ihre Rechte" },
];

function NoTx({ children, ltr = false }: { children: React.ReactNode; ltr?: boolean }) {
  return (
    <span translate="no" dir={ltr ? "ltr" : undefined} className="notranslate">
      {children}
    </span>
  );
}

export default function Datenschutz() {
  const { dataProtectionAuthority } = business.legal;

  return (
    <>
      <PageHeader
        title="Datenschutzerklärung"
        intro="Kurz und transparent: Pflichtinformationen gemäß Art. 13 DSGVO und § 25 TDDDG zur Verarbeitung personenbezogener Daten auf hannachi.de."
        readTime="Stand: 2026 · DSGVO & TDDDG"
      />

      <section className="section border-t border-rule dark:border-white/10 bg-white dark:bg-slate-950 text-primary dark:text-slate-100">
        <div className="container-page">
          <div className="mx-auto max-w-3xl space-y-8 leading-relaxed">
            {/* Meta & Jump Anchor Bar */}
            <div className="space-y-3.5 border-b border-rule dark:border-white/10 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-ink-muted dark:text-slate-400">
                <div className="inline-flex items-center gap-2 font-semibold text-primary dark:text-slate-200">
                  <Clock3 size={16} className="text-accent shrink-0" aria-hidden="true" />
                  <span>
                    Datenschutz nach <NoTx>DSGVO</NoTx> &amp; <NoTx>§ 25 TDDDG</NoTx>
                  </span>
                </div>
                <Link
                  href="/impressum"
                  className="inline-flex items-center gap-1.5 font-semibold text-accent dark:text-accent-light hover:underline underline-offset-4"
                >
                  <FileText size={14} className="shrink-0" aria-hidden="true" />
                  <span>Zum Impressum</span>
                </Link>
              </div>

              <nav
                aria-label="Abschnitte der Datenschutzerklärung"
                className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-muted dark:text-slate-300"
              >
                {ANCHORS.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    className="inline-flex min-h-[34px] items-center rounded-[8px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-900 px-3 py-1 hover:border-accent/40 hover:text-accent dark:hover:text-accent-light transition-colors"
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>

            {/* 1. Verantwortliche Stelle */}
            <section
              id="verantwortlicher"
              className="scroll-mt-24 rounded-[14px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-900 p-5 sm:p-7 shadow-card space-y-3"
            >
              <div className="flex items-center gap-2.5 text-accent dark:text-accent-light">
                <ShieldCheck size={20} className="shrink-0" aria-hidden="true" />
                <h2 className="type-heading text-[21px] sm:text-[25px] text-primary dark:text-slate-100">
                  1. Verantwortlicher (<NoTx>Art. 4 Nr. 7 DSGVO</NoTx>)
                </h2>
              </div>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <strong className="font-semibold text-primary dark:text-slate-100">
                  <NoTx>{business.owner}</NoTx>
                </strong>{" "}
                (<NoTx>{business.name}</NoTx> {business.tagline}, {business.legal.legalForm})
                <br />
                <NoTx>{business.street}</NoTx>,{" "}
                <NoTx ltr>
                  {business.zip} {business.city}
                </NoTx>
                , Deutschland
                <br />
                Telefon:{" "}
                <a
                  href={business.phoneHref}
                  dir="ltr"
                  translate="no"
                  className="notranslate inline-block font-semibold text-accent dark:text-accent-light underline underline-offset-4 tabular-nums"
                >
                  {business.phoneDisplay}
                </a>{" "}
                · E-Mail:{" "}
                <a
                  href={`mailto:${business.email}`}
                  dir="ltr"
                  translate="no"
                  className="notranslate inline-block font-semibold text-accent dark:text-accent-light underline underline-offset-4"
                >
                  {business.email}
                </a>
              </p>
            </section>

            {/* 2. Hosting, SSL & lokale Schriftarten */}
            <section id="hosting" className="scroll-mt-24 space-y-3">
              <div className="flex items-center gap-2.5 text-accent dark:text-accent-light">
                <Database size={18} className="shrink-0" aria-hidden="true" />
                <h2 className="type-heading text-[21px] sm:text-[25px] text-primary dark:text-slate-100">
                  2. Hosting, Server-Logfiles &amp; lokale Schriften
                </h2>
              </div>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                Diese Website wird über <NoTx ltr>HTTPS/TLS</NoTx> verschlüsselt ausgeliefert. Beim Aufruf
                erfasst der Webserver automatisch technisch notwendige Verbindungsdaten
                (<NoTx>IP</NoTx>-Adresse, Zeitpunkt, aufgerufene Seite, Browsertyp), um Betriebssicherheit
                und Stabilität zu gewährleisten (
                <strong>
                  <NoTx>Art. 6 Abs. 1 lit. f DSGVO</NoTx>
                </strong>
                ).
                Server-Logfiles werden automatisch nach 7 bis 30 Tagen gelöscht.
              </p>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                Alle Schriftarten sind lokal eingebunden; es erfolgt kein Abruf über externe
                Font-Server.
              </p>
            </section>

            {/* 3. Anfrageformular, Telefon, E-Mail & WhatsApp */}
            <section
              id="whatsapp"
              className="scroll-mt-24 space-y-3.5 rounded-[14px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-900 p-5 sm:p-7 shadow-card"
            >
              <div className="flex items-center gap-2.5 text-accent dark:text-accent-light">
                <MessageCircle size={20} className="shrink-0" aria-hidden="true" />
                <h2 className="type-heading text-[21px] sm:text-[25px] text-primary dark:text-slate-100">
                  3. Kontaktaufnahme, Formular &amp; <NoTx>WhatsApp</NoTx>
                </h2>
              </div>

              <div className="space-y-3 text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Anfrageformular, Telefon &amp; E-Mail:
                  </strong>{" "}
                  Angaben aus Ihrer Anfrage (z. B. Gerät, Anliegen, PLZ/Ort, optional Name und
                  Telefonnummer) verarbeiten wir ausschließlich zur Bearbeitung Ihrer Anfrage
                  und Terminabstimmung (
                  <strong>
                    <NoTx>Art. 6 Abs. 1 lit. b &amp; f DSGVO</NoTx>
                  </strong>
                  ).
                  Eine Weitergabe an unbeteiligte Dritte findet nicht statt.
                </p>

                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    E-Mail-Benachrichtigung &amp; Eingangsbestätigung:
                  </strong>{" "}
                  Nach dem Absenden erhalten wir eine E-Mail mit Ihrer Anfrage. Haben Sie eine
                  E-Mail-Adresse angegeben, senden wir Ihnen eine automatische Eingangsbestätigung.
                  Für den Versand nutzen wir den Dienst{" "}
                  <strong>
                    <NoTx>Resend</NoTx>
                  </strong>{" "}
                  (<NoTx>Resend, Inc., USA</NoTx>; Versand über Server in der EU) als
                  Auftragsverarbeiter auf Grundlage eines Vertrags zur Auftragsverarbeitung und der
                  EU-Standardvertragsklauseln (
                  <strong>
                    <NoTx>Art. 6 Abs. 1 lit. b DSGVO</NoTx>
                  </strong>
                  ).
                </p>

                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Freiwilliger <NoTx>WhatsApp</NoTx>-Kontakt:
                  </strong>{" "}
                  Eine Verbindung zu{" "}
                  <strong>
                    <NoTx>WhatsApp Ireland Limited</NoTx>
                  </strong>{" "}
                  (<NoTx>Meta</NoTx>) entsteht
                  erst, wenn Sie aktiv einen <NoTx>WhatsApp</NoTx>-Button anklicken (
                  <strong>
                    <NoTx>Art. 6 Abs. 1 lit. a &amp; b DSGVO</NoTx>
                  </strong>
                  ). Alternativ erreichen Sie
                  uns jederzeit per Telefon (
                  <a
                    href={business.phoneHref}
                    dir="ltr"
                    translate="no"
                    className="notranslate inline-block font-semibold text-accent underline underline-offset-2 tabular-nums"
                  >
                    {business.phoneDisplay}
                  </a>
                  ) oder E-Mail (
                  <a
                    href={`mailto:${business.email}`}
                    dir="ltr"
                    translate="no"
                    className="notranslate inline-block font-semibold text-accent underline underline-offset-2"
                  >
                    {business.email}
                  </a>
                  ).{" "}
                  <a
                    href="https://www.whatsapp.com/legal/privacy-policy-eea"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-accent underline underline-offset-2"
                  >
                    <span>
                      <NoTx>WhatsApp</NoTx>-Datenschutz (<NoTx>EWR</NoTx>)
                    </span>
                    <ExternalLink size={11} aria-hidden="true" />
                  </a>
                </p>
              </div>
            </section>

            {/* 4. Google Maps, Standort-Erkennung, Bewertungen & externe Links */}
            <section id="google" className="scroll-mt-24 space-y-3">
              <div className="flex items-center gap-2.5 text-accent dark:text-accent-light">
                <MapPin size={18} className="shrink-0" aria-hidden="true" />
                <h2 className="type-heading text-[21px] sm:text-[25px] text-primary dark:text-slate-100">
                  4. <NoTx>Google Maps</NoTx>, Standort-Erkennung &amp; externe Links
                </h2>
              </div>

              <div className="space-y-3 text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Interaktive Karte (<NoTx>Google Maps</NoTx>):
                  </strong>{" "}
                  Karteninhalte von{" "}
                  <strong>
                    <NoTx>Google Ireland Limited</NoTx>
                  </strong>{" "}
                  (<NoTx>Google LLC</NoTx>,{" "}
                  <NoTx>EU-US Data Privacy Framework</NoTx>) werden erst nach Ihrer Einwilligung bzw. Interaktion
                  geladen (
                  <strong>
                    <NoTx>Art. 6 Abs. 1 lit. a DSGVO</NoTx>
                  </strong>
                  , <NoTx>§ 25 TDDDG</NoTx>). Ihre
                  Einstellung können Sie jederzeit über <em>„Cookie-Einstellungen“</em> in der
                  Fußzeile widerrufen.
                </p>

                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Optionale Standort-Erkennung:
                  </strong>{" "}
                  Die Standortabfrage des Browsers erfolgt niemals automatisch, sondern nur
                  nach Ihrem aktiven Klick und Ihrer Browser-Freigabe (
                  <strong>
                    <NoTx>Art. 6 Abs. 1 lit. a DSGVO</NoTx>
                  </strong>
                  ). Koordinaten werden serverseitig
                  in PLZ und Ort umgewandelt (<NoTx>Google Geocoding API</NoTx> /{" "}
                  <NoTx>OpenStreetMap</NoTx>-Fallback), um
                  das Formular bequem vorauszufüllen oder die Entfernung nach{" "}
                  <NoTx>Osnabrück</NoTx>{" "}
                  anzuzeigen.
                </p>

                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Karten ohne Einwilligung (<NoTx>OpenStreetMap</NoTx>):
                  </strong>{" "}
                  Im Anfrageformular (Standortwahl) und auf der Kontaktseite zeigen wir eine
                  Karte, solange Sie <NoTx>Google Maps</NoTx> nicht freigegeben haben.
                  Die Kartenbilder (© <NoTx>OpenStreetMap</NoTx>-Mitwirkende) werden über
                  unseren eigenen Server ausgeliefert. Ihre IP-Adresse wird dabei nicht an{" "}
                  <NoTx>OpenStreetMap</NoTx> oder andere Dritte übertragen; unser Server ruft
                  die Kartenbilder ohne Bezug zu Ihrer Person ab und speichert sie
                  zwischen. Die Karte ist freiwillig; Ihre Adresse können Sie auch per Suche
                  oder Eingabe angeben.
                </p>

                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    <NoTx>Google</NoTx>-Bewertungen &amp; <NoTx>Facebook</NoTx>:
                  </strong>{" "}
                  Öffentliche Bewertungen unseres Profils werden serverseitig ohne
                  Tracking-Cookies bereitgestellt. Der Verweis auf <NoTx>Facebook</NoTx> ist ein reiner
                  externer Link ohne Tracking-Pixel.
                </p>

                <p>
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Externer Ersatzteil-Shop (<NoTx>{business.partsShopPartner}</NoTx>):
                  </strong>{" "}
                  Die Links zum Ersatzteil-Onlineshop sind reine externe Verlinkungen ohne
                  eingebettete Tracking-Skripte. Erst beim aktiven Öffnen gelten die Datenschutz-
                  und Geschäftsbedingungen des externen Shop-Betreibers (<NoTx>Elektro Gundlach</NoTx>{" "}
                  / <NoTx>gundlach-hausgeraete.de</NoTx> bzw. <NoTx>euras</NoTx>).
                </p>
              </div>
            </section>

            {/* 5. Cookies, lokale Speicherung & Speicherdauer */}
            <section id="speicherdauer" className="scroll-mt-24 space-y-3">
              <h2 className="type-heading text-[21px] sm:text-[25px] text-primary dark:text-slate-100">
                5. Cookies, lokale Speicherung (<NoTx>§ 25 TDDDG</NoTx>) &amp; Speicherdauer
              </h2>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                Wir setzen <strong>keine Werbe- oder Tracking-Cookies</strong> ein. Im lokalen
                Speicher Ihres Browsers werden ausschließlich technisch erforderliche
                Einstellungen gespeichert (Farbdesign, Karten-Einwilligung sowie optional ein
                Formular-Entwurf bzw. ein gewählter Ort während Ihrer Sitzung;{" "}
                <strong>
                  <NoTx>§ 25 Abs. 2 Nr. 2 TDDDG</NoTx>
                </strong>
                ).
              </p>
              <p className="text-sm sm:text-base text-ink-muted dark:text-slate-300">
                Personenbezogene Daten werden gelöscht, sobald der Zweck entfällt und keine
                gesetzlichen Aufbewahrungsfristen (z. B. 6 bis 10 Jahre für Kaufbelege nach{" "}
                <NoTx>§ 257 HGB</NoTx>, <NoTx>§ 147 AO</NoTx>) entgegenstehen.
              </p>
            </section>

            {/* 6. Ihre Rechte & Aufsichtsbehörde */}
            <section
              id="rechte"
              className="scroll-mt-24 space-y-4 rounded-[14px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-900 p-5 sm:p-7 shadow-card"
            >
              <div className="flex items-center gap-2.5 text-accent dark:text-accent-light">
                <Eye size={20} className="shrink-0" aria-hidden="true" />
                <h2 className="type-heading text-[21px] sm:text-[25px] text-primary dark:text-slate-100">
                  6. Ihre Rechte nach <NoTx>DSGVO</NoTx>
                </h2>
              </div>
              <div className="grid gap-2 text-xs sm:text-sm text-ink-muted dark:text-slate-300">
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>Auskunft, Berichtigung, Löschung &amp; Einschränkung</strong> (
                    <NoTx>Art. 15–18 DSGVO</NoTx>)
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>Datenübertragbarkeit &amp; Widerspruch</strong> (
                    <NoTx>Art. 20–21 DSGVO</NoTx>)
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong>Widerruf erteilter Einwilligungen</strong> jederzeit mit Wirkung für die Zukunft (
                    <NoTx>Art. 7 Abs. 3 DSGVO</NoTx>)
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-rule dark:border-white/10 space-y-1 text-xs sm:text-sm text-ink-muted dark:text-slate-300">
                <p className="font-semibold text-primary dark:text-slate-100">
                  Beschwerderecht bei der Aufsichtsbehörde (<NoTx>Art. 77 DSGVO</NoTx>):
                </p>
                <p>
                  <NoTx>{dataProtectionAuthority.name}</NoTx>,{" "}
                  <NoTx>{dataProtectionAuthority.street}</NoTx>,{" "}
                  <NoTx ltr>{dataProtectionAuthority.zipCity}</NoTx> · Tel.{" "}
                  <NoTx ltr>
                    <span className="tabular-nums">{dataProtectionAuthority.phone}</span>
                  </NoTx>{" "}
                  ·{" "}
                  <a
                    href={`mailto:${dataProtectionAuthority.email}`}
                    dir="ltr"
                    translate="no"
                    className="notranslate inline-block font-semibold text-accent underline underline-offset-2"
                  >
                    {dataProtectionAuthority.email}
                  </a>{" "}
                  ·{" "}
                  <a
                    href={dataProtectionAuthority.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    translate="no"
                    className="notranslate inline-flex items-center gap-0.5 font-semibold text-accent underline underline-offset-2"
                  >
                    <span>lfd.niedersachsen.de</span>
                    <ExternalLink size={11} aria-hidden="true" />
                  </a>
                </p>
              </div>
            </section>

            <p className="flex justify-end text-[14px]">
              <Link
                href="/impressum"
                className="font-medium text-accent dark:text-accent-light hover:underline underline-offset-4"
              >
                Zum Impressum
              </Link>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
