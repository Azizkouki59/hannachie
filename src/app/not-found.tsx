import Link from "next/link";
import { ArrowRight, Home, MessageSquareText, SearchX, PackageSearch } from "lucide-react";
import { useQuickRequest } from "@/components/QuickRequestSheet";

export default function NotFound() {
  const { openQuickRequest } = useQuickRequest();

  return (
    <section className="bg-white dark:bg-slate-950">
      <div className="container-page py-16 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 dark:bg-accent/20 text-accent dark:text-accent-light">
              <SearchX size={24} aria-hidden />
            </div>
            <span className="text-[14px] font-semibold tracking-wide text-accent dark:text-accent-light">
              Fehler 404
            </span>
          </div>

          <h1 className="type-display type-h1 mt-4 text-primary dark:text-slate-100">
            Diese Seite gibt es leider nicht
          </h1>
          <p className="type-lead mt-4 mx-auto max-w-[44ch] text-ink-muted dark:text-slate-400">
            Vielleicht hat sich der Link geändert oder es hat sich ein kleiner Tippfehler eingeschlichen. Über die Startseite oder unsere Übersicht finden Sie schnell wieder das Richtige.
          </p>

          <div className="mt-8 grid grid-cols-1 min-[480px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center gap-3 max-w-md sm:max-w-none mx-auto">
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
              className="btn-ghost min-[480px]:col-span-2 sm:col-span-1 w-full sm:w-auto cursor-pointer"
            >
              <MessageSquareText size={16} className="text-accent" aria-hidden />
              <span>Schnellanfrage öffnen</span>
              <ArrowRight size={15} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
