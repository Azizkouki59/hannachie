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
      <div className="container-page py-14 sm:py-20 text-center">
        <h2 className="type-heading type-h2 mx-auto max-w-[18ch] text-white">
          Haben Sie eine Frage?
        </h2>
        <p className="type-lead mx-auto mt-4 max-w-[42ch] text-white/80">
          Bei mir sprechen Sie direkt mit{" "}
          <span translate="no" className="notranslate text-white font-medium">
            {business.owner}
          </span>
          , ganz ohne Warteschleife. Erreichbar {hoursSummary}.
        </p>

        <div className="mt-8 grid grid-cols-1 min-[480px]:grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto">
          <a
            href={business.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary min-h-[48px] w-full sm:w-auto px-7 text-[16.5px]"
          >
            <MessageCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>
              Per <span translate="no" className="notranslate">WhatsApp</span> schreiben
            </span>
          </a>
          <a
            href={business.phoneHref}
            className="btn-ghost-light min-h-[48px] w-full sm:w-auto px-7 text-[16.5px]"
          >
            <span dir="ltr" translate="no" className="notranslate tabular-nums">
              {business.phoneDisplay}
            </span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => openQuickRequest("", "", "", "repair")}
          className="mt-5 inline-flex min-h-[44px] items-center gap-0.5 text-[16px] text-accent-light hover:underline cursor-pointer"
        >
          Oder das kurze Anfrageformular nutzen
          <ChevronRight size={17} aria-hidden="true" />
        </button>

        <p className="mt-5 text-[12px] text-white/70">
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
