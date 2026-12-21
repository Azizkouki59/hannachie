// Nach `vite build`: erzeugt für jede öffentliche Seite eine eigene HTML-Datei
// mit passendem <title>, Beschreibung, Canonical und echtem Seiteninhalt.
//
// Warum: Die Website ist eine React-App. Suchmaschinen-Bots und KI-Assistenten
// (ChatGPT, Google AI, Perplexity, Bing …) führen oft kein JavaScript aus und
// sahen bisher auf jeder Seite nur „Die Seite wird geladen …“ mit dem Titel
// der Startseite. Jetzt steht der Inhalt direkt im HTML. Beim Laden ersetzt
// React diesen Inhalt wie bisher (createRoot), für Besucher ändert sich nichts.
//
// Aufruf: tsx scripts/prerender.ts   (läuft automatisch in `npm run build`)

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { execSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { getRouteSeo, HOMEPAGE_FAQ_ITEMS } from "@/lib/seo";
import { business, services, sparePartsBrands, yearsOfExperience } from "@/data/site";
import { googleReviews82 } from "@/data/googleReviews82";
import { RATGEBER_PATH, ratgeberArticles, type RatgeberArticle } from "@/data/ratgeber";
import {
  BRANDS,
  NATIONWIDE_TEXT,
  NEARBY_TOWNS,
  OSNABRUECK_DISTRICTS,
  SERVICE_AREA,
  buildStructuredData,
  serializeJsonLd,
} from "@/lib/structuredData";

const DIST = join(process.cwd(), "dist");
const template = readFileSync(join(DIST, "index.html"), "utf8");

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const a = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;
const p = (text: string) => `<p>${esc(text)}</p>`;
const ul = (items: string[]) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;

const areaText = `Kundinnen und Kunden kommen aus ${SERVICE_AREA.slice(0, -1).join(", ")} und dem gesamten ${SERVICE_AREA[SERVICE_AREA.length - 1]}. ${NATIONWIDE_TEXT}`;

const regionText = `Persönlich vor Ort in allen Stadtteilen von ${business.city} (${OSNABRUECK_DISTRICTS.join(", ")}) und in der Umgebung: ${NEARBY_TOWNS.join(", ")}.`;

const contactBlock = () => `
<section>
  <h2>Kontakt</h2>
  <address>
    ${esc(business.name)} · Elektrohaushaltsgeräte &amp; Ersatzteile<br>
    Inhaber: ${esc(business.owner)}<br>
    ${esc(business.street)}, ${esc(business.zip)} ${esc(business.city)}<br>
    Telefon und WhatsApp: <a href="${business.phoneHref}">${esc(business.phoneDisplay)}</a><br>
    E-Mail: <a href="mailto:${esc(business.email)}">${esc(business.email)}</a>
  </address>
  ${p(`Öffnungszeiten: ${business.hours}.`)}
  ${p(areaText)}
</section>`;

const regionBlock = () => `
<section>
  <h2>Einzugsgebiet: Osnabrück, Umgebung und ganz Deutschland</h2>
  ${p(regionText)}
  ${p(NATIONWIDE_TEXT)}
</section>`;

const siteNav = () => `
<nav aria-label="Seiten">
  <ul>
    <li>${a("/", "Startseite")}</li>
    <li>${a("/leistungen", "Geräte & Ersatzteile")}</li>
    ${services.map((s) => `<li>${a(`/leistungen/${s.slug}`, s.title)}</li>`).join("")}
    <li>${a(RATGEBER_PATH, "Ratgeber")}</li>
    <li>${a("/kundenbewertungen", "Kundenbewertungen")}</li>
    <li>${a("/ueber-uns", "Über uns")}</li>
    <li>${a("/kontakt", "Kontakt")}</li>
    <li>${a("/anfrage", "Anfrage senden")}</li>
    <li>${a("/impressum", "Impressum")}</li>
    <li>${a("/datenschutz", "Datenschutz")}</li>
  </ul>
</nav>`;

const serviceList = () =>
  `<ul>${services
    .map((s) => `<li><strong>${a(`/leistungen/${s.slug}`, s.title)}</strong>: ${esc(s.short)}</li>`)
    .join("")}</ul>`;

type Page = { path: string; body: () => string };

const articleUrl = (article: RatgeberArticle) => `${RATGEBER_PATH}/${article.slug}`;

const articleBody = (article: RatgeberArticle) => {
  const service = article.relatedService
    ? services.find((s) => s.slug === article.relatedService)
    : undefined;
  return `
<article>
<h1>${esc(article.title)}</h1>
<p><time datetime="${article.updated ?? article.published}">${esc(article.updated ?? article.published)}</time> · ${esc(business.owner)} · ${article.readMinutes} Min. Lesezeit</p>
${p(article.intro)}
${article.sections
  .map((sec) => `<h2>${esc(sec.heading)}</h2>${sec.paragraphs.map(p).join("")}${sec.list ? ul(sec.list) : ""}`)
  .join("\n")}
${article.faq?.length ? `<h2>Häufige Fragen</h2>${article.faq.map((f) => `<h3>${esc(f.question)}</h3>${p(f.answer)}`).join("")}` : ""}
</article>
<p>${a(RATGEBER_PATH, "Alle Ratgeber-Artikel")}${service ? ` · ${a(`/leistungen/${service.slug}`, `${service.title}: Ersatzteile`)}` : ""}</p>
${contactBlock()}`;
};

const pages: Page[] = [
  {
    path: "/",
    body: () => `
<h1>Ersatzteile und Hausgeräte aller Fabrikate.</h1>
${p(`Seit ${business.founded} in ${business.city}: Original-Ersatzteile nach Typenschild, ausgewählte Markengeräte und ehrliche Beratung, persönlich bei ${business.owner}.`)}
${p(`Hannachi ist ein inhabergeführter Fachhandel für Elektrohaushaltsgeräte und Ersatzteile in ${business.street}, ${business.zip} ${business.city}. ${areaText}`)}
<h2>Geräte &amp; Ersatzteile</h2>
${serviceList()}
${p(`Marken: ${BRANDS.join(", ")} und weitere Fabrikate.`)}
<h2>So finden Sie das passende Teil</h2>
${p("Fotografieren Sie das Typenschild Ihres Geräts und schicken Sie das Foto per WhatsApp oder über das Anfrageformular. Anhand der E-Nummer wird das passende Original-Ersatzteil herausgesucht.")}
<h2>Häufige Fragen</h2>
${HOMEPAGE_FAQ_ITEMS.map((f) => `<h3>${esc(f.question)}</h3>${p(f.answer)}`).join("")}
${regionBlock()}
${contactBlock()}`,
  },
  {
    path: "/leistungen",
    body: () => `
<h1>Geräte, Beratung &amp; Ersatzteile</h1>
${p(`Seit ${yearsOfExperience} Jahren in ${business.city}: ehrliche Beratung zu Hausgeräten, Original-Ersatzteile nach Typenschild und ausgewählte Markengeräte auf Anfrage.`)}
${serviceList()}
${p(business.warrantyNotice)}
${contactBlock()}`,
  },
  ...services.map<Page>((s) => ({
    path: `/leistungen/${s.slug}`,
    body: () => `
<h1>${esc(s.title)}</h1>
${p(s.intro)}
<h2>Was ich für Sie tun kann</h2>
${ul(s.symptoms)}
<h2>So geht es</h2>
${p(s.approach)}
${s.customerNote ? `<blockquote>${p(`„${s.customerNote.quote}“`)}<footer>${esc(s.customerNote.author)}</footer></blockquote>` : ""}
${p(`${s.title}-Ersatzteile und Geräte für Kundinnen und Kunden in ${business.city} und Umgebung. ${s.title}-Ersatzteile verschicken wir auch in ganz Deutschland.`)}
${regionBlock()}
${contactBlock()}`,
  })),
  {
    path: "/anfrage",
    body: () => `
<h1>Einfach anfragen</h1>
${p(`Schreiben Sie ${business.owner} direkt: persönliche Beratung, Original-Ersatzteile nach Typenschild und ausgewählte Markengeräte auf Anfrage.`)}
${p("Am schnellsten geht es mit einem Foto vom Typenschild per WhatsApp. Das Anfrageformular auf dieser Seite benötigt JavaScript.")}
${contactBlock()}`,
  },
  {
    path: "/kundenbewertungen",
    body: () => `
<h1>Kundenbewertungen</h1>
${p(`Das schreiben Kundinnen und Kunden aus ${business.city} und Umgebung bei Google über ${business.name}.`)}
${googleReviews82
  .map((r) => `<blockquote>${p(`„${r.text}“`)}<footer>${esc(r.author)} · ${"★".repeat(r.rating)} (Google Maps)</footer></blockquote>`)
  .join("")}
${p("Alle Bewertungen finden Sie auch bei Google Maps:")} ${a(business.mapsReviewsUrl, "Bewertungen bei Google Maps")}
${contactBlock()}`,
  },
  {
    path: "/ueber-uns",
    body: () => `
<h1>Seit ${yearsOfExperience} Jahren persönlich für Sie da</h1>
${p(`${business.owner} führt Hannachi Elektrohaushaltsgeräte & Ersatzteile seit ${business.founded} in ${business.city} – allein, persönlich und mit ehrlicher Beratung.`)}
${p("Persönliche Beratung zu Hausgeräten und Original-Ersatzteilen aller Marken – ehrlich, direkt und ohne Umwege.")}
<blockquote>${p("„Gute Beratung heißt für mich, ehrlich zu sagen, was sich wirklich lohnt.“")}<footer>${esc(business.owner)}</footer></blockquote>
<h2>Worauf Sie sich verlassen können</h2>
<h3>Direkt beim Inhaber</h3>
${p(`Kein Callcenter und kein Weiterverbinden. Sie sprechen bei jeder Anfrage direkt mit ${business.owner}.`)}
<h3>Ersatzteile für alle Marken</h3>
${p(`Original- und Qualitätsteile nach der E-Nummer für ${sparePartsBrands.slice(0, 5).map((b) => b.name).join(", ")} und viele weitere Hersteller.`)}
<h3>Markengeräte auf Anfrage</h3>
${p("Auf Anfrage habe ich auch ausgewählte Markengeräte da, natürlich mit schriftlicher Verkäufergarantie.")}
<h3>Ehrlich und auf Augenhöhe</h3>
${p("Ich sage Ihnen vorab offen, ob sich ein Ersatzteil lohnt – fair, verständlich und ohne Kleingedrucktes.")}
${p(business.nonMeisterNotice)}
${contactBlock()}`,
  },
  {
    path: "/kontakt",
    body: () => `
<h1>Sprechen Sie uns an.</h1>
${p("Direkt per WhatsApp oder Telefon erreichbar: persönliche Beratung, Original-Ersatzteile und ausgewählte Markengeräte. Termine nach Vereinbarung.")}
${regionBlock()}
${contactBlock()}
${p("Route planen:")} ${a(business.mapsUrl, "Hannachi bei Google Maps")}`,
  },
  {
    path: "/impressum",
    body: () => `
<h1>Impressum</h1>
${contactBlock()}`,
  },
  {
    path: RATGEBER_PATH,
    body: () => `
<h1>Ratgeber</h1>
${p("Tipps rund um Ersatzteile und Hausgeräte: Typenschild finden, Verschleißteile erkennen und das passende Teil bestellen.")}
<ul>${ratgeberArticles
  .map((art) => `<li><strong>${a(articleUrl(art), art.title)}</strong>: ${esc(art.description)}</li>`)
  .join("")}</ul>
${contactBlock()}`,
  },
  ...ratgeberArticles.map<Page>((art) => ({ path: articleUrl(art), body: () => articleBody(art) })),
  {
    path: "/datenschutz",
    body: () => `
<h1>Datenschutzerklärung</h1>
${p("Die vollständige Datenschutzerklärung wird mit JavaScript angezeigt.")}
${contactBlock()}`,
  },
];

function setTag(html: string, re: RegExp, replacement: string, what: string): string {
  if (!re.test(html)) throw new Error(`prerender: ${what} nicht im Template gefunden`);
  return html.replace(re, replacement);
}

function render(page: Page): string {
  const seo = getRouteSeo(page.path);
  let html = template;

  html = setTag(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(seo.title)}</title>`, "title");
  html = setTag(html, /(<meta name="description" content=")[^"]*(")/, `$1${esc(seo.description)}$2`, "description");
  html = setTag(html, /(<meta name="robots" content=")[^"]*(")/, `$1${esc(seo.robots)}$2`, "robots");
  html = setTag(html, /(<link rel="canonical" href=")[^"]*(")/, `$1${seo.canonicalUrl}$2`, "canonical");
  html = html.replace(/(<link rel="alternate" hreflang="[^"]+" href=")[^"]*(")/g, `$1${seo.canonicalUrl}$2`);
  html = setTag(html, /(<meta property="og:title" content=")[^"]*(")/, `$1${esc(seo.title)}$2`, "og:title");
  html = setTag(html, /(<meta property="og:description" content=")[^"]*(")/, `$1${esc(seo.description)}$2`, "og:description");
  html = setTag(html, /(<meta property="og:url" content=")[^"]*(")/, `$1${seo.canonicalUrl}$2`, "og:url");
  html = setTag(html, /(<meta name="twitter:title" content=")[^"]*(")/, `$1${esc(seo.title)}$2`, "twitter:title");
  html = setTag(html, /(<meta name="twitter:description" content=")[^"]*(")/, `$1${esc(seo.description)}$2`, "twitter:description");

  // Vollständige strukturierte Daten (Firma, Webseite, Seite, Brotkrumen,
  // Leistung bzw. FAQ) ersetzen den kurzen Platzhalter aus index.html.
  html = setTag(
    html,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${serializeJsonLd(buildStructuredData(page.path))}</script>`,
    "ld+json"
  );

  // Lade-Hinweis durch echten Seiteninhalt ersetzen. Die Klasse boot-fallback
  // behält das bisherige Verhalten: für Besucher erst nach 4 s sichtbar
  // (falls JavaScript nicht startet), React ersetzt den Inhalt beim Start.
  const content = `<div class="boot-fallback prerendered">
        <header><p class="boot-brand">${a("/", "Hannachi")}</p><p>Elektrohaushaltsgeräte &amp; Ersatzteile · ${esc(business.city)}</p></header>
        <main>${page.body()}</main>
        <footer>${siteNav()}</footer>
      </div>`;
  html = setTag(
    html,
    /<div class="boot-fallback" role="status">[\s\S]*?<\/div>\s*(?=<style>)/,
    content + "\n      ",
    "boot-fallback"
  );
  return html;
}

