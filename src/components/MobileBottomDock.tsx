"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  FileText,
  Home,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { business } from "@/data/site";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { hapticTap, triggerHapticFeedback } from "@/lib/haptics";
import { useQuickRequest } from "@/components/QuickRequestSheet";

export interface MobileBottomDockProps {
  phoneHref?: string;
  whatsappHref?: string;
}

export default function MobileBottomDock({
  phoneHref = business.phoneHref,
  whatsappHref = business.whatsappHref,
}: MobileBottomDockProps) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const { place } = useGoogleLivePlace();
  const { isOpen: isQuickRequestOpen } = useQuickRequest();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 24;
      setIsScrolled((curr) => (curr !== next ? next : curr));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const isTextInput = (el: Element | null): boolean => {
      if (!el) return false;
      const tag = el.tagName;
      if (tag === "TEXTAREA" || tag === "SELECT") return true;
      if (tag === "INPUT") {
        const type = ((el as HTMLInputElement).type || "text").toLowerCase();
        return ![
          "checkbox",
          "radio",
          "button",
          "submit",
          "reset",
          "file",
          "range",
          "color",
        ].includes(type);
      }
      return (el as HTMLElement).isContentEditable === true;
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (window.innerWidth < 1024 && isTextInput(e.target as Element | null)) {
        setIsKeyboardOpen(true);
      }
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        if (!isTextInput(document.activeElement)) {
          setIsKeyboardOpen(false);
        }
      }, 80);
    };

    document.addEventListener("focusin", handleFocusIn);
    document.addEventListener("focusout", handleFocusOut);
    return () => {
      document.removeEventListener("focusin", handleFocusIn);
      document.removeEventListener("focusout", handleFocusOut);
    };
  }, []);

  const effectivePhoneHref = place.phoneHref || phoneHref;
  const effectivePhoneDisplay = place.phoneDisplay || business.phoneDisplay;
  const effectiveWhatsappHref = whatsappHref || business.whatsappHref;
  const shouldHideDock = isKeyboardOpen || isQuickRequestOpen;

  const cleanPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  const isHomeActive = cleanPath === "/";
  const isAnfrageActive = cleanPath.startsWith("/anfrage");
  const isContactActive = cleanPath.startsWith("/kontakt");

  const handleNavTap = () => {
    hapticTap();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hannachi-close-mobile-nav"));
    }
  };

  const handleDirectContactTap = () => {
    triggerHapticFeedback(35);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("hannachi-close-mobile-nav"));
    }
  };

  const tabSpring = prefersReducedMotion
    ? { duration: 0.1 }
    : { type: "spring" as const, stiffness: 300, damping: 28 };

  return (
    <motion.nav
      aria-label="Mobile Schnellnavigation & Direktkontakt"
      data-testid="mobile-bottom-dock"
      initial={prefersReducedMotion ? false : { y: 24, opacity: 0 }}
      animate={
        shouldHideDock ? { y: 96, opacity: 0 } : { y: 0, opacity: 1 }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0.1 }
          : { type: "spring", stiffness: 360, damping: 32, mass: 0.78 }
      }
      aria-hidden={shouldHideDock}
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden pointer-events-none px-2 min-[375px]:px-2.5 sm:px-4 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
    >
      {/* Calm, Always-Labeled Native App Touch Dock */}
      <div
        className={`${
          shouldHideDock ? "pointer-events-none" : "pointer-events-auto"
        } relative mx-auto grid w-full max-w-xl md:max-w-2xl grid-cols-5 items-stretch gap-1 sm:gap-1.5 rounded-2xl border ring-1 ring-inset ring-white/10 p-1 text-white transition-shadow duration-200 ${
          isScrolled
            ? "border-white/18 bg-[#071126]/98 dark:bg-slate-900/98 shadow-[0_18px_44px_rgba(2,6,23,0.72),inset_0_1px_0_rgba(255,255,255,0.12)]"
            : "border-white/12 bg-[#071126]/96 dark:bg-slate-900/96 shadow-[0_14px_34px_rgba(2,6,23,0.58),inset_0_1px_0_rgba(255,255,255,0.10)]"
        }`}
      >
        {/* 1. Start */}
        <Link
          href="/"
          onClick={handleNavTap}
          aria-current={isHomeActive ? "page" : undefined}
          data-testid="mobile-dock-home"
          className={`relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1 sm:px-2.5 py-1 transition-colors active:scale-[0.96] ${
            isHomeActive ? "text-white" : "text-white/65 hover:text-white"
          }`}
        >
          {isHomeActive && (
            <motion.span
              layoutId="mobile-dock-active-pill"
              transition={tabSpring}
              className="absolute inset-0 rounded-xl bg-sky-500/18 ring-1 ring-sky-400/35"
              aria-hidden="true"
            >
              <span className="absolute top-0.5 left-1/2 -translate-x-1/2 h-[2px] w-6 rounded-full bg-gradient-to-r from-[#0044B8] to-[#38BDF8] sm:hidden" />
            </motion.span>
          )}
          <motion.span
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: isHomeActive ? 1.08 : 1, y: isHomeActive ? -0.5 : 0 }
            }
            transition={tabSpring}
            className="relative z-10 inline-flex shrink-0"
          >
            <Home
              size={18}
              strokeWidth={isHomeActive ? 2.25 : 1.85}
              className={isHomeActive ? "text-sky-300" : ""}
              aria-hidden="true"
            />
          </motion.span>
          <span
            data-compact-label="true"
            className={`relative z-10 text-[10.5px] sm:text-xs tracking-tight leading-none truncate ${
              isHomeActive ? "font-bold text-white" : "font-medium"
            }`}
          >
            Start
          </span>
        </Link>

        {/* 2. Direct WhatsApp -> Opens WhatsApp directly */}
        <a
          href={effectiveWhatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleDirectContactTap}
          aria-label="Direkt per WhatsApp schreiben"
          data-testid="mobile-dock-whatsapp"
          className="relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1 sm:px-2.5 py-1 text-white bg-[#25D366]/14 ring-1 ring-[#4ADE80]/25 hover:bg-[#25D366]/24 active:scale-[0.96] transition-all"
        >
          <span className="relative flex items-center justify-center">
            <MessageCircle
              size={18}
              strokeWidth={2.1}
              className="text-[#4ADE80] shrink-0"
              aria-hidden="true"
            />
          </span>
          <span
            data-compact-label="true"
            translate="no"
            className="notranslate text-[10.5px] sm:text-xs font-bold tracking-tight leading-none text-emerald-50 truncate"
          >
            WhatsApp
          </span>
        </a>

        {/* 3. Direct Call -> Opens Phone dialer directly */}
        <a
          href={effectivePhoneHref}
          onClick={handleDirectContactTap}
          aria-label={`Direkt anrufen: ${effectivePhoneDisplay}`}
          data-testid="mobile-dock-call"
          className="relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1 sm:px-2.5 py-1 text-white bg-emerald-500/14 ring-1 ring-emerald-400/25 hover:bg-emerald-500/24 active:scale-[0.96] transition-all"
        >
          <span className="relative flex items-center justify-center">
            <Phone
              size={18}
              strokeWidth={2.1}
              className="text-emerald-300 shrink-0"
              aria-hidden="true"
            />
          </span>
          <span
            data-compact-label="true"
            className="text-[10.5px] sm:text-xs font-bold tracking-tight leading-none text-emerald-100 truncate"
          >
            Anrufen
          </span>
        </a>

        {/* 4. Anfragen -> Simple Inquiry Form */}
        <Link
          href="/anfrage"
          onClick={handleNavTap}
          aria-current={isAnfrageActive ? "page" : undefined}
          data-testid="mobile-dock-anfragen"
          className={`relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1 sm:px-2.5 py-1 transition-colors active:scale-[0.96] ${
            isAnfrageActive ? "text-white" : "text-white/75 hover:text-white"
          }`}
        >
          {isAnfrageActive && (
            <motion.span
              layoutId="mobile-dock-active-pill"
              transition={tabSpring}
              className="absolute inset-0 rounded-xl bg-sky-500/18 ring-1 ring-sky-400/35"
              aria-hidden="true"
            >
              <span className="absolute top-0.5 left-1/2 -translate-x-1/2 h-[2px] w-6 rounded-full bg-gradient-to-r from-[#0044B8] to-[#38BDF8] sm:hidden" />
            </motion.span>
          )}
          <motion.span
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: isAnfrageActive ? 1.08 : 1, y: isAnfrageActive ? -0.5 : 0 }
            }
            transition={tabSpring}
            className="relative z-10 inline-flex shrink-0"
          >
            <FileText
              size={18}
              strokeWidth={isAnfrageActive ? 2.25 : 1.9}
              className={isAnfrageActive ? "text-sky-300" : "text-sky-200/90"}
              aria-hidden="true"
            />
          </motion.span>
          <span
            data-compact-label="true"
            className={`relative z-10 text-[10.5px] sm:text-xs tracking-tight leading-none truncate ${
              isAnfrageActive ? "font-bold text-white" : "font-semibold"
            }`}
          >
            Anfragen
          </span>
        </Link>

        {/* 5. Kontakt */}
        <Link
          href="/kontakt"
          onClick={handleNavTap}
          aria-current={isContactActive ? "page" : undefined}
          data-testid="mobile-dock-kontakt"
          className={`relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1 sm:px-2.5 py-1 transition-colors active:scale-[0.96] ${
            isContactActive ? "text-white" : "text-white/65 hover:text-white"
          }`}
        >
          {isContactActive && (
            <motion.span
              layoutId="mobile-dock-active-pill"
              transition={tabSpring}
              className="absolute inset-0 rounded-xl bg-sky-500/18 ring-1 ring-sky-400/35"
              aria-hidden="true"
            >
              <span className="absolute top-0.5 left-1/2 -translate-x-1/2 h-[2px] w-6 rounded-full bg-gradient-to-r from-[#0044B8] to-[#38BDF8] sm:hidden" />
            </motion.span>
          )}
          <motion.span
            animate={
              prefersReducedMotion
                ? undefined
                : { scale: isContactActive ? 1.08 : 1, y: isContactActive ? -0.5 : 0 }
            }
            transition={tabSpring}
            className="relative z-10 flex items-center justify-center"
          >
            <MapPin
              size={18}
              strokeWidth={isContactActive ? 2.25 : 1.85}
              className={isContactActive ? "text-sky-300" : ""}
              aria-hidden="true"
            />
          </motion.span>
          <span
            data-compact-label="true"
            className={`relative z-10 text-[10.5px] sm:text-xs tracking-tight leading-none truncate ${
              isContactActive ? "font-bold text-white" : "font-medium"
            }`}
          >
            Kontakt
          </span>
        </Link>
      </div>
    </motion.nav>
  );
}
