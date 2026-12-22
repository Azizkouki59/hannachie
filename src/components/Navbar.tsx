"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";
import {
  Menu,
  X,
  Phone,
  ChevronRight,
  MapPin,
  Home,
  PackageSearch,
  Sparkles,
  Star,
  Sun,
  Moon,
  FileText,
  ShoppingCart,
  ExternalLink,
} from "lucide-react";
import { business } from "@/data/site";
import { useQuickRequest } from "@/components/QuickRequestSheet";
import { useTheme } from "@/components/ThemeProvider";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { triggerHapticFeedback } from "@/lib/haptics";
import { usePartsShop } from "@/lib/usePartners";
import { useEffectiveContact } from "@/lib/useSiteStatus";

const desktopNav = [
  { href: "/", label: "Startseite" },
  { href: "/leistungen", label: "Geräte & Teile" },
  { href: "/kundenbewertungen", label: "Bewertungen" },
  { href: "/ueber-uns", label: "Über uns" },
  { href: "/kontakt", label: "Kontakt" },
];

const mobileNav = [
  { href: "/", label: "Startseite", icon: Home },
  { href: "/leistungen", label: "Geräte & Teile", icon: PackageSearch },
  { href: "/kundenbewertungen", label: "Bewertungen", icon: Star },
  { href: "/ueber-uns", label: "Über uns", icon: Sparkles },
  { href: "/kontakt", label: "Kontakt", icon: MapPin },
  { href: "/impressum", label: "Impressum", icon: FileText },
];