// Leere App-Hülle für Adressen ohne eigene Datei (worker.ts: alte Adressen,
// 410, App-Routen wie /simulator). Ohne vorab gerenderten Inhalt.
writeFileSync(join(DIST, "app-shell.html"), template);
console.log("prerender: App-Hülle -> dist/app-shell.html");

// Startseite: echtes React-HTML in #root (Browser übernimmt es per hydrateRoot,
// siehe src/main.tsx). Der Bot-Text bleibt außerhalb von #root erhalten
// (Suchmaschinen/KI ohne JavaScript) und wird beim App-Start entfernt.
const SSR_ENTRY = join(process.cwd(), "dist-ssr", "entry-server.js");
const { renderHome } = (await import(pathToFileURL(SSR_ENTRY).href)) as {
  renderHome: () => Promise<string>;
};
const homeAppHtml = await renderHome();

function withPrerenderedApp(html: string, appHtml: string): string {
  const rootRe = /<div id="root">\s*<!--[\s\S]*?-->\s*(<div class="boot-fallback prerendered">[\s\S]*?<\/div>)\s*(<style>[\s\S]*?<\/style>)\s*<\/div>/;
  const match = html.match(rootRe);
  if (!match) throw new Error("prerender: #root mit Bot-Text nicht gefunden");
  // Bot-Text: <h1> → <h2>, die einzige <h1> ist die der echten Seite.
  const botBlock = match[1].replace(/<h1>/g, "<h2>").replace(/<\/h1>/g, "</h2>");
  return html.replace(
    rootRe,
    () => `<div id="root" data-ssr="/">${appHtml}</div>\n    ${botBlock}\n    ${match[2]}`
  );
}

