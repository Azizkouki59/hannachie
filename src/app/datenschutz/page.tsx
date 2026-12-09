import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, FileText } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { business } from "@/data/site";
import { buildRouteMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRouteMetadata("/datenschutz");

const STAND = "Dezember 2026";

const ANCHORS = [
  { href: "#verantwortlicher", label: "Verantwortlicher" },
  { href: "#hosting", label: "Hosting" },
  { href: "#anfrage", label: "Anfrage & Kontakt" },
  { href: "#google", label: "Karten & Standort" },
  { href: "#speicher", label: "Cookies" },
  { href: "#rechte", label: "Ihre Rechte" },
];

function NoTx({ children, ltr = false }: { children: React.ReactNode; ltr?: boolean }) {
  return (
    <span translate="no" dir={ltr ? "ltr" : undefined} className="notranslate">
      {children}
    </span>
  );
}

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 space-y-3">
      <h2 className="type-heading text-[21px] sm:text-[25px] text-primary dark:text-slate-100">
        {title}
      </h2>
      <div className="space-y-3 text-sm sm:text-base text-ink-muted dark:text-slate-300">
        {children}
      </div>
    </section>
  );
}

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-0.5 font-semibold text-accent dark:text-accent-light underline underline-offset-2"
    >
      <span>{children}</span>
      <ExternalLink size={11} aria-hidden="true" />
    </a>
  );
}

const linkClass =
  "notranslate inline-block font-semibold text-accent dark:text-accent-light underline underline-offset-2";

