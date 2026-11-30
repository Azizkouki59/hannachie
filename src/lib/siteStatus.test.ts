import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveLiveStatus, sanitizeSiteStatus, findBlockedWording, DEFAULT_SITE_STATUS } from "./siteStatus.ts";

// Berlin is UTC+1 in winter: 09:00 UTC = 10:00 Berlin.
const wed10 = new Date("2026-12-02T09:00:00Z"); // Wednesday
const wed20 = new Date("2026-12-02T19:00:00Z"); // Wednesday evening
const sat10 = new Date("2026-12-05T09:00:00Z"); // Saturday
const sun10 = new Date("2026-12-06T09:00:00Z"); // Sunday

test("opening hours: open on a weekday morning", () => {
  assert.equal(resolveLiveStatus(DEFAULT_SITE_STATUS, wed10).tone, "open");
});

test("opening hours: evening says Morgen, Saturday evening skips Sunday", () => {
  assert.match(resolveLiveStatus(DEFAULT_SITE_STATUS, wed20).label, /^Morgen ab 08:00/);
  assert.match(resolveLiveStatus(DEFAULT_SITE_STATUS, sun10).label, /^Morgen ab 08:00/);
  const satEvening = new Date("2026-12-05T19:00:00Z");
  assert.match(resolveLiveStatus(DEFAULT_SITE_STATUS, satEvening).label, /^Montag ab 08:00/);
});

test("manual 'closed' on Saturday points to Monday, not Sunday", () => {
  const r = sanitizeSiteStatus({ mode: "closed" }, sat10);
  assert.ok(r.ok);
  const live = resolveLiveStatus(r.status, sat10);
  assert.equal(live.tone, "closed");
  assert.match(live.label, /Montag ab 08:00/);
});

test("manual 'away' expires the next day", () => {
  const r = sanitizeSiteStatus({ mode: "away" }, wed10);
  assert.ok(r.ok);
  assert.equal(resolveLiveStatus(r.status, wed10).tone, "away");
  const thu10 = new Date("2026-12-03T09:00:00Z");
  assert.equal(resolveLiveStatus(r.status, thu10).tone, "open");
});

test("vacation needs a future end date and lasts through that day", () => {
  assert.equal(sanitizeSiteStatus({ mode: "vacation" }, wed10).ok, false);
  assert.equal(sanitizeSiteStatus({ mode: "vacation", vacationUntil: "2026-12-01" }, wed10).ok, false);
  const r = sanitizeSiteStatus({ mode: "vacation", vacationUntil: "2026-12-05" }, wed10);
  assert.ok(r.ok);
  assert.equal(resolveLiveStatus(r.status, sat10).tone, "vacation");
  assert.equal(resolveLiveStatus(r.status, new Date("2026-12-07T09:00:00Z")).tone, "open");
});

test("blocked advertising wording is rejected", () => {
  assert.equal(findBlockedWording("Reparatur aller Marken"), "Reparatur");
  assert.equal(findBlockedWording("Original-Ersatzteile nach E-Nr."), null);
  assert.equal(sanitizeSiteStatus({ announcement: { enabled: true, text: "Kundendienst heute" } }).ok, false);
});

test("input is cleaned: HTML stripped, length capped", () => {
  const r = sanitizeSiteStatus({ note: "<b>Hallo</b>" + "x".repeat(200), announcement: { enabled: true, text: "" } });
  assert.ok(r.ok);
  assert.ok(!r.status.note.includes("<"));
  assert.ok(r.status.note.length <= 80);
  assert.equal(r.status.announcement.enabled, false);
});
