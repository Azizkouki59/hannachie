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

// ── Admin-controlled hours, timed "Unterwegs", planned vacation, announcement expiry ──
import { formatHoursSummary, normalizeSiteStatus, upcomingVacation, activeAnnouncement, DEFAULT_HOURS } from "./siteStatus.ts";

test("hours summary groups equal days", () => {
  assert.equal(formatHoursSummary(DEFAULT_HOURS), "Mo–Sa 08:00–18:00 Uhr");
  const h = [...DEFAULT_HOURS];
  h[6] = { open: "09:00", close: "13:00" };
  assert.equal(formatHoursSummary(h), "Mo–Fr 08:00–18:00 · Sa 09:00–13:00 Uhr");
  assert.equal(formatHoursSummary([null, null, null, null, null, null, null]), "Termine nach Vereinbarung");
});

test("custom opening hours drive the live status", () => {
  const hours = [...DEFAULT_HOURS];
  hours[3] = { open: "11:00", close: "18:00" }; // Wednesday opens late
  const r = sanitizeSiteStatus({ hours }, wed10);
  assert.ok(r.ok);
  const live = resolveLiveStatus(r.status, wed10);
  assert.equal(live.tone, "closed");
  assert.match(live.label, /Heute ab 11:00/);
});

test("invalid hours are rejected", () => {
  const hours = [...DEFAULT_HOURS];
  hours[1] = { open: "18:00", close: "08:00" };
  assert.equal(sanitizeSiteStatus({ hours }, wed10).ok, false);
});

test("'away' with an end time switches back automatically", () => {
  const r = sanitizeSiteStatus({ mode: "away", untilTime: "12:00" }, wed10); // 10:00 Berlin
  assert.ok(r.ok);
  const live = resolveLiveStatus(r.status, wed10);
  assert.equal(live.tone, "away");
  assert.match(live.label, /zurück gegen 12:00/);
  const wed1230 = new Date("2026-12-02T11:30:00Z");
  assert.equal(resolveLiveStatus(r.status, wed1230).tone, "open");
  assert.equal(normalizeSiteStatus(r.status, wed1230).mode, "auto");
});

test("an end time in the past is rejected", () => {
  assert.equal(sanitizeSiteStatus({ mode: "away", untilTime: "09:00" }, wed10).ok, false);
});

test("planned vacation is announced first and starts by itself", () => {
  const r = sanitizeSiteStatus({ mode: "vacation", vacationFrom: "2026-12-05", vacationUntil: "2026-12-08" }, wed10);
  assert.ok(r.ok);
  assert.equal(resolveLiveStatus(r.status, wed10).tone, "open");
  assert.match(upcomingVacation(r.status, wed10)?.label ?? "", /05\.12\. bis 08\.12\./);
  assert.equal(resolveLiveStatus(r.status, sat10).tone, "vacation");
  assert.equal(upcomingVacation(r.status, sat10), null);
  assert.match(resolveLiveStatus(r.status, sat10).label, /ab Mittwoch, 09\.12\. wieder erreichbar/);
});

test("vacation start after its end is rejected", () => {
  assert.equal(sanitizeSiteStatus({ mode: "vacation", vacationFrom: "2026-12-10", vacationUntil: "2026-12-08" }, wed10).ok, false);
});

test("announcement hides itself after its end date", () => {
  const r = sanitizeSiteStatus({ announcement: { enabled: true, text: "Neue Ware", until: "2026-12-04" } }, wed10);
  assert.ok(r.ok);
  assert.equal(activeAnnouncement(r.status, wed10), "Neue Ware");
  assert.equal(activeAnnouncement(r.status, sat10), null);
});

test("a stored, finished vacation does not wipe the opening hours", () => {
  const hours = [...DEFAULT_HOURS];
  hours[6] = { open: "09:00", close: "13:00" };
  const stored = { mode: "vacation", vacationUntil: "2026-11-01", hours, note: "x" };
  const s = normalizeSiteStatus(stored, wed10);
  assert.equal(s.mode, "auto");
  assert.deepEqual(s.hours[6], { open: "09:00", close: "13:00" });
});

test("old stored data without the new fields still works", () => {
  const s = normalizeSiteStatus({ mode: "auto", setOn: "", vacationUntil: "", note: "", announcement: { enabled: true, text: "Hallo" }, updatedAt: "" }, wed10);
  assert.deepEqual(s.hours, DEFAULT_HOURS);
  assert.equal(s.announcement.enabled, true);
  assert.equal(s.untilTime, "");
});

test("site content overrides validate wording, phone, email, and section toggles", () => {
  assert.equal(
    sanitizeSiteStatus({ content: { heroTitle: "Schnelle Reparatur vor Ort" } }, wed10).ok,
    false
  );
  assert.equal(
    sanitizeSiteStatus({ content: { contactPhone: "123" } }, wed10).ok,
    false
  );
  assert.equal(
    sanitizeSiteStatus({ content: { contactEmail: "ungueltig" } }, wed10).ok,
    false
  );

  const ok = sanitizeSiteStatus(
    {
      content: {
        heroTitle: "Ersatzteile & Markengeräte in Osnabrück",
        brands: ["Miele", "Bosch", "miele"],
        contactPhone: "0170 3493494",
        contactEmail: "contact@hannachi.de",
        sections: { showBrands: true, showPartsShowcase: true, showPartners: false, showReviews: true },
      },
    },
    wed10
  );
  assert.ok(ok.ok);
  assert.deepEqual(ok.status.content.brands, ["Miele", "Bosch"]);
  assert.equal(ok.status.content.sections.showPartners, false);
});
