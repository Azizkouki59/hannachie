import Link from "next/link";
import { ArrowRight, Home, MessageSquareText, SearchX, PackageSearch } from "lucide-react";
import { useQuickRequest } from "@/components/QuickRequestSheet";

export default function NotFound() {
  const { openQuickRequest } = useQuickRequest();

  return (
    <section className="container-page py-20 sm:py-28">
      <div className="mx-auto max-w-2xl text-center">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 dark:bg-accent/20 text-accent dark:text-accent-light">
            <SearchX size={24} aria-hidden />
          </div>
          <span className="text-[16px] font-semibold tracking-wide text-accent dark:text-accent-light">
            Fehler 404
          </span>
        </div>

        <h1 className="mt-4 text-[44px] sm:text-[64px] leading-[1.05] font-semibold tracking-[-0.035em] text-primary dark:text-slate-100">
          Diese Seite gibt es leider nicht
        </h1>
        <p className="mt-4 text-[19px] sm:text-[21px] leading-snug text-ink-muted dark:text-slate-400">
          Vielleicht hat sich der Link geändert oder es hat sich ein kleiner Tippfehler eingeschlichen. Über die Startseite oder unsere Übersicht finden Sie schnell wieder das Richtige.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn-primary w-full sm:w-auto">
            <Home size={16} aria-hidden />
            <span>Zur Startseite</span>
          </Link>
          <Link href="/leistungen" className="btn-ghost w-full sm:w-auto">
            <PackageSearch size={16} aria-hidden />
            <span>Geräte &amp; Ersatzteile</span>
          </Link>
          <button
            type="button"
            onClick={() => openQuickRequest()}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full px-5 py-3 text-[17px] text-accent hover:underline dark:text-accent-light cursor-pointer"
          >
            <MessageSquareText size={16} aria-hidden />
            <span>Schnellanfrage öffnen</span>
            <ArrowRight size={15} aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
