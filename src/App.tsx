import { Suspense, type ComponentType, useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import ServiceNoticeBanner from "@/components/ServiceNoticeBanner";
import Footer from "@/components/Footer";
import { QuickRequestProvider } from "@/components/QuickRequestSheet";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ConsentProvider } from "@/lib/consent";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import TopInfoBand from "@/components/TopInfoBand";
import MobileBottomDock from "@/components/MobileBottomDock";
import ErrorBoundary from "@/components/ErrorBoundary";
import { business, services } from "@/data/site";
import {
  GoogleLivePlaceProvider,
  useGoogleLivePlace,
} from "@/lib/googlePlaceLive";
import { UserPlaceProvider } from "@/lib/userPlace";
import { useSiteStatus } from "@/lib/useSiteStatus";
import { DEFAULT_HOURS } from "@/lib/siteStatus";
import { syncDocumentSeo } from "@/lib/seo";
import { buildStructuredData, serializeJsonLd } from "@/lib/structuredData";
import { setRoutePreloader, useLocationState } from "@/shims/next-navigation";
import { CardScrollRevealObserver } from "@/components/animations";
import RevealObserver from "@/components/RevealObserver";
import PointerSpotlight from "@/components/PointerSpotlight";

import { lazyWithRetry } from "@/lib/lazyWithRetry";
import { RATGEBER_PATH, findRatgeberMeta } from "@/data/ratgeberIndex";
import Home from "@/app/page";
import NotFound from "@/app/not-found";

const LeistungenPage = lazyWithRetry(() => import("@/app/leistungen/page"));
const ServicePage = lazyWithRetry(() => import("@/app/leistungen/[slug]/page"));
const AnfragePage = lazyWithRetry(() => import("@/app/anfrage/page"));
const UeberUns = lazyWithRetry(() => import("@/app/ueber-uns/page"));
const Kundenbewertungen = lazyWithRetry(() => import("@/app/kundenbewertungen/page"));
const Kontakt = lazyWithRetry(() => import("@/app/kontakt/page"));
const Impressum = lazyWithRetry(() => import("@/app/impressum/page"));
const Datenschutz = lazyWithRetry(() => import("@/app/datenschutz/page"));
const AdminPage = lazyWithRetry(() => import("@/app/admin/page"));
const RatgeberPage = lazyWithRetry(() => import("@/app/ratgeber/page"));
const RatgeberArticlePage = lazyWithRetry(() => import("@/app/ratgeber/[slug]/page"));

function LiveBusinessJsonLd({ cleanPath }: { cleanPath: string }) {
  const { place } = useGoogleLivePlace();
  const siteStatus = useSiteStatus();
  const jsonLd = buildStructuredData(
    cleanPath,
    {
      telephone: place.internationalPhoneNumber || "+49 170 3493494",
      mapsUri: place.googleMapsUri || business.mapsUrl,
      lat: place.coordinates.lat,
      lng: place.coordinates.lng,
      rating: place.rating,
      ratingCount: place.userRatingCount,
    },
    siteStatus?.hours ?? DEFAULT_HOURS
  );

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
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
  return (
    <>
      {!isAdminRoute && (
        <>
          <MobileBottomDock
            phoneHref={place.phoneHref}
            whatsappHref={business.whatsappHref}
          />
        </>
      )}
      {!isAdminRoute && <LiveBusinessJsonLd cleanPath={cleanPath} />}
    </>
  );
}

/** Code der Zielseite vor dem Seitenwechsel laden (View Transitions). */
function preloadRouteChunk(pathname: string): Promise<unknown> | undefined {
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (["/leistungen", "/geraete", "/marktplatz", "/angebote"].includes(path)) return LeistungenPage.preload();
  if (path.startsWith("/leistungen/")) return ServicePage.preload();
  if (path === RATGEBER_PATH) return RatgeberPage.preload();
  if (path.startsWith(`${RATGEBER_PATH}/`)) return RatgeberArticlePage.preload();
  if (path === "/anfrage") return AnfragePage.preload();
  if (path === "/ueber-uns") return UeberUns.preload();
  if (["/kundenbewertungen", "/bewertungen", "/kunden-bewertung"].includes(path)) return Kundenbewertungen.preload();
  if (path === "/kontakt") return Kontakt.preload();
  if (path === "/impressum") return Impressum.preload();
  if (path === "/datenschutz") return Datenschutz.preload();
  return undefined;
}

setRoutePreloader(preloadRouteChunk);

export default function App() {
  const { pathname, search, hash } = useLocationState();
  const cleanPath =
    pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const isAdminRoute = cleanPath === "/admin";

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
      if (cleanPath === RATGEBER_PATH) return <RatgeberPage />;
      if (cleanPath.startsWith(`${RATGEBER_PATH}/`)) {
        const slug = decodeURIComponent(cleanPath.slice(RATGEBER_PATH.length + 1));
        if (!findRatgeberMeta(slug)) return <NotFound />;
        return <RatgeberArticlePage params={{ slug }} />;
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
            <div data-site={isAdminRoute ? "admin" : "public"} className="min-h-screen flex flex-col font-sans bg-surface text-primary dark:bg-slate-950 dark:text-slate-100 antialiased transition-colors duration-200">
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
              {!isAdminRoute && <div className="scroll-progress" aria-hidden="true" />}
              {!isAdminRoute && <TopInfoBand cleanPath={cleanPath} />}
              {!isAdminRoute && <Navbar />}
              <main id="main" tabIndex={-1} className="flex-1 overflow-x-clip relative outline-none">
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
                    <div key={cleanPath}>
                      <Suspense fallback={<div className="min-h-[100svh]" aria-busy="true" />}>
                        {renderRoute()}
                      </Suspense>
                    </div>
                  )}
                </ErrorBoundary>
              </main>
              {!isAdminRoute && <Footer />}
              <AppLiveWidgets isAdminRoute={isAdminRoute} cleanPath={cleanPath} />
              {!isAdminRoute && <CookieConsentBanner />}
              <CardScrollRevealObserver routeKey={cleanPath} />
              <RevealObserver routeKey={cleanPath} />
              {!isAdminRoute && <PointerSpotlight />}
              </div>
            </div>
          </QuickRequestProvider>
        </ThemeProvider>
      </ConsentProvider>
      </UserPlaceProvider>
    </GoogleLivePlaceProvider>
  );
}
