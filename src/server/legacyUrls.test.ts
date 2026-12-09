import test from "node:test";
import assert from "node:assert/strict";
import { resolveLegacyPath } from "./legacyUrls.ts";

test("App-Routen ohne Datei bleiben bei der App", () => {
  assert.deepEqual(resolveLegacyPath("/admin"), { type: "spa" });
  assert.deepEqual(resolveLegacyPath("/simulator/"), { type: "spa" });
});

test("alte Adressen mit Thema werden umgeleitet", () => {
  assert.deepEqual(resolveLegacyPath("/impressum.html"), { type: "redirect", to: "/impressum" });
  assert.deepEqual(resolveLegacyPath("/index.php"), { type: "redirect", to: "/" });
  assert.deepEqual(resolveLegacyPath("/Waschmaschinen-Reparatur/"), { type: "redirect", to: "/leistungen/waschmaschinen" });
  assert.deepEqual(resolveLegacyPath("/k%C3%BChlschrank"), { type: "redirect", to: "/leistungen/kuehlschraenke" });
  assert.deepEqual(resolveLegacyPath("/kontakt.php"), { type: "redirect", to: "/kontakt" });
  assert.deepEqual(resolveLegacyPath("/ersatzteile"), { type: "redirect", to: "/leistungen" });
  assert.deepEqual(resolveLegacyPath("/leistungen/trockner"), { type: "redirect", to: "/leistungen/waschmaschinen" });
});

test("alles Unbekannte ist 410 Gone", () => {
  assert.deepEqual(resolveLegacyPath("/wp-login.php"), { type: "gone" });
  assert.deepEqual(resolveLegacyPath("/seite-123"), { type: "gone" });
  assert.deepEqual(resolveLegacyPath("/leistungen/unbekannt"), { type: "redirect", to: "/leistungen" });
});
