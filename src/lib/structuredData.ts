// Strukturierte Daten (schema.org JSON-LD) für Suchmaschinen und KI-Assistenten.
// Wird von App.tsx (live, mit Google-Place-Daten) UND von scripts/prerender.ts
// (statisch im HTML jeder Seite) genutzt, damit beide immer identisch sind.

import { business, services } from "@/data/site";
import { getRouteBreadcrumbs, getRouteSeo, HOMEPAGE_FAQ_ITEMS } from "@/lib/seo";
import { DEFAULT_HOURS, type WeeklyHours } from "@/lib/siteStatus";
import { RATGEBER_PATH, findRatgeberMeta, ratgeberIndex } from "@/data/ratgeberIndex";

const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Orte im Einzugsgebiet (auch im Seitentext der vorgerenderten Seiten). */
export const SERVICE_AREA = [
  "Osnabrück",
  "Georgsmarienhütte",
  "Wallenhorst",
  "Belm",
  "Hasbergen",
  "Bissendorf",
  "Melle",
  "Landkreis Osnabrück",
];

/** Stadtteile von Osnabrück (nur für Bots: llms.txt, vorgerenderter Text). */
export const OSNABRUECK_DISTRICTS = [
  "Innenstadt",
  "Westerberg",
  "Weststadt",
  "Wüste",
  "Kalkhügel",
  "Schölerberg",
  "Sutthausen",
  "Nahne",
  "Fledder",
  "Schinkel",
  "Widukindland",
  "Gartlage",
  "Haste",
  "Dodesheide",
  "Sonnenhügel",
  "Eversburg",
  "Atter",
  "Pye",
  "Hellern",
  "Voxtrup",
  "Darum-Gretesch-Lüstringen",
];

/** Orte im Landkreis Osnabrück und in der Nachbarschaft (Niedersachsen & NRW). */
export const NEARBY_TOWNS = [
  "Georgsmarienhütte",
  "Wallenhorst",
  "Belm",
  "Hasbergen",
  "Bissendorf",
  "Melle",
  "Bramsche",
  "Bad Iburg",
  "Hilter am Teutoburger Wald",
  "Dissen am Teutoburger Wald",
  "Bad Rothenfelde",
  "Bad Laer",
  "Glandorf",
  "Hagen am Teutoburger Wald",
  "Ostercappeln",
  "Bohmte",
  "Bad Essen",
  "Bersenbrück",
  "Quakenbrück",
  "Ankum",
  "Fürstenau",
  "Lotte",
  "Westerkappeln",
  "Tecklenburg",
  "Lengerich",
  "Ibbenbüren",
  "Mettingen",
  "Rheine",
  "Münster",
  "Bielefeld",
  "Bünde",
  "Herford",
  "Minden",
  "Vechta",
  "Lingen",
];

/** Kurztext: Ersatzteile werden in ganz Deutschland verschickt. */
export const NATIONWIDE_TEXT =
  "Ersatzteile verschickt Hannachi in ganz Deutschland: Foto vom Typenschild per WhatsApp schicken, das passende Original-Teil wird anhand der E-Nummer herausgesucht und per Paket versendet.";

/** Einzugsgebiet als schema.org-Orte: Region Osnabrück vor Ort, Deutschland per Versand. */
function areaServedPlaces() {
  const seen = new Set<string>();
  const towns = [...SERVICE_AREA, ...NEARBY_TOWNS].filter((n) => !seen.has(n) && seen.add(n));
  return [
    ...towns.map((name) => ({
      "@type": name.startsWith("Landkreis") ? "AdministrativeArea" : "City",
      name,
    })),
    { "@type": "AdministrativeArea", name: "Niedersachsen" },
    { "@type": "Country", name: "Deutschland", identifier: "DE" },
  ];
}

export const BRANDS = [
  "Miele",
  "Bosch",
  "Siemens",
  "AEG",
  "Bauknecht",
  "Liebherr",
  "Neff",
  "Constructa",
  "Jura",
  "DeLonghi",
];

export type StructuredDataPlace = {
  telephone: string;
  mapsUri: string;
  lat: number;
  lng: number;
  rating?: number;
  ratingCount?: number;
};