export default function Navbar() {
  const pathname = usePathname();
  const { place } = useGoogleLivePlace();
  const contact = useEffectiveContact(place.phoneDisplay, place.phoneHref);
  const partsShop = usePartsShop();
  const shopUrl = partsShop.url || business.partsShopUrl;
  const shopPartner = partsShop.name || business.partsShopPartner;
  const [open, setOpen] = useState(false);
  const [contactWidgetOpen, setContactWidgetOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const { isOpen: isQuickRequestOpen, openQuickRequest } = useQuickRequest();
  const { isDark, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onContactState = (event: Event) => {
      const custom = event as CustomEvent<{ open?: boolean }>;
      const nextOpen = Boolean(custom.detail?.open);
      setContactWidgetOpen(nextOpen);
      if (nextOpen) {
        setOpen(false);
      }
    };
    const onCloseMobileNav = () => {
      setOpen(false);
    };
    window.addEventListener("hannachi-contact-widget-state", onContactState);
    window.addEventListener("hannachi-close-mobile-nav", onCloseMobileNav);
    return () => {
      window.removeEventListener("hannachi-contact-widget-state", onContactState);
      window.removeEventListener("hannachi-close-mobile-nav", onCloseMobileNav);
    };
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") {
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsPinned(!entry.isIntersecting || (open && window.scrollY > 0));
      },
      { threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const prevHtmlOverflowY = document.documentElement.style.overflowY;
    document.documentElement.style.overflowY = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.documentElement.style.overflowY = prevHtmlOverflowY;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" className="h-0 w-full" />
      {isPinned && (
        <div aria-hidden="true" className="h-[70px] sm:h-[76px] lg:h-[80px] w-full shrink-0" />
      )}
      <header className={`vt-site-header ${isPinned ? "fixed top-0 inset-x-0 z-50" : "sticky top-0 z-50"}`}>
        {/* Backdrop anchored beneath top bar & drawer */}
        <AnimatePresence>
          {open && (
            <motion.div
              key="mobile-nav-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-10 bg-black/65 backdrop-blur-xs touch-none overscroll-none lg:hidden"
              aria-hidden="true"
            />
          )}
        </AnimatePresence>

      {/* Minimalist Classic Top Navigation Bar */}
      <div
        className="relative z-30 h-[70px] sm:h-[76px] lg:h-[80px] border-b border-rule dark:border-white/[0.1] bg-white/[0.98] dark:bg-slate-950/[0.98] lg:bg-white/92 lg:dark:bg-slate-950/90 lg:backdrop-blur-xl lg:backdrop-saturate-150"
      >
        <div className="container-page relative flex h-full items-center justify-between gap-3 sm:gap-5 lg:gap-6 xl:gap-8">
          {/* Zone 1: Hannachi-Schriftzug (Original-Logo) + Accent Line + Accent Line + Sublabel */}
          <div className="flex flex-1 min-w-0 max-w-full h-full items-center lg:flex-none">
            <Link
              href="/"
              onClick={() => triggerHapticFeedback(35)}
              className="group relative inline-flex flex-col items-stretch whitespace-nowrap py-1 focus-visible:outline-offset-4 rounded-xl"
            >
              <span
                role="img"
                aria-label="Hannachi"
                className="brand-wordmark block h-[38px] min-[400px]:h-[42px] sm:h-[46px] lg:h-[42px] xl:h-[46px] bg-gradient-to-r from-[#0e2d72] via-[#1846a3] to-[#1d4fd8] dark:from-white dark:via-sky-100 dark:to-accent-light transition-opacity duration-150 group-hover:opacity-85"
              />
              <span
                aria-hidden="true"
                className="mt-[3px] h-[2.5px] w-full rounded-full bg-gradient-to-r from-[#1846a3] via-[#2563eb] to-[#38bdf8] dark:from-[#38bdf8] dark:via-[#60a5fa] dark:to-white/90"
              />
              <span
                aria-hidden="true"
                className="mt-[4px] text-[10.5px] sm:text-[11px] font-semibold leading-none text-ink-muted dark:text-slate-300 select-none"
                style={{ fontStretch: "100%", letterSpacing: "0.015em" }}
              >
                <span className="sm:hidden">Hausgeräte seit {business.founded}</span>
                <span className="hidden sm:inline">Elektrohaushaltsgeräte · Osnabrück</span>
              </span>
              <span className="sr-only">, zur Startseite</span>
            </Link>
          </div>

          {/* Zone 2: Single-Line Navigation Links + Partner Teile-Shop */}
          <nav aria-label="Hauptnavigation" className="hidden lg:flex h-full items-center gap-3.5 xl:gap-4 2xl:gap-5">
            {desktopNav.map((n) => {
              const active = isActive(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex h-full items-center text-[14px] xl:text-[15px] whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    active
                      ? "font-semibold text-ink dark:text-white"
                      : "font-medium text-ink-muted dark:text-slate-300 hover:text-ink dark:hover:text-white"
                  }`}
                >
                  <span>{n.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-accent dark:bg-accent-light"
                    />
                  )}
                </Link>
              );
            })}
            {partsShop.enabled && (
              <a
                href={shopUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => triggerHapticFeedback(35)}
                data-testid="navbar-parts-shop-link"
                title={`Ersatzteil-Shop · Partner: ${shopPartner} (öffnet extern)`}
                aria-label={`Teile-Shop – Partner-Shop von ${shopPartner} (öffnet in neuem Tab)`}
                className="inline-flex h-full items-center gap-1.5 text-[14px] xl:text-[15px] font-medium text-ink-muted dark:text-slate-300 hover:text-ink dark:hover:text-white whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                <ShoppingCart size={14} aria-hidden="true" className="shrink-0" />
                <span>Teile-Shop</span>
                <ExternalLink size={12} aria-hidden="true" className="shrink-0 opacity-75" />
              </a>
            )}
          </nav>

          {/* Zone 3: Minimal Theme Toggle + Desktop CTA + Clean "☰ Menü" Button */}
          <div className="relative z-10 flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHapticFeedback(35);
                toggleTheme();
              }}
              aria-label={isDark ? "Hellmodus aktivieren" : "Dunkelmodus aktivieren"}
              aria-pressed={isDark}
              title={isDark ? "Zum Hellmodus wechseln" : "Zum Dunkelmodus wechseln"}
              className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-transparent hover:border-rule dark:hover:border-white/15 text-primary/75 dark:text-slate-300 transition-colors duration-150 hover:text-accent dark:hover:text-white hover:bg-primary/[0.04] dark:hover:bg-white/[0.08] shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Sun size={16} aria-hidden="true" />
              ) : (
                <Moon size={16} aria-hidden="true" />
              )}
            </button>

            <a
              href={contact.phoneHref}
              onClick={() => triggerHapticFeedback(35)}
              className="hidden xl:inline-flex h-10 items-center gap-1.5 px-2 text-[14px] 2xl:text-[15px] font-medium text-ink dark:text-white hover:text-accent dark:hover:text-accent-light transition-colors whitespace-nowrap"
            >
              <Phone size={14} aria-hidden="true" />
              <span dir="ltr" translate="no" className="notranslate tabular-nums">{contact.phoneDisplay}</span>
            </a>

            <button
              type="button"
              onClick={() => openQuickRequest()}
              aria-expanded={isQuickRequestOpen}
              className="hidden lg:inline-flex h-10 min-h-[40px] items-center rounded-[8px] bg-accent hover:bg-accent-hover px-3.5 xl:px-4 text-[14px] xl:text-[15px] font-medium text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Anfragen</span>
            </button>

            <button
              type="button"
              className="inline-flex items-center justify-center gap-1.5 h-11 min-h-[44px] px-3.5 rounded-[8px] border border-rule dark:border-white/15 text-[14px] font-medium text-primary dark:text-white hover:bg-primary/[0.05] dark:hover:bg-white/[0.08] transition-colors duration-150 lg:hidden whitespace-nowrap cursor-pointer"
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              aria-label={open ? "Menü schließen" : "Menü öffnen"}
              onClick={() => {
                triggerHapticFeedback(35);
                if (!open && contactWidgetOpen) {
                  window.dispatchEvent(new CustomEvent("hannachi-close-contact-widget"));
                }
                setOpen((o) => !o);
              }}
            >
              <span className="icon-swap" data-on={open ? "true" : "false"} aria-hidden="true">
                <Menu size={17} className="icon-swap-off" />
                <X size={17} className="icon-swap-on" />
              </span>
              <span>{open ? "Schließen" : "Menü"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Simple Mobile Navigation Menu anchored cleanly beneath top bar */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-nav-sheet"
            id="mobile-nav-sheet"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }
            }
            className="absolute inset-x-0 top-full z-20 rounded-b-[14px] border-b border-rule dark:border-white/12 bg-white dark:bg-slate-950 text-primary dark:text-white shadow-xl lg:hidden max-h-[calc(100dvh-5rem-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain"
          >
            <nav
              id="mobile-nav-drawer"
              aria-label="Mobile Seitennavigation"
              className="container-page pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] max-w-2xl"
            >
              <ul className="space-y-1">
                {mobileNav.map((item, index) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  return (
                    <li key={item.href} className="menu-item-in" style={{ "--i": index } as CSSProperties}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          triggerHapticFeedback(35);
                          setOpen(false);
                        }}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-[44px] items-center justify-between rounded-[8px] px-3 py-1.5 text-[16px] transition-colors ${
                          active
                            ? "bg-accent/[0.08] dark:bg-white/10 text-accent dark:text-accent-light font-semibold"
                            : "text-ink dark:text-slate-100 hover:bg-surface dark:hover:bg-white/[0.06] font-medium"
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon
                            size={17}
                            aria-hidden="true"
                            className={`shrink-0 ${
                              active
                                ? "text-accent dark:text-accent-light"
                                : "text-ink-muted dark:text-slate-400"
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <ChevronRight
                          size={16}
                          aria-hidden="true"
                          className={`shrink-0 ${
                            active
                              ? "text-accent dark:text-accent-light"
                              : "text-ink-faint dark:text-slate-400"
                          }`}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>

              <div
                className="menu-item-in mt-3 pt-3 border-t border-rule dark:border-white/10 grid grid-cols-2 gap-2.5"
                style={{ "--i": mobileNav.length } as CSSProperties}
              >
                <a
                  href={contact.phoneHref}
                  onClick={() => triggerHapticFeedback(35)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] border border-rule dark:border-white/15 bg-surface dark:bg-slate-900 px-3 py-2 text-[14px] font-semibold text-ink dark:text-white hover:border-accent/50 transition-colors min-w-0"
                >
                  <Phone size={15} className="text-accent dark:text-accent-light shrink-0" aria-hidden="true" />
                  <span dir="ltr" translate="no" className="notranslate tabular-nums truncate">
                    {contact.phoneDisplay}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    triggerHapticFeedback(35);
                    setOpen(false);
                    openQuickRequest();
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-accent hover:bg-accent-hover px-3 py-2 text-[14px] font-semibold text-white transition-colors cursor-pointer"
                >
                  Anfragen
                </button>
              </div>

              {partsShop.enabled && (
                <a
                  href={shopUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    triggerHapticFeedback(35);
                    setOpen(false);
                  }}
                  data-testid="mobile-nav-parts-shop-link"
                  style={{ "--i": mobileNav.length + 1 } as CSSProperties}
                  aria-label={`Ersatzteil-Shop – Partner-Shop von ${shopPartner} (öffnet in neuem Tab)`}
                  className="menu-item-in mt-2.5 flex min-h-[50px] items-center justify-between gap-3 rounded-[8px] border border-accent/25 dark:border-accent-light/25 bg-accent/[0.06] dark:bg-accent/15 px-3.5 py-2 transition-colors hover:border-accent/50"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <ShoppingCart size={17} className="text-accent dark:text-accent-light shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold leading-tight text-ink dark:text-white">
                        Ersatzteil-Shop
                      </span>
                      <span className="block truncate text-[12px] leading-tight text-ink-muted dark:text-slate-300">
                        Partner: <span translate="no" className="notranslate">{shopPartner}</span>
                      </span>
                    </span>
                  </span>
                  <ExternalLink size={15} className="text-accent dark:text-accent-light shrink-0" aria-hidden="true" />
                </a>
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
      </header>
    </>
  );
}
