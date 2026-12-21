"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight, MessageCircle } from "lucide-react";
import ContactCta from "@/components/ContactCta";
import NotFound from "@/app/not-found";
import { PageHeader } from "@/components/ui";
import { RATGEBER_PATH, findRatgeberArticle, ratgeberArticles } from "@/data/ratgeber";
import { business, services } from "@/data/site";

type Props = { params: { slug: string } };

const dateFormat = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function RatgeberArticlePage({ params }: Props) {
  const article = findRatgeberArticle(params.slug);
  if (!article) return <NotFound />;

  const service = article.relatedService
    ? services.find((s) => s.slug === article.relatedService)
    : undefined;
  const others = ratgeberArticles.filter((a) => a.slug !== article.slug).slice(0, 3);
  const date = article.updated ?? article.published;

  return (
    <>
      <PageHeader title={article.title} intro={article.intro} readTime={`${article.readMinutes} Min. Lesezeit`} />

      <article className="pb-16 sm:pb-24 bg-white dark:bg-slate-950">
        <div className="container-page">
          <div className="mx-auto max-w-[720px]">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[14px]">
              <Link
                href={RATGEBER_PATH}
                className="inline-flex min-h-[44px] items-center gap-1 text-accent dark:text-accent-light hover:underline"
              >
                <ChevronRight size={15} aria-hidden="true" className="rotate-180" />
                Alle Ratgeber-Artikel
              </Link>
              <span className="text-ink-faint">
                {article.updated ? "Aktualisiert am " : "Veröffentlicht am "}
                <time dateTime={date}>{dateFormat.format(new Date(`${date}T00:00:00Z`))}</time>
              </span>
            </div>

            <figure className="overflow-hidden rounded-[14px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-800">
              <img
                src={article.image.src}
                alt={article.image.alt}
                width={800}
                height={500}
                decoding="async"
                className="aspect-[16/10] h-full w-full object-cover"
              />
            </figure>

            <div className="mt-10 space-y-10">
              {article.sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="text-[24px] sm:text-[28px] font-semibold leading-tight tracking-[-0.02em] text-primary dark:text-slate-100">
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((text) => (
                    <p key={text} className="mt-4 text-[17px] leading-[1.7] text-ink dark:text-slate-300">
                      {text}
                    </p>
                  ))}
                  {section.list && (
                    <ul className="mt-4 space-y-2.5 pl-5 list-disc marker:text-accent text-[17px] leading-[1.6] text-ink dark:text-slate-300">
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              {article.faq && article.faq.length > 0 && (
                <section>
                  <h2 className="text-[24px] sm:text-[28px] font-semibold leading-tight tracking-[-0.02em] text-primary dark:text-slate-100">
                    Häufige Fragen
                  </h2>
                  <dl className="mt-4 divide-y divide-rule dark:divide-white/10 border-y border-rule dark:border-white/10">
                    {article.faq.map((item) => (
                      <div key={item.question} className="py-5">
                        <dt className="text-[17px] font-semibold text-primary dark:text-slate-100">{item.question}</dt>
                        <dd className="mt-2 text-[16.5px] leading-[1.65] text-ink-muted dark:text-slate-300">{item.answer}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

              <aside className="rounded-[14px] border border-accent/25 bg-accent/[0.04] dark:bg-accent/10 p-6 sm:p-7">
                <p className="text-[18px] font-semibold text-primary dark:text-slate-100">Passendes Teil gesucht?</p>
                <p className="mt-2 text-[16.5px] leading-relaxed text-ink-muted dark:text-slate-300">
                  Schicken Sie ein Foto vom Typenschild per{" "}
                  <span translate="no" className="notranslate">WhatsApp</span>. Sie bekommen Rückmeldung, welches Teil passt.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={business.whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp min-h-[48px] px-6 text-[16px]"
                  >
                    <MessageCircle size={18} aria-hidden="true" />
                    Foto per <span translate="no" className="notranslate">WhatsApp</span> senden
                  </a>
                  {service && (
                    <Link
                      href={`/leistungen/${service.slug}`}
                      className="inline-flex min-h-[48px] items-center gap-1.5 px-2 text-[16px] font-semibold text-accent dark:text-accent-light hover:underline"
                    >
                      {service.title}: Ersatzteile
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </aside>
            </div>

            {others.length > 0 && (
              <nav aria-label="Weitere Artikel" className="mt-14 border-t border-rule dark:border-white/10 pt-8">
                <p className="text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-faint">Weitere Artikel</p>
                <ul className="mt-3 divide-y divide-rule dark:divide-white/10">
                  {others.map((other) => (
                    <li key={other.slug}>
                      <Link
                        href={`${RATGEBER_PATH}/${other.slug}`}
                        className="group flex min-h-[52px] items-center justify-between gap-3 py-3 text-[17px] text-primary dark:text-slate-200 hover:text-accent dark:hover:text-accent-light"
                      >
                        <span>{other.title}</span>
                        <ChevronRight size={16} aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        </div>
      </article>

      <ContactCta />
    </>
  );
}
