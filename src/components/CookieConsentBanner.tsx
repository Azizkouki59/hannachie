"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import { ShieldCheck, MapPin, Sliders, Check, X } from "lucide-react";
import { useConsent } from "@/lib/consent";
import { hapticDismiss, hapticTap } from "@/lib/haptics";

export default function CookieConsentBanner() {
  const {
    isBannerOpen,
    isCustomizing,
    preferences,
    acceptAll,
    rejectNonEssential,
    saveCustomPreferences,
    closeBanner,
  } = useConsent();

  const [externalMediaSelected, setExternalMediaSelected] = useState(
    preferences.externalMedia
  );
  const [showDetails, setShowDetails] = useState(isCustomizing);
  const prefersReducedMotion = useReducedMotion();
  const dragControls = useDragControls();

  const handleBannerDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.y > 75 || info.velocity.y > 380) {
      hapticDismiss();
      closeBanner();
    }
  };

  useEffect(() => {
    if (isBannerOpen) {
      setExternalMediaSelected(preferences.externalMedia);
      setShowDetails(isCustomizing);
    }
  }, [isBannerOpen, isCustomizing, preferences.externalMedia]);

  useEffect(() => {
    if (!isBannerOpen) return undefined;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeBanner();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isBannerOpen, closeBanner]);

  return (
    <AnimatePresence>
      {isBannerOpen && (
      <div
        role="dialog"
        aria-modal="false"
        aria-labelledby="cookie-consent-title"
        aria-describedby="cookie-consent-desc-short cookie-consent-desc"
        className="fixed bottom-0 inset-x-0 z-50 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-5 lg:pb-[max(1.25rem,env(safe-area-inset-bottom))] pointer-events-none"
      >
        <motion.div
          drag={prefersReducedMotion ? false : "y"}
          dragControls={dragControls}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.05, bottom: 0.9 }}
          onDragEnd={handleBannerDragEnd}
          initial={prefersReducedMotion ? { opacity: 0 } : { y: 40, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { y: 48, opacity: 0, scale: 0.98 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.12 }
              : { type: "spring", stiffness: 380, damping: 32 }
          }
          className="pointer-events-auto mx-auto max-w-4xl max-h-[calc(100dvh-5rem-env(safe-area-inset-bottom))] lg:max-h-[85dvh] overflow-y-auto overscroll-contain rounded-[14px] border border-white/15 bg-primary/[0.98] dark:bg-slate-900/[0.98] lg:bg-primary/95 lg:dark:bg-slate-900/95 lg:backdrop-blur-xl px-4 pt-2 pb-3.5 sm:p-6 text-white shadow-[0_20px_60px_-20px_rgba(6,14,32,0.6)]"
        >
          {/* Mobile Swipe-Down Handle */}
          <div
            onPointerDown={(e) => {
              if (!prefersReducedMotion) {
                dragControls.start(e);
              }
            }}
            aria-hidden="true"
            className="pb-1.5 flex justify-center sm:hidden touch-none select-none cursor-grab active:cursor-grabbing"
          >
            <span className="h-1 w-10 rounded-full bg-white/25" />
          </div>

          <div className="flex flex-col gap-2 sm:gap-4">
            {/* Header row */}
            <div
              onPointerDown={(e) => {
                if (!prefersReducedMotion) {
                  dragControls.start(e);
                }
              }}
              className="flex items-center justify-between gap-3 touch-none sm:touch-auto"
            >
              <div className="flex items-center gap-2.5">
                <span className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                  <ShieldCheck size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="cookie-consent-title"
                    className="text-[16px] sm:text-lg font-semibold tracking-tight text-white"
                  >
                    <span className="sm:hidden">Datenschutz-Einstellungen</span>
                    <span className="hidden sm:inline">Privatsphäre- &amp; Cookie-Einstellungen</span>
                  </h2>
                  <p className="hidden sm:block text-xs text-white/65">
                    <span translate="no" className="notranslate">
                      Hannachi
                    </span>{" "}
                    Elektrohaushaltsgeräte &amp; Ersatzteile ·{" "}
                    <span translate="no" className="notranslate">
                      Osnabrück
                    </span>
                  </p>
                </div>
              </div>
              <motion.button
                whileTap={prefersReducedMotion ? undefined : { scale: 0.9 }}
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={closeBanner}
                aria-label="Hinweis schließen"
                className="-my-1.5 -mr-2 flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </motion.button>
            </div>

            {/* Description */}
            {/* Phones: short first layer so the page stays visible; full text from sm up */}
            <p id="cookie-consent-desc-short" className="sm:hidden text-[14px] text-white/85 leading-snug">
              Auf dieser Seite gibt es keine Werbe- oder Tracking-Cookies. Nur{" "}
              <strong translate="no" className="notranslate text-white">Google Maps</strong>{" "}
              lädt erst nach Ihrer Zustimmung, jederzeit widerrufbar.
            </p>
            <p
              id="cookie-consent-desc"
              className="hidden sm:block text-xs sm:text-sm text-white/80 leading-relaxed"
            >
              Auf dieser Website setzen wir keine Werbe- oder Tracking-Cookies ein. Nur technisch notwendige
              Einstellungen (z. B. Hell-/Dunkelmodus oder ein begonnener Formular-Entwurf) werden gemäß{" "}
              <strong translate="no" className="notranslate text-white">
                § 25 Abs. 2 TDDDG
              </strong>{" "}
              lokal gespeichert. Wenn Sie möchten, können Sie zusätzlich{" "}
              <strong translate="no" className="notranslate text-white">
                Google Maps
              </strong>{" "}
              (<span translate="no" className="notranslate">Google Ireland / USA</span>,{" "}
              <span translate="no" className="notranslate">Art. 6 Abs. 1 lit. a DSGVO</span>) freischalten, jederzeit widerrufbar.
            </p>

            {/* Granular Customization Section */}
            <AnimatePresence initial={false}>
            {(showDetails || isCustomizing) && (
              <motion.div
                key="cookie-details"
                initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                transition={{
                  height: { type: "spring", stiffness: 360, damping: 32 },
                  opacity: { duration: 0.18 },
                }}
                className="overflow-hidden"
              >
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 sm:p-4 text-xs">
                {/* 1. Essential Category */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-xs sm:text-sm">
                        Essenzielle Funktionen
                      </span>
                      <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300 uppercase">
                        Immer aktiv
                      </span>
                    </div>
                    <p className="mt-1 text-white/70 leading-relaxed">
                      Erforderlich für die Grundfunktionen der Website, Navigation,
                      sichere Formularbedienung und Speicherung Ihrer
                      Designeinstellungen (Hell/Dunkel).
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked
                    disabled
                    aria-label="Essenzielle Funktionen immer aktiv"
                    className="mt-1 h-4 w-4 rounded accent-accent cursor-not-allowed opacity-80"
                  />
                </div>

                {/* 2. External Media Category */}
                <div className="flex items-start justify-between gap-3 pt-1">
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white text-xs sm:text-sm flex items-center gap-1.5">
                        <MapPin size={14} className="text-white/70 shrink-0" aria-hidden="true" />
                        <span>
                          Externe Medien (
                          <span translate="no" className="notranslate">
                            Google Maps
                          </span>
                          )
                        </span>
                      </span>
                    </div>
                    <p className="mt-1 text-white/70 leading-relaxed">
                      Ermöglicht das direkte Laden der interaktiven{" "}
                      <span translate="no" className="notranslate">
                        Google-Maps
                      </span>
                      -Karte zur Orientierung in{" "}
                      <span translate="no" className="notranslate">
                        Osnabrück
                      </span>
                      . Hierbei wird Ihre IP-Adresse an{" "}
                      <span translate="no" className="notranslate">
                        Google LLC
                      </span>{" "}
                      (USA) übermittelt (zertifiziert nach{" "}
                      <span translate="no" className="notranslate">
                        EU-US Data Privacy Framework
                      </span>
                      ).
                    </p>
                  </div>
                  <label className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-end cursor-pointer">
                    <input
                      type="checkbox"
                      checked={externalMediaSelected}
                      onChange={(e) => setExternalMediaSelected(e.target.checked)}
                      aria-label="Google Maps externe Medien aktivieren"
                      className="sr-only peer"
                    />
                    <div className="relative w-11 h-6 bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#30d158]"></div>
                  </label>
                </div>
              </div>
              </motion.div>
            )}
            </AnimatePresence>

            {/* Actions & Links */}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-1 sm:gap-3 sm:pt-2 sm:border-t sm:border-white/10">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0 text-[13px] sm:text-xs text-white/70">
                {!showDetails && !isCustomizing && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setShowDetails(true);
                      }}
                      className="sm:hidden inline-flex min-h-[40px] items-center font-semibold text-white underline underline-offset-4 cursor-pointer"
                    >
                      Anpassen
                    </button>
                    <span aria-hidden="true" className="sm:hidden">·</span>
                  </>
                )}
                <Link
                  href="/datenschutz"
                  onClick={closeBanner}
                  className="inline-flex min-h-[40px] sm:min-h-0 items-center hover:text-white underline underline-offset-4"
                >
                  Datenschutzerklärung
                </Link>
                <span aria-hidden="true">·</span>
                <Link
                  href="/impressum"
                  onClick={closeBanner}
                  className="inline-flex min-h-[40px] sm:min-h-0 items-center hover:text-white underline underline-offset-4"
                >
                  Impressum
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                {!showDetails && !isCustomizing ? (
                  <>
                    <motion.button
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        setShowDetails(true);
                      }}
                      className="hidden sm:inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      <Sliders size={13} aria-hidden="true" />
                      <span>Anpassen</span>
                    </motion.button>
                    <motion.button
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        rejectNonEssential();
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center rounded-[8px] border border-white/30 bg-white/12 px-4 py-2 text-[14px] sm:text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      Nur notwendige
                    </motion.button>
                    <motion.button
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        acceptAll();
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-accent px-3 py-2 text-[14px] sm:text-xs font-semibold sm:font-medium text-white shadow-sm hover:bg-accent-hover transition-colors cursor-pointer"
                    >
                      <Check size={14} aria-hidden="true" />
                      <span>Alle akzeptieren</span>
                    </motion.button>
                  </>
                ) : (
                  <>
                    <motion.button
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        rejectNonEssential();
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center rounded-[8px] border border-white/30 bg-white/12 px-4 py-2 text-[14px] sm:text-xs font-medium text-white hover:bg-white/20 transition-colors cursor-pointer"
                    >
                      Nur notwendige
                    </motion.button>
                    <motion.button
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        saveCustomPreferences(externalMediaSelected);
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center rounded-[8px] bg-accent px-4 py-2 text-[14px] sm:text-xs font-medium text-white hover:bg-accent-hover transition-colors cursor-pointer"
                    >
                      Auswahl speichern
                    </motion.button>
                    <motion.button
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                      type="button"
                      onClick={() => {
                        hapticTap();
                        acceptAll();
                      }}
                      className="col-span-2 sm:col-span-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-accent px-4 py-2 text-[14px] sm:text-xs font-medium text-white shadow-sm hover:bg-accent-hover transition-colors cursor-pointer"
                    >
                      <Check size={14} aria-hidden="true" />
                      <span>Alle akzeptieren</span>
                    </motion.button>
                  </>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
      )}
    </AnimatePresence>
  );
}
