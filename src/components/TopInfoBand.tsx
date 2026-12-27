"use client";

import Link from "next/link";
import { FileText, MessageCircle, Plane, Car } from "lucide-react";
import { triggerHapticFeedback } from "@/lib/haptics";
import { useLiveStatus } from "@/lib/useSiteStatus";
import { NewYearBandGreeting } from "@/components/NewYear";

/**
 * Schmale Leiste ganz oben, über der Navigation: links die Erreichbarkeit,
 * rechts das Impressum. Sie ist beim Öffnen jeder Seite sofort sichtbar und
 * scrollt dann weg, die Navigation bleibt oben stehen.
 */
export default function TopInfoBand({ cleanPath }: { cleanPath: string }) {
  const isImpressum = cleanPath === "/impressum";
  const status = useLiveStatus();

  return (
    <aside
      aria-label="Erreichbarkeit und Impressum"
      data-testid="top-info-band"
      className="vt-top-band relative z-[51] w-full bg-kobalt-deep text-white dark:bg-[#0b0f14] dark:border-b dark:border-white/10"
    >
      <div className="container-page flex min-h-[40px] items-center justify-between gap-2 sm:gap-3">
        <StatusLine status={status} />
        <NewYearBandGreeting />
        <Link
          href="/impressum"
          onClick={() => triggerHapticFeedback(35)}
          aria-current={isImpressum ? "page" : undefined}
          data-testid="top-impressum-btn"
          className={`-mr-2 inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[6px] px-2 text-[13px] sm:text-[13.5px] font-semibold underline-offset-4 transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold ${
            isImpressum ? "text-gold" : "text-white"
          }`}
        >
          <FileText size={15} className="hidden min-[400px]:block text-gold shrink-0" aria-hidden="true" />
          Impressum
        </Link>
      </div>
    </aside>
  );
}

function StatusLine({ status }: { status: ReturnType<typeof useLiveStatus> }) {
  // Der Status hängt von der Uhrzeit ab und steht erst im Browser fest;
  // die Leiste hat eine feste Höhe, es verrutscht also nichts.
  if (!status) return <span className="min-w-0 flex-1" aria-hidden="true" />;

  const isOpen = status.tone === "open";
  const isAway = status.tone === "away" || status.tone === "vacation";
  const AwayIcon = status.tone === "vacation" ? Plane : Car;

  return (
    <p
      role="status"
      className="status-line flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2 text-[13px] sm:text-[13.5px] font-medium leading-tight text-white/90"
    >
      {isOpen ? (
        <span aria-hidden="true" className="status-dot-live relative inline-flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" />
      ) : isAway ? (
        <AwayIcon size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
      ) : (
        <MessageCircle size={15} className="shrink-0 text-emerald-300" aria-hidden="true" />
      )}
      <span className="truncate">
        {isOpen ? (
          <span className="font-semibold text-emerald-300">{status.short}</span>
        ) : status.whatsAppHint ? (
          <>
            <span className="font-semibold text-white">
              <span translate="no" className="notranslate">WhatsApp</span> jederzeit
            </span>
            <span className="text-white/75">
              {" · "}
              {/* Schmale Handys: nur die Uhrzeit („ab 08:00“), sonst der Tag dazu */}
              {status.short.includes(" ab ") ? (
                <>
                  <span className="hidden min-[420px]:inline">{status.short}</span>
                  <span className="min-[420px]:hidden">ab {status.short.split(" ab ")[1]}</span>
                </>
              ) : (
                status.short
              )}
            </span>
          </>
        ) : (
          <span className={isAway ? "font-semibold text-amber-200" : ""}>{status.short}</span>
        )}
        {/* Auf größeren Bildschirmen die ausführliche Angabe */}
        {isOpen && <span className="hidden sm:inline text-white/75">{status.label.replace(status.short, "")}</span>}
        {status.note && <span className="hidden sm:inline text-white/75"> · {status.note}</span>}
      </span>
    </p>
  );
}
