"use client";

import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { triggerHapticFeedback } from "@/lib/haptics";

/**
 * Full-width Impressum ribbon directly below the top navigation bar.
 */
export default function TopInfoBand({ cleanPath }: { cleanPath: string }) {
  const isImpressum = cleanPath === "/impressum";

  return (
    <div
      data-testid="top-info-band"
      className="w-full border-b border-rule dark:border-white/10 bg-surface dark:bg-slate-900"
    >
      <div className="container-page">
        <Link
          href="/impressum"
          onClick={() => triggerHapticFeedback(35)}
          aria-current={isImpressum ? "page" : undefined}
          data-testid="top-impressum-btn"
          className={`group flex min-h-[36px] w-full items-center justify-center gap-2 py-1 text-[13px] font-medium tracking-[0.01em] transition-colors ${
            isImpressum
              ? "text-accent dark:text-accent-light font-semibold"
              : "text-ink-muted dark:text-slate-300 hover:text-ink dark:hover:text-white"
          }`}
        >
          <FileText size={13.5} className="text-accent dark:text-accent-light shrink-0" aria-hidden="true" />
          <span>Impressum</span>
          <ArrowRight
            size={13.5}
            className="opacity-65 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  );
}
