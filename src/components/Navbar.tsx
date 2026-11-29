"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useDragControls,
  useReducedMotion,
  type PanInfo,
  type Variants,
} from "framer-motion";
import {
  Menu,
  X,
  Phone,
  ArrowRight,
  MapPin,
  Home,
  PackageSearch,
  Sparkles,
  Star,
  Sun,
  Moon,
  MessageCircle,
} from "lucide-react";
import { business } from "@/data/site";
import { useQuickRequest } from "@/components/QuickRequestSheet";
import { useTheme } from "@/components/ThemeProvider";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { hapticDismiss, triggerHapticFeedback } from "@/lib/haptics";

const drawerListVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.045, delayChildren: 0.03 },
  },
};

const drawerItemVariants: Variants = {
  hidden: { opacity: 0, y: -8, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 420, damping: 30 },
  },
};

const desktopNav = [
  { href: "/", label: "Startseite" },
  { href: "/leistungen", label: "Geräte & Teile" },
  { href: "/kundenbewertungen", label: "Bewertungen" },
  { href: "/ueber-uns", label: "Über uns" },
  { href: "/kontakt", label: "Kontakt" },
];

export default function Navbar() {
  const pathname = usePathname();
  const { place, ratingFormatted } = useGoogleLivePlace();
  const [open, setOpen] = useState(false);
  const [contactWidgetOpen, setContactWidgetOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const { isOpen: isQuickRequestOpen, openQuickRequest } = useQuickRequest();
  const { isDark, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const drawerDragControls = useDragControls();

  const mobileDrawerPages = [
    {
      href: "/",
      label: "Startseite",
      sub: "Beratung & Originalteile seit 1990",
      icon: Home,
    },
    {
      href: "/leistungen",
      label: "Geräte & Teile",
      sub: "Originalteile · Geräte auf Anfrage",
      icon: PackageSearch,
    },
    {
      href: "/kundenbewertungen",
      label: "Bewertungen",
      sub: `${ratingFormatted} ★ · ${place.userRatingCount} Bewertungen`,
      icon: Star,
    },
    {
      href: "/ueber-uns",
      label: "Über uns",
      sub: `${business.owner} · Seit ${business.founded}`,
      icon: Sparkles,
    },
    {
      href: "/kontakt",
      label: "Kontakt",
      sub: "Termine nach Vereinbarung",
      icon: MapPin,
    },
  ];

  const handleDrawerDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y < -55 || info.velocity.y < -360) {
      hapticDismiss();
      setOpen(false);
    }
  };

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
        <div aria-hidden="true" className="h-[68px] sm:h-[76px] lg:h-[82px] w-full shrink-0" />
      )}
      <header className={isPinned ? "fixed top-0 inset-x-0 z-50" : "sticky top-0 z-50"}>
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
        className={`relative z-30 h-[68px] sm:h-[76px] lg:h-[82px] border-b border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#06132E] transition-shadow duration-200 ${
          isPinned
            ? "shadow-[0_10px_28px_-14px_rgba(15,23,42,0.18)] dark:shadow-[0_14px_34px_-14px_rgba(2,6,23,0.78)]"
            : ""
        }`}
      >
        <div className="container-page relative flex h-full items-center justify-between gap-3 sm:gap-5 lg:gap-4 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:items-center xl:gap-8">
          {/* Zone 1: Minimalist Classic Italic Serif "Hannachi" Wordmark + Fine Sublabel */}
          <div className="flex flex-1 min-w-0 max-w-full h-full items-center lg:flex-initial xl:justify-self-start">
            <Link
              href="/"
              onClick={() => triggerHapticFeedback(35)}
              className="group relative inline-flex flex-col items-stretch whitespace-nowrap py-1 focus-visible:outline-offset-4 rounded-xl"
              aria-label="Hannachi Elektrohaushaltsgeräte Service & Ersatzteile-Shop: zur Startseite"
            >
              <span
                dir="ltr"
                translate="no"
                style={{ fontFamily: '"Georgia", "Times New Roman", Times, serif' }}
                className="notranslate select-none italic font-bold tracking-[-0.015em] text-[31px] min-[375px]:text-[34px] sm:text-[39px] lg:text-[42px] leading-none text-[#003399] dark:text-white transition-transform duration-150 group-hover:scale-[1.02] active:scale-[0.98]"
              >
                Hannachi
              </span>
              <span
                aria-hidden="true"
                className="mt-[2px] h-[2px] w-full rounded-full bg-gradient-to-r from-[#003399] via-[#0055D4] to-[#60A5FA] dark:from-[#38BDF8] dark:via-[#60A5FA] dark:to-white/90"
              />
              <span
                aria-hidden="true"
                dir="ltr"
                translate="no"
                className="notranslate mt-[2.5px] flex items-center justify-between gap-1.5 text-[8.5px] min-[375px]:text-[9px] sm:text-[9.5px] lg:text-[10px] font-extrabold uppercase tracking-[0.18em] leading-none text-[#003399]/80 dark:text-sky-200/90"
              >
                <span className="sm:hidden">Hausgeräte · Seit {business.founded}</span>
                <span className="hidden sm:inline">Elektrohaushaltsgeräte · Osnabrück</span>
              </span>
            </Link>
          </div>

          {/* Zone 2: 5 Clean Single-Line Navigation Links (True Center) */}
          <nav aria-label="Hauptnavigation" className="hidden lg:flex xl:justify-self-center items-center gap-4 xl:gap-7">
            {desktopNav.map((n) => {
              const active = isActive(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-2.5 text-[13.5px] xl:text-[14.5px] tracking-[0.005em] whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    active
                      ? "text-[#003399] dark:text-white font-bold"
                      : "text-slate-600 dark:text-slate-300/85 font-medium hover:text-[#003399] dark:hover:text-white"
                  }`}
                >
                  <span>{n.label}</span>
                  {active && (
                    <motion.span
                      layoutId="desktop-nav-underline"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.1 }
                          : { type: "spring", stiffness: 360, damping: 32 }
                      }
                      aria-hidden="true"
                      className="absolute inset-x-0.5 -bottom-0.5 h-[2px] rounded-full bg-[#003399] dark:bg-sky-400"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Minimal Theme Toggle + Desktop CTA + Clean "☰ Menü" Button */}
          <div className="relative z-10 flex items-center gap-1.5 sm:gap-2.5 shrink-0 xl:justify-self-end">
            <button
              type="button"
              onClick={() => {
                triggerHapticFeedback(35);
                toggleTheme();
              }}
              aria-label={isDark ? "Hellmodus aktivieren" : "Dunkelmodus aktivieren"}
              aria-pressed={isDark}
              title={isDark ? "Zum Hellmodus wechseln" : "Zum Dunkelmodus wechseln"}
              className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-white/[0.045] text-slate-700 dark:text-slate-200 transition-colors duration-150 hover:border-slate-300 dark:hover:border-white/25 hover:bg-slate-100 dark:hover:bg-white/[0.1] active:scale-95 shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Sun size={16} className="text-amber-300" aria-hidden="true" />
              ) : (
                <Moon size={16} className="text-slate-700" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => openQuickRequest()}
              aria-expanded={isQuickRequestOpen}
              className="group hidden lg:inline-flex h-10 min-h-[40px] items-center gap-2 rounded-xl bg-[#003399] hover:bg-[#002673] dark:bg-accent dark:hover:bg-accent-dark px-5 text-[13.5px] font-semibold text-white shadow-xs transition-all duration-150 hover:-translate-y-px whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Anfragen</span>
              <ArrowRight size={14} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              className={`inline-flex items-center justify-center gap-1.5 h-10 min-h-[40px] px-3 rounded-xl text-[13.5px] font-semibold transition-colors duration-150 active:scale-95 lg:hidden whitespace-nowrap cursor-pointer ${
                open
                  ? "bg-[#003399] text-white"
                  : "text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/[0.08]"
              }`}
              aria-expanded={open}
              aria-controls="mobile-nav-drawer"
              aria-label={open ? "Menü schließen" : "Seitenmenü öffnen"}
              onClick={() => {
                triggerHapticFeedback(35);
                if (!open && contactWidgetOpen) {
                  window.dispatchEvent(new CustomEvent("hannachi-close-contact-widget"));
                }
                setOpen((o) => !o);
              }}
            >
              {open ? <X key="nav-icon-close" size={17} aria-hidden="true" /> : <Menu key="nav-icon-open" size={17} aria-hidden="true" />}
              <span>{open ? "Schließen" : "Menü"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Animated Mobile Navigation Drawer anchored cleanly directly beneath top bar */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-nav-sheet"
            id="mobile-nav-sheet"
            drag={prefersReducedMotion ? false : "y"}
            dragControls={drawerDragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.9, bottom: 0.05 }}
            onDragEnd={handleDrawerDragEnd}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -16 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -18 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.12 }
                : { type: "spring", stiffness: 390, damping: 32, mass: 0.85 }
            }
            className="absolute inset-x-0 top-full z-20 rounded-b-3xl border-b border-slate-200 dark:border-white/12 bg-white dark:bg-[#06132E] text-primary dark:text-white shadow-2xl lg:hidden max-h-[calc(100dvh-4.25rem-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain will-change-transform"
          >
            <nav
              id="mobile-nav-drawer"
              aria-label="Mobile Seitennavigation"
              className="container-page pt-3.5 sm:pt-5 pb-2 max-w-2xl"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#003399] dark:text-accent-light">
                  Elektrohaushaltsgeräte Service &amp; Ersatzteile-Shop Alle Fabrikate
                </span>
                <span className="text-[11px] font-medium text-ink-muted dark:text-white/55">
                  Seit {business.founded}
                </span>
              </div>

              <motion.ul
                variants={prefersReducedMotion ? undefined : drawerListVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2"
              >
                {mobileDrawerPages.map((p) => {
                  const active = isActive(p.href);
                  const Icon = p.icon;
                  return (
                    <motion.li
                      key={p.href}
                      variants={prefersReducedMotion ? undefined : drawerItemVariants}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                      className={p.href === "/" ? "min-[360px]:col-span-2" : ""}
                    >
                      <Link
                        href={p.href}
                        onClick={() => {
                          triggerHapticFeedback(35);
                          setOpen(false);
                        }}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-[54px] sm:min-h-[58px] items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition-colors ${
                          active
                            ? "border-[#003399] bg-[#003399] dark:border-accent dark:bg-accent text-white shadow-xs"
                            : "border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] text-primary dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-[#003399]/10 dark:bg-accent/15 text-[#003399] dark:text-accent-light"
                            }`}
                          >
                            <Icon size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{p.label}</p>
                            <p
                              className={`text-xs truncate ${
                                active ? "text-white/90" : "text-ink-muted dark:text-white/60"
                              }`}
                            >
                              {p.sub}
                            </p>
                          </div>
                        </div>
                        <ArrowRight
                          size={16}
                          className={`shrink-0 ${active ? "text-white" : "text-slate-400 dark:text-white/40"}`}
                        />
                      </Link>
                    </motion.li>
                  );
                })}
              </motion.ul>

              <div className="mt-4 pt-3.5 border-t border-slate-200/80 dark:border-white/10 space-y-2.5">
                <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2.5">
                  <motion.a
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                    href={place.phoneHref}
                    onClick={() => triggerHapticFeedback(50)}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/8 px-3 py-2.5 text-xs font-semibold text-primary dark:text-white hover:bg-slate-100 dark:hover:bg-white/15 transition-colors min-w-0"
                  >
                    <Phone size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span dir="ltr" translate="no" className="notranslate truncate">
                      {place.phoneDisplay}
                    </span>
                  </motion.a>
                  <motion.a
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                    href={business.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      triggerHapticFeedback(50);
                      setOpen(false);
                    }}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800 transition-colors whitespace-nowrap min-w-0"
                  >
                    <MessageCircle size={15} className="shrink-0" />
                    <span className="truncate">
                      <span translate="no" className="notranslate">
                        WhatsApp
                      </span>{" "}
                      starten
                    </span>
                  </motion.a>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] px-3 py-2 text-[11px] text-ink-muted dark:text-white/70">
                  <span className="truncate">{place.hoursSummary}</span>
                  <a
                    href={business.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => triggerHapticFeedback(35)}
                    className="inline-flex min-h-[44px] items-center px-1.5 -mr-1.5 font-bold text-[#003399] dark:text-sky-300 hover:underline shrink-0"
                  >
                    <span translate="no" className="notranslate">
                      Facebook
                    </span>{" "}
                    →
                  </a>
                </div>
              </div>
            </nav>

            {/* Swipe-Up Handle Bar for Easy Thumb Dismissal */}
            <div
              onPointerDown={(e) => {
                if (!prefersReducedMotion) {
                  drawerDragControls.start(e);
                }
              }}
              aria-hidden="true"
              className="flex w-full items-center justify-center pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] touch-none select-none cursor-grab active:cursor-grabbing"
            >
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-white/25" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </header>
    </>
  );
}
