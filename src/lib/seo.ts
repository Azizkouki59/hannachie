import type { Metadata } from "next";
import { business, services, yearsOfExperience } from "@/data/site";
import { RATGEBER_PATH, findRatgeberMeta } from "@/data/ratgeberIndex";

export type RouteSeoConfig = {
  title: string;
  description: string;
  robots: string;
  index: boolean;
  follow: boolean;
  canonicalPath: string;
  canonicalUrl: string;
};

export type BreadcrumbItem = {
  name: string;
  path: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

const BASE_TITLE = "Hannachi Hausgeräte & Ersatzteile | Osnabrück seit 1990";
const BASE_DESCRIPTION =
  "Hausgeräte-Fachhandel in Osnabrück seit 1990: Beratung bei Kamal Hannachi, Original-Ersatzteile nach Typenschild, Versand in ganz Deutschland.";
const OG_IMAGE_URL = `${business.url}/images/og-hannachi-2026.jpg`;
const OG_IMAGE_ALT =
  "Kamal Hannachi: Ersatzteile und Hausgeräte aller Fabrikate in Osnabrück";

export const BASE_KEYWORDS = [
  "Hausgeräte Fachhandel Osnabrück",
  "Elektrohaushaltsgeräte Beratung Osnabrück",
  "Original-Ersatzteile Haushaltsgeräte Typenschild Osnabrück",
  "Ausgewählte Markengeräte auf Anfrage Osnabrück",
  "Ersatzteile Waschmaschine Geschirrspüler Kühlschrank Backofen Osnabrück",
  "Kamal Hannachi",
  "Hannachi Elektrohaushaltsgeräte & Ersatzteile Osnabrück",
  "49082 Osnabrück",
  "Ersatzteile Hausgeräte Georgsmarienhütte Wallenhorst Belm Bramsche Melle",
  "Ersatzteile Haushaltsgeräte Landkreis Osnabrück",
  "Ersatzteile nach E-Nummer Versand deutschlandweit",
  "Original-Ersatzteile Waschmaschine Geschirrspüler Kühlschrank Backofen Deutschland",
];

export const HOMEPAGE_FAQ_ITEMS: FaqItem[] = [
  {
    question: "Wie finde ich das passende Original-Ersatzteil für mein Haushaltsgerät?",
    answer:
      "Fotografieren Sie einfach das Typenschild Ihres Geräts (meist im Türrahmen der Waschmaschine, seitlich an der Geschirrspülertür, im Kühlschrank-Innenraum oder am Backofenrahmen) und schicken Sie es mir unverbindlich per WhatsApp oder über das Anfrageformular. Anhand der E-Nummer suche ich das passende Teil heraus und sage Ihnen direkt, ob es verfügbar ist.",
  },
  {
    question: "Für welche Marken und Haushaltsgeräte bietet Hannachi Beratung und Ersatzteile an?",
    answer:
      "Seit 1990 berät Kamal Hannachi in Osnabrück persönlich zu Waschmaschinen, Geschirrspülern, Kühl- und Gefriergeräten, Backöfen, Herden, Wäschetrocknern und Kaffeevollautomaten aller gängigen Marken, darunter Miele, Bosch, Siemens, AEG, Bauknecht, Liebherr, Neff, Constructa, Jura und DeLonghi.",
  },
  {
    question: "Wie hilft mir die Typenschild-Schnellhilfe auf hannachi.de?",
    answer:
      "Tippen Sie Marke und E-Nr. Ihres Geräts ein. Die Nummer wird so formatiert, wie sie auf dem Typenschild steht, und Sie können sie direkt per WhatsApp senden, in Ihre Anfrage übernehmen oder selbst im Ersatzteil-Shop suchen.",
  },
  {
    question: "Bietet Hannachi auch ausgewählte Markengeräte mit Garantie an?",
    answer:
      "Ja. Neben Original- und Qualitäts-Ersatzteilen hat Kamal Hannachi auf Anfrage auch ausgewählte Markengeräte nach aktuellem Bestand. Dazu gehören immer eine ehrliche persönliche Beratung und eine schriftliche Verkäufergarantie; die Garantiebedingungen erhalten Sie mit dem Kaufbeleg.",
  },
  {
    question: "Verschickt Hannachi Ersatzteile auch außerhalb von Osnabrück?",
    answer:
      "Ja. Ersatzteile verschickt Kamal Hannachi in ganz Deutschland. Schicken Sie einfach ein Foto vom Typenschild per WhatsApp an 0170 3493494, das passende Original-Teil wird anhand der E-Nummer herausgesucht und per Paket an Sie versendet.",
  },
  {
    question: "Welche Orte rund um Osnabrück betreut Hannachi persönlich?",
    answer:
      "Persönlich vor Ort ist Kamal Hannachi in allen Stadtteilen von Osnabrück und in der Umgebung, zum Beispiel in Georgsmarienhütte, Wallenhorst, Belm, Hasbergen, Bissendorf, Melle, Bramsche, Bad Iburg, Hilter, Dissen, Ostercappeln, Bohmte, Lotte und Westerkappeln. Termine nach Vereinbarung.",
  },
  {
    question: "Wie erreiche ich Kamal Hannachi und wie laufen Termine in Osnabrück ab?",
    answer:
      "Kamal Hannachi führt sein Geschäft allein und persönlich und nimmt sich nach kurzer Terminabsprache gerne Zeit für Sie in Osnabrück und Umgebung (Mo. bis Sa., 08:00 bis 18:00 Uhr). Am schnellsten erreichen Sie ihn direkt per Telefon unter 0170 3493494 oder per WhatsApp.",
  },
];

function toCanonicalUrl(canonicalPath: string): string {
  const normalized =
    canonicalPath === "/"
      ? "/"
      : canonicalPath.startsWith("/")
      ? canonicalPath
      : `/${canonicalPath}`;
  return `${business.url}${normalized === "/" ? "/" : normalized}`;
}

export function getRouteSeo(cleanPath: string): RouteSeoConfig {
  const normalizedPath =
    cleanPath.length > 1 && cleanPath.endsWith("/")
      ? cleanPath.slice(0, -1)
      : cleanPath || "/";

  if (normalizedPath === "/") {
    return {
      title: BASE_TITLE,
      description: BASE_DESCRIPTION,
      robots: "index,follow,max-image-preview:large,max-snippet:-1",
      index: true,
      follow: true,
      canonicalPath: "/",
      canonicalUrl: toCanonicalUrl("/"),
    };
  }

  if (normalizedPath === "/simulator") {
    return {
      title: BASE_TITLE,
      description: BASE_DESCRIPTION,
      robots: "noindex,follow",
      index: false,
      follow: true,
      canonicalPath: "/",
      canonicalUrl: toCanonicalUrl("/"),
    };
  }

  if (
    normalizedPath === "/leistungen" ||
    normalizedPath === "/geraete" ||
    normalizedPath === "/marktplatz" ||
    normalizedPath === "/angebote"
  ) {
    return {
      title: "Geräte, Beratung & Ersatzteile | Hannachi Osnabrück",
      description: `Seit ${yearsOfExperience} Jahren in Osnabrück: ehrliche Beratung zu Hausgeräten, Original-Ersatzteile nach Typenschild und ausgewählte Markengeräte auf Anfrage.`,
      robots: "index,follow,max-image-preview:large",
      index: true,
      follow: true,
      canonicalPath: "/leistungen",
      canonicalUrl: toCanonicalUrl("/leistungen"),
    };
  }

  if (normalizedPath.startsWith("/leistungen/")) {
    const slug = decodeURIComponent(
      normalizedPath.slice("/leistungen/".length)
    );
    const service = services.find((item) => item.slug === slug);
    if (service) {
      const canonicalPath = `/leistungen/${service.slug}`;
      return {
        title: `${service.title}: Beratung & Teile | Hannachi Osnabrück`,
        description: `${service.short} Original-Ersatzteile aus Osnabrück seit 1990, Versand in ganz Deutschland.`,
        robots: "index,follow,max-image-preview:large",
        index: true,
        follow: true,
        canonicalPath,
        canonicalUrl: toCanonicalUrl(canonicalPath),
      };
    }
  }

  if (normalizedPath === RATGEBER_PATH) {
    return {
      title: "Ratgeber: Ersatzteile & Hausgeräte | Hannachi Osnabrück",
      description:
        "Tipps von Kamal Hannachi aus Osnabrück: Typenschild und E-Nummer finden, Türdichtungen und Kleinteile erkennen, Original oder Nachbau richtig wählen.",
      robots: "index,follow,max-image-preview:large,max-snippet:-1",
      index: true,
      follow: true,
      canonicalPath: RATGEBER_PATH,
      canonicalUrl: toCanonicalUrl(RATGEBER_PATH),
    };
  }

  if (normalizedPath.startsWith(`${RATGEBER_PATH}/`)) {
    const article = findRatgeberMeta(
      decodeURIComponent(normalizedPath.slice(RATGEBER_PATH.length + 1))
    );
    if (article) {
      const canonicalPath = `${RATGEBER_PATH}/${article.slug}`;
      return {
        title: article.seoTitle,
        description: article.description,
        robots: "index,follow,max-image-preview:large,max-snippet:-1",
        index: true,
        follow: true,
        canonicalPath,
        canonicalUrl: toCanonicalUrl(canonicalPath),
      };
    }
  }

  if (normalizedPath === "/anfrage") {
    return {
      title: "Persönliche Anfrage & Ersatzteile | Hannachi Osnabrück",
      description:
        "Schreiben Sie Kamal Hannachi in Osnabrück direkt: persönliche Beratung zu Hausgeräten, Original-Ersatzteile nach Typenschild oder ausgewählte Markengeräte.",
      robots: "index,follow,max-image-preview:large",
      index: true,
      follow: true,
      canonicalPath: "/anfrage",
      canonicalUrl: toCanonicalUrl("/anfrage"),
    };
  }

  if (normalizedPath === "/ueber-uns") {
    return {
      title: "Über Kamal Hannachi | Hausgeräte-Fachhandel seit 1990",
      description:
        "Seit 1990 in Osnabrück für Sie da: Inhaber Kamal Hannachi steht für ehrliche Beratung, Original-Ersatzteile nach Typenschild und Markengeräte auf Anfrage.",
      robots: "index,follow,max-image-preview:large",
      index: true,
      follow: true,
      canonicalPath: "/ueber-uns",
      canonicalUrl: toCanonicalUrl("/ueber-uns"),
    };
  }

  if (normalizedPath === "/kundenbewertungen" || normalizedPath === "/bewertungen" || normalizedPath === "/kunden-bewertung") {
    return {
      title: "Google-Bewertungen & Kundenstimmen | Hannachi Osnabrück",
      description:
        "Das schreiben Kundinnen und Kunden aus Osnabrück und Umgebung: über 80 Google-Bewertungen für Hannachi Elektrohaushaltsgeräte & Ersatzteile.",
      robots: "index,follow,max-image-preview:large",
      index: true,
      follow: true,
      canonicalPath: "/kundenbewertungen",
      canonicalUrl: toCanonicalUrl("/kundenbewertungen"),
    };
  }

  if (normalizedPath === "/kontakt") {
    return {
      title: "Kontakt & Termine nach Vereinbarung | Hannachi Osnabrück",
      description:
        "Direkt per WhatsApp oder Telefon erreichbar: persönliche Beratung, Original-Ersatzteile nach Typenschild und Termine nach Absprache in Osnabrück.",
      robots: "index,follow,max-image-preview:large",
      index: true,
      follow: true,
      canonicalPath: "/kontakt",
      canonicalUrl: toCanonicalUrl("/kontakt"),
    };
  }

  if (normalizedPath === "/impressum") {
    return {
      title: "Impressum & rechtliche Hinweise (§ 5 DDG) | Hannachi",
      description:
        "Impressum gemäß § 5 DDG, gewerberechtliche Hinweise (§ 14 GewO) und Anschrift von Inhaber Kamal Hannachi in Osnabrück.",
      robots: "noindex,follow",
      index: false,
      follow: true,
      canonicalPath: "/impressum",
      canonicalUrl: toCanonicalUrl("/impressum"),
    };
  }

  if (normalizedPath === "/datenschutz") {
    return {
      title: "Datenschutzerklärung (DSGVO) | Hannachi Osnabrück",
      description:
        "DSGVO-Datenschutzhinweise von Kamal Hannachi zur Website-Nutzung, lokalen Anfragevorbereitung für WhatsApp und optionalen Google-Maps-Karten.",
      robots: "noindex,follow",
      index: false,
      follow: true,
      canonicalPath: "/datenschutz",
      canonicalUrl: toCanonicalUrl("/datenschutz"),
    };
  }

  if (normalizedPath === "/admin") {
    return {
      title: "Auftragsbuch (Admin) | Hannachi Osnabrück",
      description:
        "Geschütztes Auftragsbuch für Kundenanfragen, Termine und Belegdruck.",
      robots: "noindex,nofollow",
      index: false,
      follow: false,
      canonicalPath: "/admin",
      canonicalUrl: toCanonicalUrl("/admin"),
    };
  }

  return {
    title: "Seite nicht gefunden (404) | Hannachi Osnabrück",
    description:
      "Die angeforderte Seite wurde nicht gefunden. Kehren Sie zur Startseite von Hannachi Elektrohaushaltsgeräte & Ersatzteile in Osnabrück zurück.",
    robots: "noindex,follow",
    index: false,
    follow: true,
    canonicalPath: "/",
    canonicalUrl: toCanonicalUrl("/"),
  };
}

export function getRouteBreadcrumbs(cleanPath: string): BreadcrumbItem[] {
  const normalizedPath =
    cleanPath.length > 1 && cleanPath.endsWith("/")
      ? cleanPath.slice(0, -1)
      : cleanPath || "/";

  const homeCrumb: BreadcrumbItem = { name: "Startseite", path: "/" };
  if (normalizedPath === "/" || normalizedPath === "/simulator") {
    return [homeCrumb];
  }

  if (
    normalizedPath === "/leistungen" ||
    normalizedPath === "/geraete" ||
    normalizedPath === "/marktplatz" ||
    normalizedPath === "/angebote"
  ) {
    return [homeCrumb, { name: "Geräte & Ersatzteile", path: "/leistungen" }];
  }

  if (normalizedPath.startsWith("/leistungen/")) {
    const slug = decodeURIComponent(normalizedPath.slice("/leistungen/".length));
    const service = services.find((item) => item.slug === slug);
    if (service) {
      return [
        homeCrumb,
        { name: "Geräte & Ersatzteile", path: "/leistungen" },
        { name: service.title, path: `/leistungen/${service.slug}` },
      ];
    }
  }

  if (normalizedPath === RATGEBER_PATH) {
    return [homeCrumb, { name: "Ratgeber", path: RATGEBER_PATH }];
  }

  if (normalizedPath.startsWith(`${RATGEBER_PATH}/`)) {
    const article = findRatgeberMeta(
      decodeURIComponent(normalizedPath.slice(RATGEBER_PATH.length + 1))
    );
    if (article) {
      return [
        homeCrumb,
        { name: "Ratgeber", path: RATGEBER_PATH },
        { name: article.title, path: `${RATGEBER_PATH}/${article.slug}` },
      ];
    }
  }

  const routeMap: Record<string, string> = {
    "/anfrage": "Persönliche Anfrage",
    "/ueber-uns": "Über uns",
    "/kundenbewertungen": "Kundenbewertungen",
    "/bewertungen": "Kundenbewertungen",
    "/kontakt": "Kontakt",
    "/impressum": "Impressum",
    "/datenschutz": "Datenschutz",
  };

  const label = routeMap[normalizedPath];
  if (label) {
    return [homeCrumb, { name: label, path: normalizedPath }];
  }

  return [homeCrumb];
}

export function buildRouteMetadata(cleanPath: string): Metadata {
  const seo = getRouteSeo(cleanPath);
  return {
    title: seo.title,
    description: seo.description,
    keywords: BASE_KEYWORDS,
    robots: {
      index: seo.index,
      follow: seo.follow,
    },
    alternates: {
      canonical: seo.canonicalUrl,
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: seo.canonicalUrl,
      siteName: business.name,
      locale: "de_DE",
      type: "website",
      images: [
        {
          url: OG_IMAGE_URL,
          alt: OG_IMAGE_ALT,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [OG_IMAGE_URL],
    },
  };
}

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertLink(rel: string, href: string, extraAttr?: { name: string; value: string }) {
  const selector = extraAttr
    ? `link[rel="${rel}"][${extraAttr.name}="${extraAttr.value}"]`
    : `link[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    if (extraAttr) {
      el.setAttribute(extraAttr.name, extraAttr.value);
    }
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

export function syncDocumentSeo(cleanPath: string) {
  if (typeof document === "undefined") return;
  const seo = getRouteSeo(cleanPath);

  document.title = seo.title;
  upsertMeta("name", "description", seo.description);
  upsertMeta("name", "keywords", BASE_KEYWORDS.join(", "));
  upsertMeta("name", "robots", seo.robots);
  upsertMeta("property", "og:title", seo.title);
  upsertMeta("property", "og:description", seo.description);
  upsertMeta("property", "og:url", seo.canonicalUrl);
  upsertMeta("property", "og:image", OG_IMAGE_URL);
  upsertMeta("property", "og:image:alt", OG_IMAGE_ALT);
  upsertMeta("property", "og:type", "website");
  upsertMeta("property", "og:locale", "de_DE");
  upsertMeta("property", "og:site_name", `${business.name} ${business.tagline}`);
  upsertMeta("name", "twitter:card", "summary_large_image");
  upsertMeta("name", "twitter:title", seo.title);
  upsertMeta("name", "twitter:description", seo.description);
  upsertMeta("name", "twitter:image", OG_IMAGE_URL);
  upsertMeta("name", "twitter:image:alt", OG_IMAGE_ALT);
  upsertLink("canonical", seo.canonicalUrl);
  upsertLink("alternate", seo.canonicalUrl, { name: "hreflang", value: "de-DE" });
  upsertLink("alternate", seo.canonicalUrl, { name: "hreflang", value: "x-default" });
}
