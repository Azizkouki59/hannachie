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
      className="w-full border-b border-white/10 bg-primary text-white dark:bg-[#0b0f14]"
    >
      <div className="container-page">
        <Link
          href="/impressum"
          onClick={() => triggerHapticFeedback(35)}
          aria-current={isImpressum ? "page" : undefined}
          data-testid="top-impressum-btn"
          className={`group flex min-h-[38px] w-full items-center justify-center gap-2 py-1.5 text-[13.5px] font-semibold tracking-[0.01em] transition-colors ${
            isImpressum
              ? "text-accent-light"
              : "text-white/90 hover:text-white"
          }`}
        >
          <FileText size={14} className="text-accent-light shrink-0" aria-hidden="true" />
          <span>Impressum</span>
          <ArrowRight
            size={14}
            className="opacity-70 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  );
}
