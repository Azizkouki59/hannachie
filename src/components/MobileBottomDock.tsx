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
        } relative mx-auto grid w-full max-w-xl md:max-w-2xl grid-cols-5 items-stretch gap-1 rounded-[26px] p-1 bg-white/80 dark:bg-[#1d1d1f]/80 backdrop-blur-xl backdrop-saturate-150 border border-black/[0.06] dark:border-white/10 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.25)] text-[#1d1d1f] dark:text-white`}
      >
        {/* 1. Start */}
        <Link
          href="/"
          onClick={handleNavTap}
          aria-current={isHomeActive ? "page" : undefined}
          data-testid="mobile-dock-home"
          className={`relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-[20px] px-1 sm:px-2.5 py-1 transition-colors active:scale-[0.96] ${
            isHomeActive ? "text-accent dark:text-accent-light" : "text-[#6e6e73] dark:text-[#a1a1a6]"
          }`}
        >
          {isHomeActive && (
            <motion.span
              layoutId="mobile-dock-active-pill"
              transition={tabSpring}
              className="absolute inset-0 rounded-[20px] bg-black/[0.05] dark:bg-white/10"
              aria-hidden="true"
            >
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
              
              aria-hidden="true"
            />
          </motion.span>
          <span
            data-compact-label="true"
            className={`relative z-10 text-[10.5px] sm:text-xs tracking-tight leading-none truncate ${
              isHomeActive ? "font-semibold" : "font-medium"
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
          className="relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-[20px] px-1 sm:px-2.5 py-1 text-[#1d1d1f] dark:text-white active:scale-[0.96] transition-all"
        >
          <span className="relative flex items-center justify-center">
            <MessageCircle
              size={18}
              strokeWidth={2.1}
              className="text-[#25D366] shrink-0"
              aria-hidden="true"
            />
          </span>
          <span
            data-compact-label="true"
            translate="no"
            className="notranslate text-[10.5px] sm:text-xs font-semibold tracking-tight leading-none truncate"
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
          className="relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-[20px] px-1 sm:px-2.5 py-1 text-[#1d1d1f] dark:text-white active:scale-[0.96] transition-all"
        >
          <span className="relative flex items-center justify-center">
            <Phone
              size={18}
              strokeWidth={2.1}
              className="text-[#30d158] shrink-0"
              aria-hidden="true"
            />
          </span>
          <span
            data-compact-label="true"
            className="text-[10.5px] sm:text-xs font-semibold tracking-tight leading-none truncate"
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
          className={`relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-[20px] px-1 sm:px-2.5 py-1 transition-colors active:scale-[0.96] ${
            isAnfrageActive ? "text-accent dark:text-accent-light" : "text-[#6e6e73] dark:text-[#a1a1a6]"
          }`}
        >
          {isAnfrageActive && (
            <motion.span
              layoutId="mobile-dock-active-pill"
              transition={tabSpring}
              className="absolute inset-0 rounded-[20px] bg-black/[0.05] dark:bg-white/10"
              aria-hidden="true"
            >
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
              
              aria-hidden="true"
            />
          </motion.span>
          <span
            data-compact-label="true"
            className={`relative z-10 text-[10.5px] sm:text-xs tracking-tight leading-none truncate ${
              isAnfrageActive ? "font-semibold text-white" : "font-semibold"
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
          className={`relative flex min-w-0 min-h-[46px] flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-[20px] px-1 sm:px-2.5 py-1 transition-colors active:scale-[0.96] ${
            isContactActive ? "text-accent dark:text-accent-light" : "text-[#6e6e73] dark:text-[#a1a1a6]"
          }`}
        >
          {isContactActive && (
            <motion.span
              layoutId="mobile-dock-active-pill"
              transition={tabSpring}
              className="absolute inset-0 rounded-[20px] bg-black/[0.05] dark:bg-white/10"
              aria-hidden="true"
            >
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
              
              aria-hidden="true"
            />
          </motion.span>
          <span
            data-compact-label="true"
            className={`relative z-10 text-[10.5px] sm:text-xs tracking-tight leading-none truncate ${
              isContactActive ? "font-semibold" : "font-medium"
            }`}
          >
            Kontakt
          </span>
        </Link>
      </div>
    </motion.nav>
  );
}
