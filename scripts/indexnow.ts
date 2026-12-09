// Meldet alle Seiten aus der Sitemap per IndexNow (Bing, Yandex, Seznam …;
// Bing-Daten nutzen auch ChatGPT-Suche & Copilot). Danach holen diese Bots
// die neue Version meist innerhalb von Minuten statt Tagen/Wochen.
// Google nutzt IndexNow nicht: dort in der Search Console „Indexierung beantragen“.
//
// Aufruf NACH dem Deploy: npm run indexnow

const HOST = "hannachi.de";
const KEY = "a25fac8ba6f841f19ecef683f5001142"; // Datei public/a25fac8ba6f841f19ecef683f5001142.txt muss online sein

const sitemap = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (urlList.length === 0) throw new Error("indexnow: keine URLs in der Sitemap gefunden");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList }),
});
console.log(`indexnow: ${urlList.length} URLs gemeldet → HTTP ${res.status}`);
if (res.status >= 400) {
  console.error(await res.text());
  process.exit(1);
}
