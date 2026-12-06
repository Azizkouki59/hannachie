"use client";
import React, { useState } from "react";
import Link from "next/link";
import {
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  Sliders,
  ExternalLink,
} from "lucide-react";
import { business, services, nav } from "@/data/site";
import { useConsent } from "@/lib/consent";
import { useHoursSummary } from "@/lib/useSiteStatus";
import AvailabilityBadge from "@/components/AvailabilityBadge";

export default function Footer() {
  const hoursSummary = useHoursSummary();
  const { openConsentManager } = useConsent();

  return (
    <>
      <footer className="relative bg-surface dark:bg-slate-950 text-ink-muted dark:text-slate-300 border-t border-primary/[0.08] dark:border-white/10 pb-[calc(4.75rem+env(safe-area-inset-bottom))] lg:pb-0">
        <div
          aria-hidden="true"
          className="hidden"
        />
        <div className="container-page grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 py-10 sm:py-12">
          {/* Brand & Legal Positioning */}
          <div className="sm:col-span-2 lg:col-span-4">
            <div className="flex flex-col items-start gap-2">
              <div className="inline-flex flex-col items-stretch">
                <p
                  translate="no"
                  style={{ fontFamily: '"Georgia", "Times New Roman", Times, serif' }}
                  className="notranslate italic text-2xl sm:text-3xl font-bold tracking-[-0.015em] text-[#003399] dark:text-white leading-none"
                >
                  {business.name}
                </p>
                <span
                  aria-hidden="true"
                  className="mt-[3px] h-[2px] w-full rounded-full bg-gradient-to-r from-[#003399] via-[#0055D4] to-[#60A5FA] dark:from-[#38BDF8] dark:via-[#60A5FA] dark:to-white/90"
                />
              </div>
              <p className="text-xs font-medium tracking-wide text-ink-muted dark:text-slate-400">
                {business.tagline}
              </p>
            </div>
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed">
              Ihr Fachhandel für Hausgeräte in{" "}
              <span translate="no" className="notranslate">
                {business.city}
              </span>{" "}
              seit {business.founded}: Bei Inhaber{" "}
              <span translate="no" className="notranslate">
                {business.owner}
              </span>{" "}
              bekommen Sie eine{" "}
              <strong className="text-primary dark:text-slate-100 font-semibold">
                ehrliche Beratung, Original-Ersatzteile nach{" "}
                <span translate="no" className="notranslate">
                  E-Nr.
                </span>
              </strong>{" "}
              und ausgewählte Markengeräte auf Anfrage.
            </p>
            <p className="mt-2 max-w-sm text-[11px] leading-relaxed text-ink-muted dark:text-slate-400">
              Handelsgewerbe gemäß{" "}
              <span translate="no" className="notranslate">
                § 14 GewO
              </span>{" "}
              (kein Handwerks- oder Meisterbetrieb i. S. d.{" "}
              <span translate="no" className="notranslate">
                HwO
              </span>
              ).{" "}
              <Link
                href="/impressum#gewerbe"
                className="text-ink-muted hover:text-accent dark:hover:text-accent-light underline underline-offset-2"
              >
                Rechtliche Hinweise
              </Link>
            </p>

            {/* Social Media Section */}
            <div className="mt-5 pt-4 border-t border-primary/[0.08] dark:border-white/10 max-w-sm">
              <p className="text-xs font-medium text-ink-muted dark:text-slate-400 mb-2.5">
                Aktuelles auf Facebook
              </p>
              <a
                href={business.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Auf Facebook folgen: @hannachi.elektroservice (öffnet neues Fenster)"
                data-testid="footer-facebook-link"
                className="group inline-flex w-full sm:w-auto min-h-[46px] items-center justify-between sm:justify-start gap-2.5 rounded-full border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 hover:border-accent/40 dark:hover:bg-slate-800 px-3.5 py-2 text-xs transition-colors"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1877F2] text-white">
                    <FacebookIcon className="h-4 w-4" />
                  </span>
                  <span className="leading-tight min-w-0">
                    <span className="block font-medium text-primary dark:text-slate-100 truncate">
                      Auf{" "}
                      <span translate="no" className="notranslate">
                        Facebook
                      </span>{" "}
                      folgen
                    </span>
                    <span
                      dir="ltr"
                      translate="no"
                      className="notranslate block text-[11px] font-normal text-ink-muted dark:text-slate-400 truncate"
                    >
                      @{business.facebookHandle}
                    </span>
                  </span>
                </span>
                <ExternalLink
                  size={13}
                  className="ml-1 shrink-0 text-ink-muted dark:text-slate-400 group-hover:text-accent dark:group-hover:text-accent-light transition-colors"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>

          {/* Nav */}
          <FooterCol title="Seiten" colSpan="lg:col-span-2">
            {nav.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className="inline-flex min-h-[44px] sm:min-h-0 w-full items-center hover:text-accent transition-colors"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </FooterCol>

          {/* Geräte & Ersatzteile */}
          <FooterCol title="Geräte & Teile" colSpan="lg:col-span-3">
            {services.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/leistungen/${s.slug}`}
                  className="inline-flex min-h-[44px] sm:min-h-0 w-full items-center hover:text-accent transition-colors"
                >
                  {s.title}
                </Link>
              </li>
            ))}
          </FooterCol>

          {/* Contact */}
          <div className="sm:col-span-2 lg:col-span-3">
            <h2 className="text-xs font-semibold text-primary dark:text-slate-200">
              Kontakt &amp; Termine
            </h2>
            <address className="mt-4 space-y-3 text-[13px] sm:text-[14px] not-italic leading-relaxed">
              <div className="flex items-start gap-2">
                <MapPin size={15} className="mt-0.5 shrink-0 text-accent dark:text-accent-light" />
                <div>
                  <span className="block text-primary dark:text-slate-100 font-semibold">
                    <span translate="no" className="notranslate">
                      {business.city}
                    </span>{" "}
                    &amp; Umgebung
                  </span>
                  <span className="block text-xs text-ink-muted dark:text-slate-400">
                    <span translate="no" className="notranslate">
                      {business.street}, {business.zip} {business.city}
                    </span>{" "}
                    · Termine nach Vereinbarung
                  </span>
                </div>
              </div>
              <p className="flex items-center gap-2">
                <Phone size={15} className="shrink-0 text-accent dark:text-accent-light" />
                <a
                  href={business.phoneHref}
                  dir="ltr"
                  translate="no"
                  className="notranslate inline-flex min-h-[44px] sm:min-h-0 items-center hover:text-accent dark:hover:text-accent-light transition-colors font-medium text-primary dark:text-slate-100 tabular-nums"
                >
                  {business.phoneDisplay}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <MessageCircle size={15} className="shrink-0 text-accent dark:text-accent-light" aria-hidden="true" />
                <a
                  href={business.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center hover:text-accent dark:hover:text-accent-light transition-colors font-medium text-primary dark:text-slate-100"
                >
                  <span translate="no" className="notranslate">
                    WhatsApp
                  </span>
                  <span className="ml-1 font-normal text-ink-muted dark:text-slate-400">(am schnellsten)</span>
                </a>
              </p>
              <div className="flex items-start gap-2 text-ink-muted dark:text-slate-400 text-xs">
                <Clock size={14} className="shrink-0 text-accent dark:text-accent-light mt-0.5" />
                <div>
                  <span>{hoursSummary}</span>
                  <span className="block text-[11px] font-semibold text-ink-muted dark:text-slate-400">
                    Termine nach Vereinbarung · Telefon &amp;{" "}
                    <span translate="no" className="notranslate">
                      WhatsApp
                    </span>
                  </span>
                  <AvailabilityBadge tone="light" className="mt-1 text-[11px]" />
                </div>
              </div>
              <p className="flex items-center gap-2 pt-0.5">
                <FacebookIcon className="h-3.5 w-3.5 shrink-0 text-accent dark:text-accent-light" />
                <a
                  href={business.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1 hover:text-accent dark:hover:text-accent-light transition-colors font-semibold text-ink-muted dark:text-slate-300 text-xs"
                >
                  <span translate="no" className="notranslate">
                    Facebook · Hannachi Osnabrück
                  </span>
                  <ExternalLink size={11} className="opacity-75" aria-hidden="true" />
                </a>
              </p>
            </address>
          </div>
        </div>

        {/* Bottom bar with clean standard legal links */}
        <div className="border-t border-primary/[0.08] dark:border-white/10">
          <div className="container-page flex flex-col items-center text-center gap-3 py-5 sm:py-6 text-[13px] text-ink-muted dark:text-slate-400 lg:flex-row lg:items-center lg:justify-between lg:text-left">
            <p className="leading-relaxed">
              © {new Date().getFullYear()}{" "}
              <span translate="no" className="notranslate">
                {business.name}
              </span>{" "}
              {business.tagline} ·{" "}
              <span translate="no" className="notranslate">
                {business.city}
              </span>
            </p>
            <ul className="flex flex-wrap items-center justify-center lg:justify-end gap-x-4 gap-y-1 sm:gap-x-6">
              <li>
                <a
                  href={business.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Hannachi Elektrohaushaltsgeräte & Ersatzteile auf Facebook"
                  className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 font-semibold text-ink-muted dark:text-slate-300 hover:text-accent dark:hover:text-accent-light transition-colors"
                >
                  <FacebookIcon className="h-3.5 w-3.5" />
                  <span translate="no" className="notranslate">
                    Facebook
                  </span>
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openConsentManager}
                  className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 hover:text-accent dark:hover:text-accent-light transition-colors text-left cursor-pointer"
                  aria-label="Cookie-Einstellungen anpassen oder widerrufen"
                >
                  <Sliders size={13} aria-hidden="true" />
                  <span>Cookie-Einstellungen</span>
                </button>
              </li>
              <li>
                <Link
                  href="/impressum#garantie"
                  className="inline-flex min-h-[44px] sm:min-h-[36px] items-center hover:text-accent dark:hover:text-accent-light transition-colors"
                >
                  Garantie &amp;{" "}
                  <span translate="no" className="notranslate ml-1">
                    ElektroG
                  </span>
                </Link>
              </li>
              <li>
                <Link
                  href="/impressum"
                  className="inline-flex min-h-[44px] sm:min-h-[36px] items-center font-semibold text-ink-muted dark:text-slate-300 hover:text-accent dark:hover:text-accent-light transition-colors"
                >
                  Impressum
                </Link>
              </li>
              <li>
                <Link
                  href="/datenschutz"
                  className="inline-flex min-h-[44px] sm:min-h-[36px] items-center font-semibold text-ink-muted dark:text-slate-300 hover:text-accent dark:hover:text-accent-light transition-colors"
                >
                  Datenschutzerklärung
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}

function FooterCol({
  title,
  colSpan = "md:col-span-2",
  children,
}: {
  title: string;
  colSpan?: string;
  children: React.ReactNode;
}) {
  const [openOnMobile, setOpenOnMobile] = useState(false);

  return (
    <div className={`${colSpan} border-b border-primary/[0.08] dark:border-white/10 pb-3 sm:border-b-0 sm:pb-0`}>
      <button
        type="button"
        onClick={() => setOpenOnMobile((prev) => !prev)}
        aria-expanded={openOnMobile}
        className="flex min-h-[44px] sm:min-h-0 w-full items-center justify-between text-left text-xs font-semibold text-primary dark:text-slate-200 sm:pointer-events-none cursor-pointer sm:cursor-default"
      >
        <span>{title}</span>
        <span className="text-sm font-semibold text-ink-muted sm:hidden">
          {openOnMobile ? <span key="f-minus">−</span> : <span key="f-plus">+</span>}
        </span>
      </button>
      <ul
        className={`${
          openOnMobile ? "mt-2 block" : "hidden"
        } sm:mt-4 sm:block space-y-2 text-[13px] pb-2 sm:pb-0`}
      >
        {children}
      </ul>
    </div>
  );
}

function FacebookIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    </svg>
  );
}

