"use client";

import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import ContactCta from "@/components/ContactCta";
import { PageHeader } from "@/components/ui";
import { RATGEBER_PATH, ratgeberIndex } from "@/data/ratgeberIndex";

export default function RatgeberPage() {
  return (
    <>
      <PageHeader
        title="Ratgeber"
        intro="Tipps rund um Ersatzteile und Hausgeräte: Typenschild finden, Verschleißteile erkennen und das passende Teil bestellen."
      />

      <section className="pb-16 sm:pb-24 bg-white dark:bg-slate-950">
        <div className="container-page">
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {ratgeberIndex.map((article) => (
              <li key={article.slug}>
                <Link
                  href={`${RATGEBER_PATH}/${article.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-white dark:bg-slate-900 transition-all duration-300 hover:border-accent/35 hover:shadow-card-hover"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-surface dark:bg-slate-800">
                    <img
                      src={article.image.src}
                      alt={article.image.alt}
                      width={800}
                      height={500}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <h2 className="text-[19px] sm:text-[20px] font-semibold leading-snug tracking-[-0.01em] text-primary dark:text-slate-100 group-hover:text-accent dark:group-hover:text-accent-light">
                      {article.title}
                    </h2>
                    <p className="mt-2 text-[15.5px] leading-relaxed text-ink-muted dark:text-slate-400">
                      {article.description}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-5 text-[14px]">
                      <span className="inline-flex items-center gap-1.5 text-ink-faint">
                        <Clock3 size={13} aria-hidden="true" />
                        {article.readMinutes} Min. Lesezeit
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-accent dark:text-accent-light">
                        Lesen
                        <ArrowRight size={15} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ContactCta />
    </>
  );
}
