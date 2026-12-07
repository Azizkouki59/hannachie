"use client";
import Link from "next/link";
import { ChevronRight, MessageCircle } from "lucide-react";
import { business } from "@/data/site";
import { useQuickRequest } from "@/components/QuickRequestSheet";
import { useHoursSummary } from "@/lib/useSiteStatus";

/**
 * Closing call-to-action shared by every subpage.
 * One dark band, one sentence, one primary action — the rest are quiet links.
 */
export default function ContactCta() {
  const hoursSummary = useHoursSummary();
  const { openQuickRequest } = useQuickRequest();

  return (
    <section className="relative bg-hero-gradient text-white">
      <div className="container-page py-20 sm:py-28 text-center">
        <h2 className="mx-auto max-w-[16ch] text-[36px] sm:text-[48px] lg:text-[56px] font-semibold leading-[1.07] tracking-[-0.03em]">
          Haben Sie eine Frage?
        </h2>
        <p className="mx-auto mt-4 max-w-[42ch] text-[19px] sm:text-[21px] leading-snug text-slate-300">
          Bei mir sprechen Sie direkt mit{" "}
          <span translate="no" className="notranslate text-white font-medium">
            {business.owner}
          </span>
          , ganz ohne Warteschleife. Erreichbar {hoursSummary}.
        </p>

        <div className="mt-9 flex flex-col min-[480px]:flex-row items-center justify-center gap-3 sm:gap-4">
          <a
            href={business.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] w-full min-[480px]:w-auto items-center justify-center gap-2 rounded-[8px] bg-accent hover:bg-accent-hover px-7 text-[17px] font-medium text-white transition-colors"
          >
            <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>
              Per <span translate="no" className="notranslate">WhatsApp</span> schreiben
            </span>
          </a>
          <a
            href={business.phoneHref}
            className="inline-flex min-h-[48px] w-full min-[480px]:w-auto items-center justify-center rounded-[8px] border border-white/35 px-7 text-[17px] text-white hover:bg-white hover:text-navy transition-colors"
          >
            <span dir="ltr" translate="no" className="notranslate tabular-nums">
              {business.phoneDisplay}
            </span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => openQuickRequest("", "", "", "repair")}
          className="mt-5 inline-flex min-h-[44px] items-center gap-0.5 text-[17px] text-accent-light hover:underline cursor-pointer"
        >
          Oder das kurze Anfrageformular nutzen
          <ChevronRight size={17} aria-hidden="true" />
        </button>

        <p className="mt-6 text-[12px] text-slate-400">
          Freiwillige Weiterleitung zu <span translate="no" className="notranslate">WhatsApp</span>{" "}
          (Meta).{" "}
          <Link href="/datenschutz#whatsapp" className="underline underline-offset-2 hover:text-white">
            Datenschutz
          </Link>
        </p>
      </div>
    </section>
  );
}