export default function Datenschutz() {
  const { dataProtectionAuthority: lfd } = business.legal;

  const phone = (
    <a href={business.phoneHref} dir="ltr" translate="no" className={`${linkClass} tabular-nums`}>
      {business.phoneDisplay}
    </a>
  );
  const mail = (
    <a href={`mailto:${business.email}`} dir="ltr" translate="no" className={linkClass}>
      {business.email}
    </a>
  );

  return (
    <>
      <PageHeader
        title="Datenschutzerklärung"
        intro="Hier erklären wir in einfachen Worten, welche Daten wir auf dieser Website verarbeiten, warum wir das tun und welche Rechte Sie haben."
        readTime={`Stand: ${STAND}`}
      />

      <section className="section border-t border-rule dark:border-white/10 bg-white dark:bg-slate-950 text-primary dark:text-slate-100">
        <div className="container-page">
          <div className="mx-auto max-w-3xl space-y-9 leading-relaxed">
            {/* Kurzfassung & Sprungmarken */}
            <div className="space-y-4 border-b border-rule dark:border-white/10 pb-6">
              <div className="rounded-[14px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-900 p-5 sm:p-6 text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <p className="font-semibold text-primary dark:text-slate-100">Das Wichtigste in Kürze</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  <li>Keine Werbe-, Analyse- oder Tracking-Cookies.</li>
                  <li>Ihre Anfrage nutzen wir nur, um Ihnen zu helfen. Wir verkaufen keine Daten.</li>
                  <li>
                    <NoTx>Google Maps</NoTx> lädt nur, wenn Sie zustimmen.
                  </li>
                  <li>Sie können jederzeit Auskunft verlangen oder Ihre Daten löschen lassen.</li>
                </ul>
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
                <Link
                  href="/impressum"
                  className="inline-flex min-h-[34px] items-center gap-1.5 px-2 font-semibold text-accent dark:text-accent-light hover:underline underline-offset-4"
                >
                  <FileText size={14} className="shrink-0" aria-hidden="true" />
                  <span>Impressum</span>
                </Link>
              </nav>
            </div>

            {/* 1 */}
            <Section id="verantwortlicher" title="1. Wer ist verantwortlich?">
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  <NoTx>{business.owner}</NoTx>
                </strong>{" "}
                (<NoTx>{business.name}</NoTx> {business.tagline})
                <br />
                <NoTx>{business.street}</NoTx>,{" "}
                <NoTx ltr>
                  {business.zip} {business.city}
                </NoTx>
                , Deutschland
                <br />
                Telefon: {phone} · E-Mail: {mail}
              </p>
              <p>
                Einen Datenschutzbeauftragten müssen wir als kleiner Betrieb nicht benennen. Bei
                Fragen zum Datenschutz wenden Sie sich bitte direkt an uns.
              </p>
            </Section>

            {/* 2 */}
            <Section id="hosting" title="2. Aufruf der Website & Hosting">
              <p>
                Unsere Website läuft bei{" "}
                <strong>
                  <NoTx>Cloudflare</NoTx>
                </strong>{" "}
                (<NoTx>Cloudflare, Inc.</NoTx>, USA). Beim Aufruf werden technisch notwendige Daten
                verarbeitet: IP-Adresse, Datum und Uhrzeit, aufgerufene Seite und Browsertyp. Das
                ist nötig, damit die Seite angezeigt wird und sicher läuft (z. B. Schutz vor
                Angriffen). Rechtsgrundlage ist unser berechtigtes Interesse an einer sicheren
                Website (<NoTx>Art. 6 Abs. 1 lit. f DSGVO</NoTx>).
              </p>
              <p>
                Mit <NoTx>Cloudflare</NoTx> besteht ein Vertrag zur Auftragsverarbeitung (
                <NoTx>Art. 28 DSGVO</NoTx>). <NoTx>Cloudflare</NoTx> ist nach dem{" "}
                <NoTx>EU-US Data Privacy Framework</NoTx> zertifiziert; eine Übermittlung in die USA
                ist damit nach dem Angemessenheitsbeschluss der EU-Kommission zulässig (
                <NoTx>Art. 45 DSGVO</NoTx>). Die Daten werden nur kurz gespeichert und dann
                automatisch gelöscht.{" "}
                <Ext href="https://www.cloudflare.com/de-de/privacypolicy/">
                  Datenschutz bei <NoTx>Cloudflare</NoTx>
                </Ext>
              </p>
              <p>
                Die Verbindung ist per <NoTx ltr>HTTPS</NoTx> verschlüsselt. Alle Schriftarten sind
                auf unserem Server gespeichert – es werden keine Schriften von Google oder anderen
                Anbietern geladen.
              </p>
            </Section>

            {/* 3 */}
            <Section id="anfrage" title="3. Anfrageformular, WhatsApp, E-Mail & Telefon">
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  Welche Daten?
                </strong>{" "}
                Name, Telefonnummer, auf Wunsch Ihre E-Mail-Adresse, die Beschreibung Ihres
                Anliegens bzw. Fehlers und ggf. das Gerät. Name, Telefon und Beschreibung brauchen
                wir, um Ihnen antworten zu können. Ohne diese Angaben können wir die Anfrage über
                das Formular nicht bearbeiten – Sie können uns aber jederzeit einfach anrufen.
              </p>
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  Wofür und auf welcher Grundlage?
                </strong>{" "}
                Nur zur Bearbeitung Ihrer Anfrage, für Rückfragen, Angebote und Termine (
                <NoTx>Art. 6 Abs. 1 lit. b DSGVO</NoTx>; bei allgemeinen Fragen unser berechtigtes
                Interesse, Anfragen zu beantworten, <NoTx>Art. 6 Abs. 1 lit. f DSGVO</NoTx>). Wir
                geben Ihre Daten nicht an Dritte weiter und nutzen sie nicht für Werbung.
              </p>
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  Was passiert beim Absenden?
                </strong>{" "}
                Ihre Anfrage wird bei unserem Hoster <NoTx>Cloudflare</NoTx> (siehe Nr. 2)
                gespeichert, damit wir sie bearbeiten können. Wir erhalten außerdem eine
                Benachrichtigung per E-Mail; haben Sie eine E-Mail-Adresse angegeben, bekommen Sie
                eine Eingangsbestätigung. Für den E-Mail-Versand nutzen wir{" "}
                <NoTx>Resend</NoTx> (<NoTx>Resend, Inc.</NoTx>, USA; Versand über Server in der
                EU) als Auftragsverarbeiter (<NoTx>Art. 28 DSGVO</NoTx>, abgesichert durch
                EU-Standardvertragsklauseln, <NoTx>Art. 46 DSGVO</NoTx>).
              </p>
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  <NoTx>WhatsApp</NoTx> oder E-Mail-Programm:
                </strong>{" "}
                Je nach Ihrer Wahl öffnet sich <NoTx>WhatsApp</NoTx> oder Ihr eigenes
                E-Mail-Programm mit der fertigen Nachricht. Sie entscheiden selbst, ob Sie sie
                absenden. Bei <NoTx>WhatsApp</NoTx> ist{" "}
                <NoTx>WhatsApp Ireland Limited</NoTx> (<NoTx>Meta</NoTx>) beteiligt; dort gelten
                deren Datenschutzbestimmungen{" "}
                <Ext href="https://www.whatsapp.com/legal/privacy-policy-eea">
                  <NoTx>WhatsApp</NoTx>-Datenschutz
                </Ext>
                . Wenn Sie <NoTx>WhatsApp</NoTx> nicht nutzen möchten, wählen Sie E-Mail oder
                rufen Sie uns an: {phone}.
              </p>
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  Direkter Kontakt:
                </strong>{" "}
                Wenn Sie uns anrufen, eine E-Mail oder eine <NoTx>WhatsApp</NoTx>-Nachricht
                schicken, verwenden wir Ihre Angaben ebenfalls nur zur Bearbeitung Ihres Anliegens.
              </p>
            </Section>

            {/* 4 */}
            <Section id="google" title="4. Karten, Standort, Bewertungen & Links">
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  <NoTx>Google Maps</NoTx> (nur mit Ihrer Zustimmung):
                </strong>{" "}
                Die Google-Karte wird erst geladen, wenn Sie zustimmen. Dann werden u. a. Ihre
                IP-Adresse und Nutzungsdaten an <NoTx>Google Ireland Limited</NoTx> (Irland) und
                ggf. an <NoTx>Google LLC</NoTx> (USA, zertifiziert nach dem{" "}
                <NoTx>EU-US Data Privacy Framework</NoTx>) übertragen. Rechtsgrundlage ist Ihre
                Einwilligung (<NoTx>Art. 6 Abs. 1 lit. a DSGVO</NoTx>,{" "}
                <NoTx>§ 25 Abs. 1 TDDDG</NoTx>). Sie können sie jederzeit über „Cookie-Einstellungen“
                unten auf der Seite widerrufen.{" "}
                <Ext href="https://policies.google.com/privacy?hl=de">
                  Datenschutz bei <NoTx>Google</NoTx>
                </Ext>
              </p>
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  Karte ohne Zustimmung:
                </strong>{" "}
                Ohne Zustimmung zeigen wir eine Karte von <NoTx>OpenStreetMap</NoTx> (©{" "}
                <NoTx>OpenStreetMap</NoTx>-Mitwirkende). Die Kartenbilder kommen über unseren
                eigenen Server – Ihre IP-Adresse wird dabei nicht an <NoTx>OpenStreetMap</NoTx>{" "}
                übertragen.
              </p>
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  Standort ermitteln (freiwillig):
                </strong>{" "}
                Nur wenn Sie auf den Standort-Button tippen und es im Browser erlauben, wird Ihr
                Standort abgefragt. Die Koordinaten schickt unser Server an die{" "}
                <NoTx>Google Geocoding API</NoTx> bzw. an <NoTx>OpenStreetMap</NoTx> (
                <NoTx>Nominatim</NoTx>), um daraus Ort und PLZ zu ermitteln – Ihre IP-Adresse wird
                dabei nicht weitergegeben. Rechtsgrundlage ist Ihre Einwilligung (
                <NoTx>Art. 6 Abs. 1 lit. a DSGVO</NoTx>). Der Ort wird nur bis zum Schließen des
                Browser-Tabs gespeichert.
              </p>
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  <NoTx>Google</NoTx>-Bewertungen:
                </strong>{" "}
                Unsere öffentlichen <NoTx>Google</NoTx>-Bewertungen lädt unser Server. Ihr Browser
                baut dafür keine Verbindung zu <NoTx>Google</NoTx> auf; Profilbilder laden wir
                nicht.
              </p>
              <p>
                <strong className="font-semibold text-primary dark:text-slate-100">
                  Links zu anderen Seiten:
                </strong>{" "}
                Links z. B. zu <NoTx>Google</NoTx>, <NoTx>Facebook</NoTx> oder zum
                Ersatzteil-Shop (<NoTx>{business.partsShopPartner}</NoTx>) sind normale Links ohne
                Tracking. Erst wenn Sie darauf klicken, gelten die Datenschutzregeln der anderen
                Seite.
              </p>
            </Section>

            {/* 5 */}
            <Section id="speicher" title="5. Cookies & Speicherung im Browser">
              <p>
                Wir verwenden <strong>keine Werbe-, Analyse- oder Tracking-Cookies</strong>. In
                Ihrem Browser speichern wir nur, was für die Funktion nötig ist (
                <NoTx>§ 25 Abs. 2 Nr. 2 TDDDG</NoTx>):
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Hell-/Dunkel-Modus und Ihre Auswahl im Cookie-Hinweis,</li>
                <li>
                  ein angefangener Formular-Entwurf (wird nach dem Absenden oder spätestens nach 7
                  Tagen gelöscht),
                </li>
                <li>ein ermittelter Ort (nur bis zum Schließen des Tabs).</li>
              </ul>
              <p>Sie können diese Daten jederzeit in Ihren Browser-Einstellungen löschen.</p>
            </Section>

            {/* 6 */}
            <Section id="speicherdauer" title="6. Wie lange speichern wir Daten?">
              <p>
                Wir löschen Ihre Daten, sobald sie für Ihre Anfrage nicht mehr gebraucht werden.
                Kommt ein Auftrag oder Kauf zustande, müssen wir Rechnungen und Belege nach dem
                Gesetz aufbewahren (je nach Unterlage 6 bis 10 Jahre,{" "}
                <NoTx>§ 147 AO</NoTx>, <NoTx>§ 257 HGB</NoTx>). Diese Daten werden in dieser Zeit
                gesperrt und danach gelöscht.
              </p>
              <p>
                Wir treffen keine automatisierten Entscheidungen und erstellen keine Profile (
                <NoTx>Art. 22 DSGVO</NoTx>).
              </p>
            </Section>

            {/* 7 */}
            <section
              id="rechte"
              className="scroll-mt-24 space-y-4 rounded-[14px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-900 p-5 sm:p-7 shadow-card"
            >
              <h2 className="type-heading text-[21px] sm:text-[25px] text-primary dark:text-slate-100">
                7. Ihre Rechte
              </h2>
              <div className="space-y-3 text-sm sm:text-base text-ink-muted dark:text-slate-300">
                <p>Sie haben jederzeit kostenlos das Recht auf:</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>
                    Auskunft über Ihre gespeicherten Daten (<NoTx>Art. 15 DSGVO</NoTx>),
                  </li>
                  <li>
                    Berichtigung falscher Daten (<NoTx>Art. 16 DSGVO</NoTx>),
                  </li>
                  <li>
                    Löschung (<NoTx>Art. 17 DSGVO</NoTx>) und Einschränkung der Verarbeitung (
                    <NoTx>Art. 18 DSGVO</NoTx>),
                  </li>
                  <li>
                    Datenübertragbarkeit (<NoTx>Art. 20 DSGVO</NoTx>),
                  </li>
                  <li>
                    Widerruf einer Einwilligung mit Wirkung für die Zukunft (
                    <NoTx>Art. 7 Abs. 3 DSGVO</NoTx>).
                  </li>
                </ul>
                <p className="rounded-[10px] border border-accent/30 bg-white dark:bg-slate-950 p-4">
                  <strong className="font-semibold text-primary dark:text-slate-100">
                    Widerspruchsrecht (<NoTx>Art. 21 DSGVO</NoTx>):
                  </strong>{" "}
                  Verarbeiten wir Daten auf Grundlage unseres berechtigten Interesses (
                  <NoTx>Art. 6 Abs. 1 lit. f DSGVO</NoTx>), können Sie aus Gründen, die sich aus
                  Ihrer besonderen Situation ergeben, jederzeit widersprechen.
                </p>
                <p>
                  Eine kurze Nachricht an {mail} oder ein Anruf unter {phone} genügt.
                </p>
              </div>

              <div className="pt-3 border-t border-rule dark:border-white/10 space-y-1 text-xs sm:text-sm text-ink-muted dark:text-slate-300">
                <p className="font-semibold text-primary dark:text-slate-100">
                  Beschwerde bei der Aufsichtsbehörde (<NoTx>Art. 77 DSGVO</NoTx>):
                </p>
                <p>
                  <NoTx>{lfd.name}</NoTx>, <NoTx>{lfd.street}</NoTx>,{" "}
                  <NoTx ltr>{lfd.zipCity}</NoTx> · Tel.{" "}
                  <NoTx ltr>
                    <span className="tabular-nums">{lfd.phone}</span>
                  </NoTx>{" "}
                  ·{" "}
                  <a href={`mailto:${lfd.email}`} dir="ltr" translate="no" className={linkClass}>
                    {lfd.email}
                  </a>{" "}
                  · <Ext href={lfd.website}>lfd.niedersachsen.de</Ext>
                </p>
              </div>
            </section>

            <p className="flex flex-wrap justify-between gap-3 text-[14px] text-ink-muted dark:text-slate-400">
              <span>Stand: {STAND}</span>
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
