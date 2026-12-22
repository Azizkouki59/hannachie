// Guards against wording that could cause a legal warning (Abmahnung).
// Runs with `npm test` and in CI on every push.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { findBlockedWording } from "./siteStatus.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

function sourceFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((name) => {
    const rel = join(dir, name);
    if (statSync(join(ROOT, rel)).isDirectory()) return sourceFiles(rel);
    return /\.(tsx?|html)$/.test(name) && !name.endsWith(".test.ts") ? [rel] : [];
  });
}
const files = [...sourceFiles("src"), "index.html"];
const reviewTexts = [...read("src/data/googleReviews82.ts").matchAll(/^\s*text:\s*(["'])(.*)\1,\s*$/gm)].map((m) => m[2]);

test("review quotes on the site are exact Google review texts (§ 5b UWG)", () => {
  assert.ok(reviewTexts.length > 5, "review texts found");
  const quotes = [
    ...[...read("src/data/site.ts").matchAll(/quote:\s*(["'])(.*?)\1,/g)].map((m) => m[2]),
    ...[...read("src/app/ueber-uns/page.tsx").matchAll(/quote:\s*\n?\s*(["'])(.*?)\1,/g)].map((m) => m[2]),
  ];
  assert.ok(quotes.length >= 5, "quotes found");
  for (const q of quotes) assert.ok(reviewTexts.includes(q), `Quote is not an exact review text: "${q}"`);
});

test("stored review texts contain no repair/trade wording", () => {
  for (const t of reviewTexts) assert.equal(findBlockedWording(t), null, t);
});

test('no "geprüft" quality claims for appliances (no certified testing)', () => {
  const allowed = /nicht durch uns geprüft|Wird geprüft|^\s*\/\//;
  for (const f of files) {
    read(f).split("\n").forEach((line, i) => {
      if (allowed.test(line)) return;
      assert.doesNotMatch(line, /\b[Gg]eprüft(e|er|es|en)?\b/, `${f}:${i + 1}`);
    });
  }
});

test('no unverified "echte Bewertungen" claims', () => {
  for (const f of files) {
    assert.doesNotMatch(read(f), /[Ee]chten? (Stimmen|Kundenstimmen|Bewertungen|Google-Bewertungen)/, f);
  }
});

test("browser code never contacts map/geocoding providers directly (IP transfer)", () => {
  // Tiles and geocoding go through our own server (/api/map-tile, /api/geocode).
  for (const f of files.filter((f) => !f.startsWith("src/server/"))) {
    assert.doesNotMatch(read(f), /tile\.openstreetmap\.org|nominatim\.openstreetmap\.org/, f);
  }
});

test('display name does not use "Service" (could suggest repair work)', () => {
  // Exception: the Impressum reproduces the owner's original imprint text word for word (requested by the owner).
  for (const f of files.filter((f) => f !== "src/app/impressum/page.tsx")) {
    assert.doesNotMatch(read(f), /Elektrohaushaltsgeräte Service/, f);
  }
});

test("external partner spare-parts shop links and PAngV/UWG disclosures are consistent", () => {
  const site = read("src/data/site.ts");
  assert.match(site, /partsShopUrl:\s*"https:\/\/shop\.euras\.com\/eshopmvc\/de_de\/gundlach-hausgeraete\/startpage\.html"/);
  assert.match(site, /partsShopPartner:\s*"Elektro Gundlach \/ euras \(Osnabrück\)"/);

  for (const component of [
    "src/components/Navbar.tsx",
    "src/components/HomepageClient.tsx",
    "src/components/TypePlateHelper.tsx",
    "src/components/SparePartsShowcase.tsx",
  ]) {
    const src = read(component);
    assert.match(src, /href=\{(?:business\.partsShopUrl|shopUrl)\}/, component);
    assert.match(src, /rel="noopener noreferrer"/, component);
    assert.match(src, /business\.partsShopPartner/, component);
  }

  for (const disclosed of [
    "src/components/HomepageClient.tsx",
    "src/components/TypePlateHelper.tsx",
    "src/components/SparePartsShowcase.tsx",
  ]) {
    assert.match(read(disclosed), /Preise inkl\. MwSt\., zzgl\./, disclosed);
  }
});
