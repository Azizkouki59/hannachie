import { test } from "node:test";
import assert from "node:assert/strict";
import {
  brandUsesFd,
  buildTypePlateMessage,
  isPlausibleENr,
  normalizeENr,
  normalizeFd,
  typePlateSummary,
} from "./typePlate.ts";
import { partAvailability } from "./spareParts.ts";

test("E-Nr. is normalised like it is printed on the plate", () => {
  assert.equal(normalizeENr("  wan 28160 gb / 01 "), "WAN28160GB/01");
  assert.equal(normalizeENr("SMV46KX01E/12"), "SMV46KX01E/12");
  assert.equal(normalizeENr("w1 <script>"), "W1SCRIPT");
  assert.equal(normalizeENr("A".repeat(50)).length, 32);
});

test("FD keeps digits only and groups 4 + 5", () => {
  assert.equal(normalizeFd("FD: 9910 00142"), "9910 00142");
  assert.equal(normalizeFd("991000142999"), "9910 00142");
  assert.equal(normalizeFd("9910"), "9910");
  assert.equal(normalizeFd("ab"), "");
});

test("plausibility and FD brands", () => {
  assert.equal(isPlausibleENr("WA"), false);
  assert.equal(isPlausibleENr("WAN"), false);
  assert.equal(isPlausibleENr("WAN2"), true);
  assert.equal(brandUsesFd("Siemens"), true);
  assert.equal(brandUsesFd("Miele"), false);
});

test("message and summary only contain filled fields", () => {
  const msg = buildTypePlateMessage({ brand: "Bosch", eNr: "wan28160gb/01", fd: "991000142", part: " Laugenpumpe " });
  assert.match(msg, /^Hallo Herr Hannachi,/);
  assert.match(msg, /Marke: Bosch/);
  assert.match(msg, /E-Nr\. \/ Typ: WAN28160GB\/01/);
  assert.match(msg, /FD: 9910 00142/);
  assert.match(msg, /Gesuchtes Teil: Laugenpumpe/);
  const bare = buildTypePlateMessage({ brand: "", eNr: "W123" });
  assert.doesNotMatch(bare, /Marke|FD|Gesuchtes/);
  assert.equal(typePlateSummary({ brand: "Miele", eNr: "w 1914", fd: "" }), "Miele · E-Nr. W1914");
});

test("stock availability labels", () => {
  assert.deepEqual(partAvailability(1), { state: "last", label: "Letztes Stück" });
  assert.deepEqual(partAvailability(3), { state: "low", label: "Nur noch 3 Stück" });
  assert.equal(partAvailability(12).state, "in_stock");
});
