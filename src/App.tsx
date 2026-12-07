import { Suspense, lazy, type ComponentType, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import Navbar from "@/components/Navbar";
import ServiceNoticeBanner from "@/components/ServiceNoticeBanner";
import TopInfoBand from "@/components/TopInfoBand";
import Footer from "@/components/Footer";
import { QuickRequestProvider } from "@/components/QuickRequestSheet";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ConsentProvider } from "@/lib/consent";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import MobileBottomDock from "@/components/MobileBottomDock";
import SideContactWidget from "@/components/SideContactWidget";
import ErrorBoundary from "@/components/ErrorBoundary";
import { business, services } from "@/data/site";
import {
  GoogleLivePlaceProvider,
  useGoogleLivePlace,
} from "@/lib/googlePlaceLive";
import { UserPlaceProvider } from "@/lib/userPlace";
import { useHoursSummary, useSiteStatus } from "@/lib/useSiteStatus";
import { DEFAULT_HOURS } from "@/lib/siteStatus";
import {
  getRouteBreadcrumbs,
  getRouteSeo,
  HOMEPAGE_FAQ_ITEMS,
  syncDocumentSeo,
} from "@/lib/seo";
import { useLocationState } from "@/shims/next-navigation";
import { CardScrollRevealObserver } from "@/components/animations";

import Home from "@/app/page";
import NotFound from "@/app/not-found";

// Resilient lazy loader: retries transient dynamic import errors automatically
// instead of throwing into ErrorBoundary during dev/deploy refreshes.
function lazyWithRetry<P extends object>(
  importer: () => Promise<{ default: ComponentType<P> }>
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await importer();
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
        }
      }
    }
    throw lastError;
  });
}

const LeistungenPage = lazyWithRetry(() => import("@/app/leistungen/page"));
const ServicePage = lazyWithRetry(() => import("@/app/leistungen/[slug]/page"));
const AnfragePage = lazyWithRetry(() => import("@/app/anfrage/page"));
const UeberUns = lazyWithRetry(() => import("@/app/ueber-uns/page"));
const Kundenbewertungen = lazyWithRetry(() => import("@/app/kundenbewertungen/page"));
const Kontakt = lazyWithRetry(() => import("@/app/kontakt/page"));
const Impressum = lazyWithRetry(() => import("@/app/impressum/page"));
const Datenschutz = lazyWithRetry(() => import("@/app/datenschutz/page"));
const AdminPage = lazyWithRetry(() => import("@/app/admin/page"));

