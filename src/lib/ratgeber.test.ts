// Ratgeber-Artikel: rechtlich unbedenkliche Wortwahl (kein Reparatur-/Handwerks-
// Eindruck, keine "geprüft"-Aussagen) und saubere SEO-Grunddaten.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ratgeberArticles, ratgeberArticleText } from "../data/ratgeber.ts";
import { findBlockedWording } from "./siteStatus.ts";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
// site.ts nutzt "@/"-Importe, die der Node-Testrunner nicht auflöst: Slugs aus dem Text lesen.
const serviceSlugs = [...readFileSync(join(ROOT, "src/data/site.ts"), "utf8").matchAll(/^\s*slug:\s*"([^"]+)"/gm)].map((m) => m[1]);

test("Ratgeber-Texte enthalten keine Reparatur-/Handwerks-Wörter und kein 'geprüft'", () => {
  for (const article of ratgeberArticles) {
    for (const line of ratgeberArticleText(article).split("\n")) {
      assert.equal(findBlockedWording(line), null, `${article.slug}: "${line}"`);
    }
  }
});

test("Ratgeber: eindeutige Slugs, passende Längen, vorhandene Bilder und Links", () => {
  const slugs = new Set<string>();
  for (const a of ratgeberArticles) {
    assert.match(a.slug, /^[a-z0-9-]+$/, a.slug);
    assert.ok(!slugs.has(a.slug), `doppelter Slug ${a.slug}`);
    slugs.add(a.slug);
    assert.ok(a.seoTitle.length <= 60, `${a.slug}: seoTitle ${a.seoTitle.length} Zeichen (max. 60)`);
    assert.ok(
      a.description.length >= 110 && a.description.length <= 160,
      `${a.slug}: description ${a.description.length} Zeichen (110–160)`
    );
    assert.match(a.published, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(existsSync(join(ROOT, "public", a.image.src)), `${a.slug}: Bild ${a.image.src} fehlt`);
    if (a.relatedService) {
      assert.ok(serviceSlugs.includes(a.relatedService), `${a.slug}: unbekannte Geräteseite ${a.relatedService}`);
    }
    assert.ok(a.sections.length >= 2, `${a.slug}: zu kurz`);
  }
});
