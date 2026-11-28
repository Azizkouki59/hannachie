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

const ANNACHI_LETTERS = ["a", "n", "n", "a", "c", "h", "i"] as const;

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
        <div aria-hidden="true" className="h-[84px] sm:h-[96px] lg:h-[108px] w-full shrink-0" />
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

      {/* Top Navigation Bar (Heroic 84px mobile / 108px desktop flagship banner, zero heavy backdrop-blur over opaque navy) */}
      <div
        className={`relative z-30 h-[84px] sm:h-[96px] lg:h-[108px] border-b border-white/[0.08] bg-[#071126]/[0.98] transition-shadow duration-200 ${
          isPinned
            ? "shadow-[0_14px_34px_-14px_rgba(2,6,23,0.78)]"
            : ""
        }`}
      >
        <div className="container-page relative flex h-full items-center justify-between gap-2.5 sm:gap-5 lg:gap-4 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:items-center xl:gap-8">
          {/* Zone 1: Silky 120fps GPU-Composited Hannachi Wordmark & Orbital Sapphire H-Crest */}
          <div className="flex flex-1 min-w-0 max-w-full h-full items-center lg:flex-initial xl:justify-self-start">
            <Link
              href="/"
              onClick={() => triggerHapticFeedback(35)}
              className="group relative inline-flex items-center whitespace-nowrap pl-[14px] min-[375px]:pl-[16px] sm:pl-[22px] lg:pl-[26px] pr-2.5 py-1 focus-visible:outline-offset-4 rounded-xl"
              aria-label="Hannachi Elektrohaushaltsgeräte & Ersatzteile: zur Startseite"
            >
              {/* Soft static radial ambient glow behind crest & wordmark (zero blur filter cost) */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-4 -inset-y-2 rounded-2xl bg-[radial-gradient(ellipse_48%_70%_at_18%_50%,rgba(56,189,248,0.22),transparent_70%),radial-gradient(ellipse_55%_65%_at_68%_50%,rgba(244,63,94,0.22),transparent_72%)] opacity-90 transition-opacity duration-300 group-hover:opacity-100"
              />

              <span
                aria-hidden="true"
                dir="ltr"
                translate="no"
                className="notranslate relative z-10 inline-flex flex-col items-stretch overflow-visible"
              >
                <span className="inline-flex items-baseline overflow-visible">
                  {/* Integrated Cobalt-Sapphire Medallion with Pure GPU-Composited Rotating Orbits */}
                  <span className="hannachi-crest-enter relative inline-flex items-baseline select-none font-sans text-[33px] min-[375px]:text-[37px] sm:text-[46px] lg:text-[50px] xl:text-[56px] font-black tracking-[-0.03em] leading-none overflow-visible transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035] active:scale-[0.97]">
                    {/* Elliptical Crest Stage: circular GPU-rotated layers scaled smoothly to oval (0% CPU SVG repaint) */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-[0.58em] top-[51%] -translate-y-1/2 w-[1.86em] h-[1.58em] flex items-center justify-center overflow-visible"
                    >
                      {/* Static Medallion Base SVG (painted once, cached permanently on GPU) */}
                      <svg
                        viewBox="0 0 92 78"
                        className="absolute inset-0 h-full w-full overflow-visible"
                        aria-hidden="true"
                      >
                        <defs>
                          <radialGradient id="navCrestGlow" cx="50%" cy="50%" r="50%">
                            <stop offset="56%" stopColor="#38BDF8" stopOpacity="0.34" />
                            <stop offset="82%" stopColor="#1974B8" stopOpacity="0.12" />
                            <stop offset="100%" stopColor="#071126" stopOpacity="0" />
                          </radialGradient>
                          <radialGradient id="navCrestCore" cx="38%" cy="28%" r="76%">
                            <stop offset="0%" stopColor="#256CE8" />
                            <stop offset="48%" stopColor="#0E348A" />
                            <stop offset="100%" stopColor="#051336" />
                          </radialGradient>
                        </defs>
                        <ellipse cx="46.5" cy="39" rx="39" ry="36" fill="url(#navCrestGlow)" />
                        <ellipse cx="46.5" cy="39" rx="28" ry="26" fill="url(#navCrestCore)" />
                        <ellipse
                          cx="46.5"
                          cy="39"
                          rx="25.6"
                          ry="23.8"
                          fill="none"
                          stroke="#03091B"
                          strokeWidth="1.2"
                          strokeOpacity="0.58"
                        />
                        <ellipse
                          cx="46.5"
                          cy="24.2"
                          rx="19.5"
                          ry="9.2"
                          fill="#FFFFFF"
                          fillOpacity="0.18"
                        />
                        <ellipse
                          cx="46.5"
                          cy="39"
                          rx="28"
                          ry="26"
                          fill="none"
                          stroke="#7DD3FC"
                          strokeWidth="1.35"
                          strokeOpacity="0.52"
                        />
                      </svg>

                      {/* Elliptical projection container so circular GPU rotations trace exact oval orbits at 120fps */}
                      <span
                        className="relative block w-[1.34em] h-[1.34em] shrink-0"
                        style={{ transform: "scaleY(0.928)" }}
                      >
                        {/* Inner counter-rotating sky-blue orbital arc (100% GPU compositor thread) */}
                        <svg
                          viewBox="0 0 80 80"
                          className="hannachi-orbit-ccw absolute inset-0 h-full w-full overflow-visible"
                          aria-hidden="true"
                        >
                          <circle
                            cx="40"
                            cy="40"
                            r="29.4"
                            fill="none"
                            stroke="#38BDF8"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeOpacity="0.76"
                            strokeDasharray="52 134"
                          />
                        </svg>

                        {/* Outer rotating luminous sapphire sweep arc + bright cyan leading tip (100% GPU compositor thread) */}
                        <svg
                          viewBox="0 0 80 80"
                          className="hannachi-orbit-cw absolute inset-0 h-full w-full overflow-visible"
                          aria-hidden="true"
                        >
                          <defs>
                            <linearGradient id="navOrbitArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                              <stop offset="0%" stopColor="#1974B8" stopOpacity="0.45" />
                              <stop offset="55%" stopColor="#38BDF8" />
                              <stop offset="100%" stopColor="#E0F2FE" />
                            </linearGradient>
                          </defs>
                          <circle
                            cx="40"
                            cy="40"
                            r="35.4"
                            fill="none"
                            stroke="url(#navOrbitArcGrad)"
                            strokeWidth="3.8"
                            strokeLinecap="round"
                            strokeDasharray="96 128"
                          />
                          <circle
                            cx="40"
                            cy="40"
                            r="35.4"
                            fill="none"
                            stroke="#F0F9FF"
                            strokeWidth="3.8"
                            strokeLinecap="round"
                            strokeOpacity="0.96"
                            strokeDasharray="24 200"
                            strokeDashoffset="-72"
                          />
                        </svg>
                      </span>
                    </span>

                    {/* Luminous H letter centered cleanly inside the rotating cobalt medallion */}
                    <span className="relative z-10 inline-block bg-gradient-to-b from-[#FFFFFF] via-[#FF8DA1] to-[#E12D4B] bg-clip-text text-transparent pb-[1px]">
                      H
                    </span>
                  </span>

                  {/* Trailing "annachi" letters with crisp GPU entrance & high-contrast specular rose-crimson finish */}
                  <span className="ml-[0.18em] inline-flex items-baseline">
                    {ANNACHI_LETTERS.map((char, idx) => (
                      <span
                        key={`${char}-${idx}`}
                        style={{ animationDelay: `${60 + idx * 32}ms` }}
                        className="hannachi-letter-enter inline-block font-sans text-[33px] min-[375px]:text-[37px] sm:text-[46px] lg:text-[50px] xl:text-[56px] font-black tracking-[-0.03em] leading-none bg-gradient-to-b from-[#FFF5F7] via-[#FF647F] to-[#D92341] bg-clip-text text-transparent pb-[1px]"
                      >
                        {char}
                      </span>
                    ))}
                  </span>
                </span>

                {/* Glowing ruby-rose accent bar with pure GPU-composited light sheen */}
                <span className="relative z-10 mt-[3px] h-[3px] w-full overflow-hidden rounded-full bg-white/[0.14]">
                  <span className="absolute inset-0 rounded-full bg-gradient-to-r from-[#C92A42] via-[#FF5E78] to-[#FFE4E9]" />
                  {!prefersReducedMotion && (
                    <span
                      aria-hidden="true"
                      className="hannachi-bar-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/95 to-transparent"
                    />
                  )}
                </span>

                {/* Crisp high-contrast signature sublabel for immediate brand recognition */}
                <span className="relative z-10 mt-[3px] flex items-center justify-between gap-1.5 text-[8.5px] min-[375px]:text-[9px] sm:text-[9.5px] lg:text-[10px] font-extrabold uppercase tracking-[0.18em] leading-none text-sky-200/90">
                  <span className="sm:hidden">Hausgeräte · Seit {business.founded}</span>
                  <span className="hidden sm:inline">Elektrohaushaltsgeräte · Osnabrück</span>
                </span>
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
                      ? "text-white font-bold"
                      : "text-slate-300/85 font-medium hover:text-white"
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
                      className="absolute inset-x-0.5 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#C92A42] to-[#E86A7D]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Minimal Theme Icon Toggle + Symmetrical Ruby CTA + Mobile Menu */}
          <div className="relative z-10 flex items-center gap-2 sm:gap-2.5 shrink-0 xl:justify-self-end">
            <button
              type="button"
              onClick={() => {
                triggerHapticFeedback(35);
                toggleTheme();
              }}
              aria-label={isDark ? "Hellmodus aktivieren" : "Dunkelmodus aktivieren"}
              aria-pressed={isDark}
              title={isDark ? "Zum Hellmodus wechseln" : "Zum Dunkelmodus wechseln"}
              className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] lg:h-10 lg:w-10 lg:min-h-[40px] lg:min-w-[40px] items-center justify-center rounded-xl border border-white/12 bg-white/[0.045] text-slate-200 transition-colors duration-150 hover:border-white/25 hover:bg-white/[0.1] hover:text-white active:scale-95 shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Sun size={16} className="text-amber-200" aria-hidden="true" />
              ) : (
                <Moon size={16} className="text-sky-200" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => openQuickRequest()}
              aria-expanded={isQuickRequestOpen}
              className="group hidden lg:inline-flex h-10 min-h-[40px] items-center gap-2 rounded-xl border border-[#E86A7D]/35 bg-[#C92A42] hover:bg-[#b52239] px-5 text-[13.5px] font-semibold text-white shadow-xs transition-all duration-150 hover:-translate-y-px whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Anfragen</span>
              <ArrowRight size={14} className="transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              className={`inline-flex items-center justify-center gap-2 h-11 min-h-[44px] w-11 min-w-[44px] sm:w-auto sm:px-4 rounded-xl border text-[13px] font-bold transition-colors duration-150 active:scale-95 lg:hidden whitespace-nowrap cursor-pointer ${
                open
                  ? "border-[#E86A7D]/55 bg-[#C92A42] text-white shadow-[0_6px_18px_-4px_rgba(201,42,66,0.48)]"
                  : "border-white/12 bg-white/[0.045] text-white hover:border-white/25 hover:bg-white/[0.1]"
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
              {open ? (
                <span key="nav-label-close" className="hidden sm:inline">
                  Schließen
                </span>
              ) : (
                <span key="nav-label-menu" className="hidden sm:inline">
                  Menü
                </span>
              )}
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
            className="absolute inset-x-0 top-full z-20 rounded-b-3xl border-b border-white/12 bg-primary-dark/98 dark:bg-slate-950/98 text-white shadow-2xl lg:hidden max-h-[calc(100dvh-3.75rem-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain will-change-transform"
          >
            <nav
              id="mobile-nav-drawer"
              aria-label="Mobile Seitennavigation"
              className="container-page pt-3.5 sm:pt-5 pb-2 max-w-2xl"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-accent-light">
                  Hausgeräte-Spezialist · Osnabrück
                </span>
                <span className="text-[11px] font-medium text-white/55">Seit {business.founded}</span>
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
                            ? "border-accent bg-accent text-white shadow-xs"
                            : "border-white/10 bg-white/[0.04] text-white hover:bg-white/10"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                              active ? "bg-white/20 text-white" : "bg-accent/15 text-accent-light"
                            }`}
                          >
                            <Icon size={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{p.label}</p>
                            <p
                              className={`text-xs truncate ${
                                active ? "text-white/90" : "text-white/60"
                              }`}
                            >
                              {p.sub}
                            </p>
                          </div>
                        </div>
                        <ArrowRight
                          size={16}
                          className={`shrink-0 ${active ? "text-white" : "text-white/40"}`}
                        />
                      </Link>
                    </motion.li>
                  );
                })}
              </motion.ul>

              <div className="mt-4 pt-3.5 border-t border-white/10 space-y-2.5">
                <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2.5">
                  <motion.a
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                    href={place.phoneHref}
                    onClick={() => triggerHapticFeedback(50)}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/8 px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors min-w-0"
                  >
                    <Phone size={15} className="text-emerald-400 shrink-0" />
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
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 transition-colors whitespace-nowrap min-w-0"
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

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/70">
                  <span className="truncate">{place.hoursSummary}</span>
                  <a
                    href={business.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => triggerHapticFeedback(35)}
                    className="inline-flex min-h-[44px] items-center px-1.5 -mr-1.5 font-bold text-sky-300 hover:underline shrink-0"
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
              <span className="h-1 w-10 rounded-full bg-white/25" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </header>
    </>
  );
}
