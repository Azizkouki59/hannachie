"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  FileText,
  MessageCircle,
  Phone,
} from "lucide-react";
import { business } from "@/data/site";
import { useGoogleLivePlace } from "@/lib/googlePlaceLive";
import { hapticTap, triggerHapticFeedback } from "@/lib/haptics";
import { useConsent } from "@/lib/consent";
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
  // Solange der Datenschutz-Hinweis offen ist, steht er unten; die Leiste
  // würde ihn sonst verdecken.
  const { isBannerOpen } = useConsent();
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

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
  const shouldHideDock = isKeyboardOpen || isQuickRequestOpen || isBannerOpen;

  const cleanPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;

  const isAnfrageActive = cleanPath.startsWith("/anfrage");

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
      className="vt-dock fixed inset-x-0 bottom-0 z-40 lg:hidden pointer-events-none px-2 min-[375px]:px-2.5 sm:px-4 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
    >
      {/* Calm, Always-Labeled Native App Touch Dock */}
      <div
        className={`${
          shouldHideDock ? "pointer-events-none" : "pointer-events-auto"
        } relative mx-auto grid w-full max-w-xl md:max-w-2xl grid-cols-3 items-stretch gap-1 rounded-[14px] p-1 bg-white/[0.98] dark:bg-slate-900/[0.98] border border-rule dark:border-white/12 shadow-[0_8px_28px_-10px_rgba(15,23,42,0.18)] text-primary dark:text-white`}
      >
        {/* 1. Direct WhatsApp -> Opens WhatsApp directly */}
        <a
          href={effectiveWhatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleDirectContactTap}
          aria-label="Direkt per WhatsApp schreiben"
          data-testid="mobile-dock-whatsapp"
          className="relative flex min-w-0 min-h-[50px] flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-[10px] px-0.5 sm:px-2.5 py-1 text-primary dark:text-slate-100 active:scale-[0.96] transition-[scale] duration-150 ease-[cubic-bezier(0.2,0,0,1)]"
        >
          <span className="relative flex items-center justify-center">
            <MessageCircle
              size={18}
              strokeWidth={2}
              className="text-signal dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
          </span>
          <span
            data-compact-label="true"
            translate="no"
            className="notranslate text-[12.5px] sm:text-[13px] font-medium tracking-tight leading-none truncate"
          >
            WhatsApp
          </span>
        </a>

        {/* 2. Direct Call -> Opens Phone dialer directly */}
        <a
          href={effectivePhoneHref}
          onClick={handleDirectContactTap}
          aria-label={`Direkt anrufen: ${effectivePhoneDisplay}`}
          data-testid="mobile-dock-call"
          className="relative flex min-w-0 min-h-[50px] flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-[10px] px-0.5 sm:px-2.5 py-1 text-primary dark:text-slate-100 active:scale-[0.96] transition-[scale] duration-150 ease-[cubic-bezier(0.2,0,0,1)]"
        >
          <span className="relative flex items-center justify-center">
            <Phone
              size={18}
              strokeWidth={2}
              className="text-accent dark:text-accent-light shrink-0"
              aria-hidden="true"
            />
          </span>
          <span
            data-compact-label="true"
            className="text-[12.5px] sm:text-[13px] font-medium tracking-tight leading-none truncate"
          >
            Anrufen
          </span>
        </a>

        {/* 3. Anfragen -> Simple Inquiry Form */}
        <Link
          href="/anfrage"
          onClick={handleNavTap}
          aria-current={isAnfrageActive ? "page" : undefined}
          data-testid="mobile-dock-anfragen"
          className={`relative flex min-w-0 min-h-[50px] flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-[10px] px-0.5 sm:px-2.5 py-1 transition-[color,scale] duration-150 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.96] ${
            isAnfrageActive ? "text-accent dark:text-accent-light" : "text-ink-muted dark:text-slate-400"
          }`}
        >
          {isAnfrageActive && (
            <motion.span
              layoutId="mobile-dock-active-pill"
              transition={tabSpring}
              className="absolute inset-0 rounded-[10px] bg-accent/[0.08] dark:bg-accent/20"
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
            className={`relative z-10 text-[12.5px] sm:text-[13px] tracking-tight leading-none truncate ${
              isAnfrageActive ? "font-semibold" : "font-medium"
            }`}
          >
            Anfragen
          </span>
        </Link>

      </div>
    </motion.nav>
  );
}
