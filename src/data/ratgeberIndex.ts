// Ratgeber (Blog): Übersicht der Artikel, nur Kopfdaten.
//
// Diese Datei ist klein und wird von Routing, SEO und strukturierten Daten
// direkt geladen (auch auf der Startseite). Die Artikeltexte stehen in
// src/data/ratgeber.ts und werden nur auf den Ratgeber-Seiten geladen.
// Neuer Artikel: hier Kopfdaten anhängen UND Text in ratgeber.ts ergänzen.

export const RATGEBER_PATH = "/ratgeber";

export type RatgeberMeta = {
  slug: string;
  /** Überschrift auf der Seite (h1). */
  title: string;
  /** <title> für Google, max. ca. 60 Zeichen. */
  seoTitle: string;
  /** Meta-Beschreibung, ca. 120–155 Zeichen. */
  description: string;
  /** ISO-Datum (YYYY-MM-DD). */
  published: string;
  updated?: string;
  readMinutes: number;
  /** Bild aus /public (für Kopf, Übersicht und Vorschaubild). */
  image: { src: string; alt: string };
  /** Passende Geräteseite unter /leistungen/… */
  relatedService?: string;
};

export const ratgeberIndex: RatgeberMeta[] = [
  {
    slug: "typenschild-e-nummer-finden",
    title: "Typenschild finden: Wo steht die E-Nummer bei Ihrem Hausgerät?",
    seoTitle: "Typenschild & E-Nummer finden | Hannachi Osnabrück",
    description:
      "Wo das Typenschild bei Waschmaschine, Geschirrspüler, Kühlschrank und Backofen sitzt und welche Nummer für das passende Ersatzteil zählt.",
    published: "2026-12-21",
    readMinutes: 4,
    image: { src: "/images/site/typenschild-800.webp", alt: "Typenschild eines Hausgeräts mit E-Nummer" },
  },
  {
    slug: "waschmaschine-tuerdichtung",
    title: "Waschmaschine verliert Wasser an der Tür: Türmanschette erkennen und richtig bestellen",
    seoTitle: "Waschmaschine Türdichtung undicht? | Hannachi Osnabrück",
    description:
      "Wasser vorn unter der Waschmaschine? So erkennen Sie eine defekte Türmanschette und finden die passende Original-Dichtung per Typenschild.",
    published: "2026-12-21",
    readMinutes: 4,
    image: { src: "/images/washer-modern-960w.webp", alt: "Moderne Waschmaschine mit geöffneter Tür" },
    relatedService: "waschmaschinen",
  },
  {
    slug: "kuehlschrank-tuerdichtung",
    title: "Kühlschrank-Türdichtung: Woran Sie erkennen, dass sie getauscht werden sollte",
    seoTitle: "Kühlschrank Türdichtung wechseln? | Hannachi Osnabrück",
    description:
      "Eis im Gefrierfach, Kondenswasser, Gerät läuft ständig? Oft liegt es an der Türdichtung. So testen Sie sie und finden die passende Original-Dichtung.",
    published: "2026-12-21",
    readMinutes: 4,
    image: { src: "/images/fridge-modern-960w.webp", alt: "Moderner Kühlschrank in einer Küche" },
    relatedService: "kuehlschraenke",
  },
  {
    slug: "geschirrspueler-korbrollen-kleinteile",
    title: "Geschirrspüler: Korbrollen, Besteckkorb & Co. – Kleinteile, die Sie selbst tauschen können",
    seoTitle: "Geschirrspüler Korbrollen & Kleinteile | Hannachi",
    description:
      "Korb läuft nicht mehr, Besteckkorb gebrochen, Sprüharm locker? Diese Geschirrspüler-Teile tauschen Sie ohne Werkzeug selbst. So finden Sie das richtige.",
    published: "2026-12-21",
    readMinutes: 3,
    image: { src: "/images/dishwasher-960w.webp", alt: "Geöffneter Geschirrspüler mit Geschirrkörben" },
    relatedService: "geschirrspueler",
  },
  {
    slug: "original-ersatzteil-oder-nachbau",
    title: "Original-Ersatzteil oder Nachbau: Was sich bei Hausgeräten lohnt",
    seoTitle: "Original-Ersatzteil oder Nachbau? | Hannachi Osnabrück",
    description:
      "Originalteil oder günstiger Nachbau? Wo Qualitätsteile genügen, wo das Original zählt, und warum die Nummer auf dem Typenschild entscheidet.",
    published: "2026-12-21",
    readMinutes: 4,
    image: { src: "/images/site/ersatzteile-800.webp", alt: "Ersatzteile für Hausgeräte: Kugellager, Motor, Schlauch und Dichtung" },
  },
  {
    slug: "ersatzteile-osnabrueck",
    title: "Hausgeräte-Ersatzteile in Osnabrück: So kommen Sie schnell an das richtige Teil",
    seoTitle: "Hausgeräte-Ersatzteile in Osnabrück | Hannachi",
    description:
      "Ersatzteile für Waschmaschine, Geschirrspüler, Kühlschrank und Backofen in Osnabrück: Typenschild-Foto per WhatsApp, Abholung nach Absprache oder Versand.",
    published: "2026-12-21",
    readMinutes: 3,
    image: { src: "/images/laden-osnabrueck-960w.webp", alt: "Hannachi Elektrohaushaltsgeräte & Ersatzteile in Osnabrück" },
  },
  {
    slug: "bosch-waschmaschine-pumpt-nicht-ab",
    title: "Bosch Waschmaschine pumpt nicht ab: Welches Ersatzteil brauchen Sie?",
    seoTitle: "Bosch Waschmaschine pumpt nicht ab? | Hannachi Osnabrück",
    description:
      "Wasser bleibt in der Trommel? Erst Flusensieb und Schlauch prüfen, dann per E-Nummer das passende Teil finden, zum Beispiel Laugenpumpe oder Pumpendeckel.",
    published: "2026-12-21",
    readMinutes: 4,
    image: { src: "/images/washer-modern-960w.webp", alt: "Moderne Frontlader-Waschmaschine in einer Waschküche" },
    relatedService: "waschmaschinen",
  },
  {
    slug: "miele-tuerdichtung-geraetenummer",
    title: "Miele Türdichtung anhand der Gerätenummer finden",
    seoTitle: "Miele Türdichtung per Gerätenummer finden | Hannachi",
    description:
      "Miele Waschmaschine, Geschirrspüler oder Kühlschrank: Wo das Typenschild sitzt, welche Nummern zählen und wie Sie die passende Original-Türdichtung finden.",
    published: "2026-12-21",
    readMinutes: 4,
    image: { src: "/images/washer-modern-960w.webp", alt: "Waschmaschine mit geöffneter Tür und sichtbarer Türdichtung" },
    relatedService: "waschmaschinen",
  },
];

export function findRatgeberMeta(slug: string): RatgeberMeta | undefined {
  return ratgeberIndex.find((a) => a.slug === slug);
}