const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function LiveBusinessJsonLd({ cleanPath }: { cleanPath: string }) {
  const { place } = useGoogleLivePlace();
  const siteStatus = useSiteStatus();
  // Opening hours for search engines, grouped by identical times (follows the admin setting).
  const openingHoursSpecification = (() => {
    const groups = new Map<string, { opens: string; closes: string; days: string[] }>();
    (siteStatus?.hours ?? DEFAULT_HOURS).forEach((d, i) => {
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
  })();
  const routeSeo = getRouteSeo(cleanPath);
  const breadcrumbs = getRouteBreadcrumbs(cleanPath);
  const baseUrl = business.url;
  const businessId = `${baseUrl}/#business`;
  const websiteId = `${baseUrl}/#website`;
  const webpageId = `${routeSeo.canonicalUrl}#webpage`;

  const graph: Record<string, unknown>[] = [
    {
      "@type": ["LocalBusiness", "HomeGoodsStore"],
      "@id": businessId,
      name: `${business.name} ${business.tagline}`,
      alternateName: "Hannachi Osnabrück",
      description: `Ihr Fachhandel für Elektrohaushaltsgeräte in ${business.city} seit ${business.founded}: persönliche Beratung bei Kamal Hannachi, Original-Ersatzteile nach Typenschild und ausgewählte Markengeräte auf Anfrage.`,
      url: baseUrl,
      logo: `${baseUrl}/assets/aistudio/hannachi-emblem-2048_263261a0.png`,
      image: `${baseUrl}/images/herr-hannachi.jpg`,
      telephone: place.internationalPhoneNumber || "+491703493494",
      email: business.email,
      priceRange: "€€",
      sameAs: [business.facebookUrl, place.googleMapsUri || business.mapsUrl],
      founder: {
        "@type": "Person",
        name: business.owner,
      },
      foundingDate: String(business.founded),
      areaServed: [
        { "@type": "City", name: "Osnabrück" },
        { "@type": "AdministrativeArea", name: "Landkreis Osnabrück" },
        { "@type": "City", name: "Georgsmarienhütte" },
        { "@type": "City", name: "Wallenhorst" },
        { "@type": "City", name: "Belm" },
        { "@type": "City", name: "Hasbergen" },
        { "@type": "City", name: "Bissendorf" },
        { "@type": "City", name: "Melle" },
      ],
      openingHoursSpecification,
      knowsAbout: [
        "Elektrohaushaltsgeräte",
        "Original-Ersatzteile nach Typenschild",
        "Fachberatung Haushaltsgeräte",
        "Waschmaschinen",
        "Geschirrspüler",
        "Kühlschränke",
        "Backöfen und Herde",
        "Miele",
        "Bosch",
        "Siemens",
        "AEG",
        "Liebherr",
        "Bauknecht",
        "Neff",
      ],
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Fachberatung, Original-Ersatzteile & Markengeräte",
        itemListElement: [
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: "Persönliche Beratung zu Hausgeräten",
              description:
                "Ehrliche Beratung direkt bei Inhaber Kamal Hannachi zu Waschmaschinen, Geschirrspülern, Kühlgeräten und Herden in Osnabrück.",
            },
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Product",
              name: "Original- und Qualitäts-Ersatzteile nach Typenschild",
              description:
                "Passende Ersatzteile wie Laugenpumpen, Türdichtungen, Heizelemente, Stoßdämpfer und Filter für alle gängigen Marken.",
            },
          },
          {
            "@type": "Offer",
            itemOffered: {
              "@type": "Product",
              name: "Ausgewählte Markengeräte auf Anfrage",
              description:
                "Ausgewählte Markengeräte nach aktuellem Bestand, mit persönlicher Empfehlung und schriftlicher Verkäufergarantie.",
            },
          },
        ],
      },
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: place.internationalPhoneNumber || "+491703493494",
        email: business.email,
        availableLanguage: ["German"],
        areaServed: "DE",
      },
      hasMap: place.googleMapsUri || business.mapsUrl,
      geo: {
        "@type": "GeoCoordinates",
        latitude: place.coordinates.lat,
        longitude: place.coordinates.lng,
      },
      address: {
        "@type": "PostalAddress",
        streetAddress: business.street,
        postalCode: business.zip,
        addressLocality: business.city,
        addressRegion: "Niedersachsen",
        addressCountry: "DE",
      },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: place.rating.toFixed(1),
        reviewCount: String(place.userRatingCount),
        bestRating: "5",
        worstRating: "1",
      },
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: baseUrl,
      name: `${business.name} ${business.tagline}`,
      inLanguage: "de-DE",
      publisher: { "@id": businessId },
    },
    {
      "@type": "WebPage",
      "@id": webpageId,
      url: routeSeo.canonicalUrl,
      name: routeSeo.title,
      description: routeSeo.description,
      inLanguage: "de-DE",
      isPartOf: { "@id": websiteId },
      about: { "@id": businessId },
    },
  ];

  if (breadcrumbs.length > 1) {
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

  if (cleanPath === "/") {
    graph.push({
      "@type": "FAQPage",
      "@id": `${baseUrl}/#faq`,
      mainEntity: HOMEPAGE_FAQ_ITEMS.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    });
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": graph,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}

function AppLiveWidgets({
  isAdminRoute,
  cleanPath,
}: {
  isAdminRoute: boolean;
  cleanPath: string;
}) {
  const { place } = useGoogleLivePlace();
  const hoursSummary = useHoursSummary();
  return (
    <>
      {!isAdminRoute && (
        <>
          <MobileBottomDock
            phoneHref={place.phoneHref}
            whatsappHref={business.whatsappHref}
          />
          <SideContactWidget
            phone={place.phoneDisplay}
            phoneHref={place.phoneHref}
            whatsappHref={business.whatsappHref}
            mapsUrl={place.googleMapsUri}
            address={`${business.street}, ${business.zip} ${business.city}`}
            hours={`${hoursSummary} · Termine nach Vereinbarung`}
            serviceNotice={business.serviceNotice}
          />
        </>
      )}
      {!isAdminRoute && <LiveBusinessJsonLd cleanPath={cleanPath} />}
    </>
  );
}

function getRouteOrder(path: string): number {
  if (path === "/") return 0;
  if (path === "/leistungen" || path === "/geraete") return 1;
  if (path.startsWith("/leistungen/")) return 1.5;
  if (path === "/simulator") return 2;
  if (path === "/anfrage") return 3;
  if (path === "/kundenbewertungen" || path === "/bewertungen" || path === "/kunden-bewertung") return 4;
  if (path === "/ueber-uns") return 5;
  if (path === "/kontakt") return 6;
  if (path === "/impressum") return 7;
  if (path === "/datenschutz") return 8;
  if (path === "/admin") return 8.5;
  return 9;
}

const antigravityEase = [0.22, 1, 0.36, 1] as const;

const pageSlideVariants = {
  enter: {
    y: 4,
    opacity: 0,
  },
  center: {
    y: 0,
    opacity: 1,
    transitionEnd: {
      transform: "none",
    },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.06, ease: "easeIn" as const },
  },
};

export default function App() {
  const { pathname, search, hash } = useLocationState();
  const prefersReducedMotion = useReducedMotion();
  const cleanPath =
    pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const isAdminRoute = cleanPath === "/admin";

  // Track previous route order cleanly via ref without render-phase state mutations
  const prevPathRef = useRef<string>(cleanPath);
  const directionRef = useRef<number>(1);
  if (prevPathRef.current !== cleanPath) {
    const prevOrder = getRouteOrder(prevPathRef.current);
    const nextOrder = getRouteOrder(cleanPath);
    directionRef.current = nextOrder >= prevOrder ? 1 : -1;
    prevPathRef.current = cleanPath;
  }
  const direction = directionRef.current;

  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  // Gently warm up secondary pages when idle on non-metered connections.
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return undefined;
    const preload = () => {
      void import("@/app/leistungen/page");
      void import("@/app/kontakt/page");
      void import("@/app/anfrage/page");
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(preload, { timeout: 5000 });
      return () => w.cancelIdleCallback?.(id);
    }
    const t = window.setTimeout(preload, 3500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    syncDocumentSeo(cleanPath);
  }, [cleanPath]);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", onQuotaExceeded);
  }, []);

  useEffect(() => {
    if (!hash) return undefined;
    const id = hash.slice(1);
    let attempts = 0;
    let timerId = 0;
    const tryScroll = () => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
      attempts += 1;
      if (attempts < 10) {
        timerId = window.setTimeout(tryScroll, 80);
      }
    };
    timerId = window.setTimeout(tryScroll, 180);
    return () => window.clearTimeout(timerId);
  }, [pathname, hash]);

  const searchParamsObj = Object.fromEntries(new URLSearchParams(search).entries());

  const renderRoute = () => {
    try {
      if (cleanPath === "/") return <Home />;
      if (cleanPath === "/marktplatz" || cleanPath === "/angebote") return <LeistungenPage />;
      if (cleanPath === "/leistungen" || cleanPath === "/geraete") return <LeistungenPage />;
      if (cleanPath.startsWith("/leistungen/")) {
        const slug = decodeURIComponent(cleanPath.slice("/leistungen/".length));
        if (!services.some((s) => s.slug === slug)) {
          return <NotFound />;
        }
        return <ServicePage params={{ slug }} />;
      }
      if (cleanPath === "/simulator") return <Home />;
      if (cleanPath === "/anfrage") return <AnfragePage searchParams={searchParamsObj} />;
      if (cleanPath === "/ueber-uns") return <UeberUns />;
      if (cleanPath === "/kundenbewertungen" || cleanPath === "/bewertungen" || cleanPath === "/kunden-bewertung") return <Kundenbewertungen />;
      if (cleanPath === "/kontakt") return <Kontakt searchParams={searchParamsObj} />;
      if (cleanPath === "/impressum") return <Impressum />;
      if (cleanPath === "/datenschutz") return <Datenschutz />;
      if (cleanPath === "/admin") return <AdminPage />;
      return <NotFound />;
    } catch {
      return <NotFound />;
    }
  };

  return (
    <GoogleLivePlaceProvider>
      <UserPlaceProvider>
        <ConsentProvider>
        <ThemeProvider>
          <QuickRequestProvider>
            <div className="min-h-screen flex flex-col font-sans bg-surface text-primary dark:bg-slate-950 dark:text-slate-100 antialiased transition-colors duration-200">
              <div className="relative flex min-h-screen flex-col">
              <a
                href="#main"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:font-semibold focus:text-white"
              >
                Zum Inhalt springen
              </a>
              {mapsQuotaExceeded && (
                <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
                  <span>
                    Google Maps Platform quota reached. If you are the app owner, visit{" "}
                    <a
                      href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold text-amber-950 hover:text-amber-800"
                    >
                      maps developer site
                    </a>{" "}
                    for instructions to update your account.
                  </span>
                </div>
              )}
              {!isAdminRoute && <ServiceNoticeBanner notice={business.serviceNotice} />}
              {!isAdminRoute && <Navbar />}
              {!isAdminRoute && <TopInfoBand cleanPath={cleanPath} />}
              <main id="main" className="flex-1 overflow-x-hidden relative">
                <ErrorBoundary resetKey={cleanPath}>
                  {isAdminRoute ? (
                    <Suspense
                      fallback={
                        <div
                          className="min-h-screen bg-surface dark:bg-slate-950 flex items-center justify-center p-6"
                          aria-busy="true"
                        >
                          <div className="text-sm font-medium text-ink-muted">
                            Auftragsbuch wird geladen…
                          </div>
                        </div>
                      }
                    >
                      <AdminPage />
                    </Suspense>
                  ) : (
                    <AnimatePresence
                      mode="wait"
                      custom={direction}
                      initial={false}
                      onExitComplete={() => {
                        if (!hash) {
                          window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
                        }
                      }}
                    >
                      <motion.div
                        key={cleanPath}
                        variants={prefersReducedMotion ? undefined : pageSlideVariants}
                        initial={prefersReducedMotion ? { opacity: 0 } : "enter"}
                        animate={prefersReducedMotion ? { opacity: 1 } : "center"}
                        exit={prefersReducedMotion ? { opacity: 0 } : "exit"}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.06 }
                            : {
                                duration: 0.16,
                                ease: antigravityEase,
                              }
                        }
                      >
                        <Suspense fallback={<div className="min-h-[70vh]" aria-busy="true" />}>
                          {renderRoute()}
                        </Suspense>
                      </motion.div>
                    </AnimatePresence>
                  )}
                </ErrorBoundary>
              </main>
              {!isAdminRoute && <Footer />}
              <AppLiveWidgets isAdminRoute={isAdminRoute} cleanPath={cleanPath} />
              {!isAdminRoute && <CookieConsentBanner />}
              <CardScrollRevealObserver routeKey={cleanPath} />
              </div>
            </div>
          </QuickRequestProvider>
        </ThemeProvider>
      </ConsentProvider>
      </UserPlaceProvider>
    </GoogleLivePlaceProvider>
  );
}