export const STATIC_PLACE: StructuredDataPlace = {
  telephone: "+49 170 3493494",
  mapsUri: business.mapsUrl,
  lat: business.coordinates.lat,
  lng: business.coordinates.lng,
};

export function openingHoursSpecification(hours: WeeklyHours = DEFAULT_HOURS) {
  const groups = new Map<string, { opens: string; closes: string; days: string[] }>();
  hours.forEach((d, i) => {
    if (!d) return;
    const key = `${d.open}-${d.close}`;
    const g = groups.get(key) ?? { opens: d.open, closes: d.close, days: [] };
    g.days.push(SCHEMA_DAYS[i]);
    groups.set(key, g);
  });
  return [...groups.values()].map((g) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: g.days,
    opens: g.opens,
    closes: g.closes,
  }));
}

export function buildStructuredData(
  cleanPath: string,
  place: StructuredDataPlace = STATIC_PLACE,
  hours: WeeklyHours = DEFAULT_HOURS
) {
  const routeSeo = getRouteSeo(cleanPath);
  const breadcrumbs = getRouteBreadcrumbs(cleanPath);
  const baseUrl = business.url;
  const businessId = `${baseUrl}/#business`;
  const websiteId = `${baseUrl}/#website`;
  const webpageId = `${routeSeo.canonicalUrl}#webpage`;
  const businessName = `${business.name} ${business.tagline}`;

  const localBusiness: Record<string, unknown> = {
    "@type": ["LocalBusiness", "HomeGoodsStore"],
    "@id": businessId,
    name: businessName,
    alternateName: ["Hannachi Osnabrück", "Hannachi Elektrohaushaltsgeräte"],
    description: `Ihr Fachhandel für Elektrohaushaltsgeräte in ${business.city} seit ${business.founded}: persönliche Beratung bei ${business.owner}, Original-Ersatzteile nach Typenschild und ausgewählte Markengeräte auf Anfrage. Vor Ort in Osnabrück und Umgebung, Ersatzteil-Versand in ganz Deutschland.`,
    url: `${baseUrl}/`,
    logo: `${baseUrl}/icon-512.png`,
    image: [`${baseUrl}/images/herr-hannachi.jpg`, `${baseUrl}/images/og-hannachi-2026.jpg`],
    telephone: place.telephone,
    email: business.email,
    priceRange: "€€",
    currenciesAccepted: "EUR",
    sameAs: [business.facebookUrl, place.mapsUri],
    hasMap: place.mapsUri,
    founder: { "@type": "Person", name: business.owner },
    foundingDate: String(business.founded),
    areaServed: areaServedPlaces(),
    openingHoursSpecification: openingHoursSpecification(hours),
    knowsAbout: [
      "Elektrohaushaltsgeräte",
      "Original-Ersatzteile nach Typenschild",
      "Fachberatung Haushaltsgeräte",
      "Ersatzteilversand deutschlandweit",
      "E-Nummer (E-Nr.) und PNC auf dem Typenschild",
      ...services.map((s) => s.title),
      "Wäschetrockner",
      "Kaffeevollautomaten",
      ...BRANDS,
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Geräte & Ersatzteile",
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          "@id": `${baseUrl}/leistungen/${s.slug}#service`,
          name: `${s.title}: Beratung & Ersatzteile`,
          description: s.short,
          url: `${baseUrl}/leistungen/${s.slug}`,
        },
      })),
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: place.telephone,
      email: business.email,
      availableLanguage: ["German"],
      areaServed: "DE",
    },
    geo: { "@type": "GeoCoordinates", latitude: place.lat, longitude: place.lng },
    address: {
      "@type": "PostalAddress",
      streetAddress: business.street,
      postalCode: business.zip,
      addressLocality: business.city,
      addressRegion: "Niedersachsen",
      addressCountry: "DE",
    },
  };
  if (place.rating && place.ratingCount) {
    localBusiness.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: place.rating.toFixed(1),
      reviewCount: String(place.ratingCount),
      bestRating: "5",
      worstRating: "1",
    };
  }

  const webPage: Record<string, unknown> = {
    "@type": cleanPath === "/kontakt" ? "ContactPage" : cleanPath === "/ueber-uns" ? "AboutPage" : "WebPage",
    "@id": webpageId,
    url: routeSeo.canonicalUrl,
    name: routeSeo.title,
    description: routeSeo.description,
    inLanguage: "de-DE",
    isPartOf: { "@id": websiteId },
    about: { "@id": businessId },
    primaryImageOfPage: { "@type": "ImageObject", url: `${baseUrl}/images/og-hannachi-2026.jpg` },
  };

  const graph: Record<string, unknown>[] = [
    localBusiness,
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: `${baseUrl}/`,
      name: businessName,
      alternateName: "Hannachi",
      inLanguage: "de-DE",
      publisher: { "@id": businessId },
    },
    webPage,
  ];

  if (breadcrumbs.length > 1) {
    webPage.breadcrumb = { "@id": `${routeSeo.canonicalUrl}#breadcrumb` };
    graph.push({
      "@type": "BreadcrumbList",
      "@id": `${routeSeo.canonicalUrl}#breadcrumb`,
      itemListElement: breadcrumbs.map((crumb, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: crumb.name,
        item: `${baseUrl}${crumb.path === "/" ? "/" : crumb.path}`,
      })),
    });
  }

  const service = cleanPath.startsWith("/leistungen/")
    ? services.find((s) => `/leistungen/${s.slug}` === cleanPath.replace(/\/$/, ""))
    : undefined;
  if (service) {
    webPage.mainEntity = { "@id": `${baseUrl}/leistungen/${service.slug}#service` };
    graph.push({
      "@type": "Service",
      "@id": `${baseUrl}/leistungen/${service.slug}#service`,
      name: `${service.title}: Beratung & Ersatzteile`,
      serviceType: `Ersatzteile und Beratung für ${service.title}`,
      description: service.intro,
      url: `${baseUrl}/leistungen/${service.slug}`,
      provider: { "@id": businessId },
      areaServed: areaServedPlaces(),
      brand: BRANDS.map((name) => ({ "@type": "Brand", name })),
    });
  }

  const normalizedPath = cleanPath.replace(/\/$/, "") || "/";
  const author = { "@type": "Person", name: business.owner, worksFor: { "@id": businessId } };
  const articleUrl = (slug: string) => `${baseUrl}${RATGEBER_PATH}/${slug}`;

  if (normalizedPath === RATGEBER_PATH) {
    webPage["@type"] = "CollectionPage";
    webPage.mainEntity = { "@id": `${baseUrl}${RATGEBER_PATH}#blog` };
    graph.push({
      "@type": "Blog",
      "@id": `${baseUrl}${RATGEBER_PATH}#blog`,
      name: "Ratgeber: Ersatzteile & Hausgeräte",
      url: `${baseUrl}${RATGEBER_PATH}`,
      inLanguage: "de-DE",
      publisher: { "@id": businessId },
      blogPost: ratgeberIndex.map((a) => ({
        "@type": "BlogPosting",
        "@id": `${articleUrl(a.slug)}#article`,
        headline: a.title,
        url: articleUrl(a.slug),
        datePublished: a.published,
        dateModified: a.updated ?? a.published,
      })),
    });
  }

  const article = normalizedPath.startsWith(`${RATGEBER_PATH}/`)
    ? findRatgeberMeta(normalizedPath.slice(RATGEBER_PATH.length + 1))
    : undefined;
  if (article) {
    const url = articleUrl(article.slug);
    webPage.primaryImageOfPage = { "@type": "ImageObject", url: `${baseUrl}${article.image.src}` };
    webPage.mainEntity = { "@id": `${url}#article` };
    graph.push({
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      headline: article.title,
      description: article.description,
      image: `${baseUrl}${article.image.src}`,
      datePublished: article.published,
      dateModified: article.updated ?? article.published,
      inLanguage: "de-DE",
      author,
      publisher: { "@id": businessId },
      mainEntityOfPage: { "@id": webpageId },
      isPartOf: { "@id": `${baseUrl}${RATGEBER_PATH}#blog` },
      url,
    });
  }

  if (cleanPath === "/") {
    graph.push({
      "@type": "FAQPage",
      "@id": `${baseUrl}/#faq`,
      mainEntity: HOMEPAGE_FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
}

/** Als <script>-Inhalt sicher serialisieren (kein "</script>"-Ausbruch). */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