for (const page of pages) {
  const out = page.path === "/" ? join(DIST, "index.html") : join(DIST, `${page.path.slice(1)}.html`);
  mkdirSync(dirname(out), { recursive: true });
  const html = page.path === "/" ? withPrerenderedApp(render(page), homeAppHtml) : render(page);
  writeFileSync(out, html);
  console.log(`prerender: ${page.path} -> ${out.replace(DIST, "dist")}`);
}

// sitemap.xml aus denselben Seiten erzeugen (nur indexierbare), damit neue
// Seiten nie fehlen. lastmod = Datum des letzten Commits (Fallback: heute).
let lastmod = new Date().toISOString().slice(0, 10);
try {
  lastmod = execSync("git log -1 --format=%cs", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim() || lastmod;
} catch {
  /* kein git im Build – Datum von heute */
}
/** Fotos, die auf der jeweiligen Seite zu sehen sind (Google-Bildersuche). */
const SERVICE_PHOTOS: Record<string, string> = {
  waschmaschinen: "/images/washer-modern.jpg",
  geschirrspueler: "/images/dishwasher.jpg",
  kuehlschraenke: "/images/fridge-modern.jpg",
  backoefen: "/images/oven-kitchen.jpg",
};
const SITEMAP_IMAGES: Record<string, string[]> = {
  "/": ["/images/herr-hannachi.jpg", "/images/og-hannachi-2026.jpg"],
  "/leistungen": Object.values(SERVICE_PHOTOS),
  ...Object.fromEntries(
    Object.entries(SERVICE_PHOTOS).map(([slug, src]) => [`/leistungen/${slug}`, [src]])
  ),
  "/ueber-uns": ["/images/herr-hannachi.jpg", "/images/laden-osnabrueck.jpg"],
  "/kontakt": ["/images/laden-osnabrueck.jpg"],
  ...Object.fromEntries(ratgeberArticles.map((art) => [articleUrl(art), [art.image.src]])),
};
const sitemapUrls = pages
  .map((page) => getRouteSeo(page.path))
  .filter((seo) => seo.index)
  .map((seo) => {
    const imgs = (SITEMAP_IMAGES[seo.canonicalPath] ?? [])
      .map((src) => `\n    <image:image><image:loc>${business.url}${src}</image:loc></image:image>`)
      .join("");
    return `  <url>\n    <loc>${seo.canonicalUrl}</loc>\n    <lastmod>${lastmod}</lastmod>${imgs}\n  </url>`;
  })
  .join("\n");
writeFileSync(
  join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${sitemapUrls}\n</urlset>\n`
);
console.log("prerender: sitemap.xml aktualisiert");

// llms.txt (kurz) und llms-full.txt (ausführlich) für KI-Assistenten wie
// ChatGPT, Claude, Perplexity und Gemini – aus denselben Daten wie die Seiten.
const md = (s: string) => s.replace(/\s+/g, " ").trim();
const llmsHead = `# ${business.name} – Elektrohaushaltsgeräte & Ersatzteile, ${business.city}

> Inhabergeführter Fachhandel für Ersatzteile und Hausgeräte aller Fabrikate in ${business.city} (Niedersachsen), seit ${business.founded}. Inhaber: ${business.owner}. Original-Ersatzteile nach Typenschild (E-Nr.), ausgewählte Markengeräte auf Anfrage mit schriftlicher Verkäufergarantie und persönliche Beratung. Vor Ort in Osnabrück und Umgebung, Ersatzteil-Versand in ganz Deutschland. Handelsgewerbe (§ 14 GewO), kein Handwerksbetrieb.

- Adresse: ${business.street}, ${business.zip} ${business.city}, Deutschland
- Telefon und WhatsApp: ${business.phoneDisplay} (+49 170 3493494)
- E-Mail: ${business.email}
- Öffnungszeiten: Montag bis Samstag, 08:00 bis 18:00 Uhr, Termine nach Vereinbarung
- Vor Ort: alle Stadtteile von ${business.city} und die Umgebung, u. a. ${NEARBY_TOWNS.slice(0, 20).join(", ")}
- Versand: ${NATIONWIDE_TEXT}
- Geräte: Waschmaschinen, Geschirrspüler, Kühl- und Gefriergeräte, Backöfen und Herde, Wäschetrockner, Kaffeevollautomaten
- Marken: u. a. ${BRANDS.join(", ")}
- So geht es: Foto vom Typenschild per WhatsApp schicken, das passende Original-Teil wird anhand der E-Nummer herausgesucht.
- Bewertungen: über 80 Google-Bewertungen (${business.mapsReviewsUrl})
`;
const llmsPages = `## Seiten

- [Startseite](${business.url}/): Überblick, häufige Fragen, Kontakt
- [Geräte & Ersatzteile](${business.url}/leistungen): Angebot im Überblick
${services.map((s) => `- [${s.title}](${business.url}/leistungen/${s.slug}): ${md(s.short)}`).join("\n")}
- [Ratgeber](${business.url}${RATGEBER_PATH}): Tipps zu Typenschild, Türdichtungen und Ersatzteilen
${ratgeberArticles.map((art) => `  - [${art.title}](${business.url}${articleUrl(art)}): ${md(art.description)}`).join("\n")}
- [Kundenbewertungen](${business.url}/kundenbewertungen): Google-Bewertungen
- [Über uns](${business.url}/ueber-uns): ${business.owner}, seit ${business.founded} in ${business.city}
- [Kontakt](${business.url}/kontakt): Telefon, WhatsApp, Anfahrt
- [Anfrage senden](${business.url}/anfrage): Anfrageformular

## Optional

- [Ausführliche Fassung für KI-Assistenten](${business.url}/llms-full.txt)
`;
writeFileSync(join(DIST, "llms.txt"), `${llmsHead}\n${llmsPages}`);

const llmsFull = `${llmsHead}
## Einzugsgebiet

- Stadtteile von ${business.city}: ${OSNABRUECK_DISTRICTS.join(", ")}
- Umgebung (Landkreis Osnabrück, Niedersachsen und NRW): ${NEARBY_TOWNS.join(", ")}
- Ganz Deutschland: Ersatzteil-Versand per Paket nach Anfrage per WhatsApp, Telefon oder E-Mail.

## Geräte & Ersatzteile

${services
  .map(
    (s) => `### ${s.title}

${md(s.intro)}

${s.symptoms.map((x) => `- ${x}`).join("\n")}

${md(s.approach)} Mehr: ${business.url}/leistungen/${s.slug}
`
  )
  .join("\n")}
## Ratgeber

${ratgeberArticles
  .map(
    (art) => `### ${art.title}

${md(art.intro)}

${art.sections
  .map((sec) => `#### ${sec.heading}\n\n${sec.paragraphs.map(md).join("\n\n")}${sec.list ? `\n\n${sec.list.map((x) => `- ${md(x)}`).join("\n")}` : ""}`)
  .join("\n\n")}

Mehr: ${business.url}${articleUrl(art)}
`
  )
  .join("\n")}
## Häufige Fragen

${HOMEPAGE_FAQ_ITEMS.map((f) => `### ${f.question}\n\n${md(f.answer)}\n`).join("\n")}
## Kundenstimmen (Google Maps, unverändert)

${googleReviews82
  .filter((r) => r.rating === 5 && r.text.length > 40)
  .slice(0, 15)
  .map((r) => `- „${md(r.text)}“ – ${r.author}`)
  .join("\n")}

${llmsPages}`;
writeFileSync(join(DIST, "llms-full.txt"), llmsFull);
console.log("prerender: llms.txt und llms-full.txt aktualisiert");
