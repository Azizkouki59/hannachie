// Live website status controlled from the admin ("Website" tab).
// Shared by the Node server, the Cloudflare edge API and the browser.
// Everything here is pure (no DOM / no Node APIs).

export type LiveMode = "auto" | "available" | "away" | "closed" | "vacation";

/** Opening time for one weekday ("HH:MM"), or null when closed that day. */
export interface DayHours {
  open: string;
  close: string;
}
/** Index 0 = Sunday … 6 = Saturday (same as Date#getDay). */
export type WeeklyHours = Array<DayHours | null>;

export interface SiteSectionToggles {
  showBrands: boolean;
  showAppliancesShowcase: boolean;
  showPartsShowcase: boolean;
  showPartners: boolean;
  showReviews: boolean;
}

export interface SiteContentConfig {
  heroTitle: string;
  heroSubtitle: string;
  quoteText: string;
  brands: string[];
  contactPhone: string;
  contactEmail: string;
  sections: SiteSectionToggles;
}

export interface SiteStatus {
  mode: LiveMode;
  /** Berlin calendar day (YYYY-MM-DD) the mode was set on. "available"/"away"/"closed" only count for that day. */
  setOn: string;
  /** Optional end time today ("HH:MM") for "available" and "away". Empty = rest of the day. */
  untilTime: string;
  /** First day of a planned vacation (YYYY-MM-DD). Empty = starts now. */
  vacationFrom: string;
  /** Last day of the vacation (YYYY-MM-DD, inclusive). Only used with mode "vacation". */
  vacationUntil: string;
  /** Optional short note shown next to the status, e.g. "Rückruf ab 15 Uhr". */
  note: string;
  /** `until` = last day the bar is shown (YYYY-MM-DD, inclusive). Empty = until switched off. */
  announcement: { enabled: boolean; text: string; until: string };
  /** Regular opening hours, editable in the admin. */
  hours: WeeklyHours;
  /** Direct editable homepage/contact content & section visibility toggles. */
  content: SiteContentConfig;
  updatedAt: string;
}

export const DEFAULT_BRANDS: string[] = [
  "Miele",
  "Bosch",
  "Siemens",
  "AEG",
  "Bauknecht",
  "Liebherr",
  "Neff",
  "Constructa",
  "Gaggenau",
  "Gorenje",
  "Beko",
  "Samsung",
];

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  heroTitle: "",
  heroSubtitle: "",
  quoteText: "",
  brands: [],
  contactPhone: "",
  contactEmail: "",
  sections: {
    showBrands: true,
    showAppliancesShowcase: true,
    showPartsShowcase: true,
    showPartners: true,
    showReviews: true,
  },
};

export const HERO_TITLE_MAX = 90;
export const HERO_SUBTITLE_MAX = 240;
export const QUOTE_TEXT_MAX = 180;
export const MAX_BRANDS = 24;
export const BRAND_MAX = 32;

export const DEFAULT_HOURS: WeeklyHours = [
  null,
  { open: "08:00", close: "18:00" },
  { open: "08:00", close: "18:00" },
  { open: "08:00", close: "18:00" },
  { open: "08:00", close: "18:00" },
  { open: "08:00", close: "18:00" },
  { open: "08:00", close: "18:00" },
];

export const DEFAULT_SITE_STATUS: SiteStatus = {
  mode: "auto",
  setOn: "",
  untilTime: "",
  vacationFrom: "",
  vacationUntil: "",
  note: "",
  announcement: { enabled: false, text: "", until: "" },
  hours: DEFAULT_HOURS,
  content: DEFAULT_SITE_CONTENT,
  updatedAt: "",
};

export const NOTE_MAX = 80;
export const ANNOUNCEMENT_MAX = 120;

// Wording the business may not use (no recognised Meister qualification):
// no advertising of repair work or trade services.
const BLOCKED_WORDING = [
  /reparat/i,
  /reparier/i,
  /instandsetz/i,
  /kundendienst/i,
  /meister/i,
  /handwerk/i,
  /techniker/i,
];

// Also avoid certified-testing wording in free-form admin website texts.
const CERTIFICATION_CLAIM_RE = /\bgepr(?:ü|ue)ft(?:e|er|es|en)?\b/i;

export function findBlockedWording(text: string): string | null {
  for (const re of BLOCKED_WORDING) {
    // Return the whole word ("Reparaturservice"), not just the matched stem.
    const m = text.match(new RegExp(`[\\p{L}-]*${re.source}[\\p{L}-]*`, "iu"));
    if (m) return m[0];
  }
  const cert = text.match(CERTIFICATION_CLAIM_RE);
  if (cert) return cert[0];
  return null;
}

const DAY_NAMES = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
export const DAY_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
/** Display order in the admin and in summaries: Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function berlinParts(now: Date = new Date()): { day: number; minutes: number; date: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const hour = Number(get("hour")) % 24;
  return {
    day,
    minutes: hour * 60 + Number(get("minute")),
    date: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

function cleanLine(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function cleanDate(value: unknown): string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function cleanTime(value: unknown): string {
  if (typeof value !== "string") return "";
  const m = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return "";
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return "";
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** Cleans a week of opening hours. Falls back to the default week if the input is unusable. */
export function sanitizeHours(value: unknown): WeeklyHours {
  if (!Array.isArray(value) || value.length !== 7) return DEFAULT_HOURS.map((d) => (d ? { ...d } : null));
  return value.map((d) => {
    if (!d || typeof d !== "object") return null;
    const open = cleanTime((d as Record<string, unknown>).open);
    const close = cleanTime((d as Record<string, unknown>).close);
    if (!open || !close || timeToMinutes(close) <= timeToMinutes(open)) return null;
    return { open, close };
  });
}

/** "Mo–Sa 08:00–18:00 Uhr", or "Mo–Fr 08:00–18:00 · Sa 09:00–13:00 Uhr". */
export function formatHoursSummary(hours: WeeklyHours | null | undefined): string {
  const h = hours ?? DEFAULT_HOURS;
  const groups: Array<{ from: number; to: number; text: string }> = [];
  for (const day of WEEK_ORDER) {
    const d = h[day];
    if (!d) continue;
    const text = `${d.open}–${d.close}`;
    const last = groups[groups.length - 1];
    const prevDay = last ? WEEK_ORDER[WEEK_ORDER.indexOf(day) - 1] : -1;
    if (last && last.text === text && last.to === prevDay) {
      last.to = day;
    } else {
      groups.push({ from: day, to: day, text });
    }
  }
  if (groups.length === 0) return "Termine nach Vereinbarung";
  const parts = groups.map((g) => {
    const span = WEEK_ORDER.indexOf(g.to) - WEEK_ORDER.indexOf(g.from);
    const days =
      g.from === g.to
        ? DAY_SHORT[g.from]
        : span === 1
          ? `${DAY_SHORT[g.from]}, ${DAY_SHORT[g.to]}`
          : `${DAY_SHORT[g.from]}–${DAY_SHORT[g.to]}`;
    return `${days} ${g.text}`;
  });
  return `${parts.join(" · ")} Uhr`;
}

function sanitizeBrandsList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const clean = cleanLine(item, BRAND_MAX);
    if (!clean || clean.length < 2) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= MAX_BRANDS) break;
  }
  return out;
}

export function normalizeSiteContent(raw: unknown): SiteContentConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const sec = obj.sections && typeof obj.sections === "object" ? (obj.sections as Record<string, unknown>) : {};
  return {
    heroTitle: cleanLine(obj.heroTitle, HERO_TITLE_MAX),
    heroSubtitle: cleanLine(obj.heroSubtitle, HERO_SUBTITLE_MAX),
    quoteText: cleanLine(obj.quoteText, QUOTE_TEXT_MAX),
    brands: sanitizeBrandsList(obj.brands),
    contactPhone: cleanLine(obj.contactPhone, 32),
    contactEmail: cleanLine(obj.contactEmail, 120),
    sections: {
      showBrands: sec.showBrands !== false,
      showAppliancesShowcase: sec.showAppliancesShowcase !== false,
      showPartsShowcase: sec.showPartsShowcase !== false,
      showPartners: sec.showPartners !== false,
      showReviews: sec.showReviews !== false,
    },
  };
}

function addDays(isoDay: string, days: number): string {
  const d = new Date(`${isoDay}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Normalises a stored status (no wording / date validation) and drops what has
 * already expired, so an old "Unterwegs" or a finished vacation can never come back.
 */
export function normalizeSiteStatus(raw: unknown, now: Date = new Date()): SiteStatus {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const modes: LiveMode[] = ["auto", "available", "away", "closed", "vacation"];
  let mode = modes.includes(obj.mode as LiveMode) ? (obj.mode as LiveMode) : "auto";
  const ann = obj.announcement && typeof obj.announcement === "object"
    ? (obj.announcement as Record<string, unknown>)
    : {};
  const annText = cleanLine(ann.text, ANNOUNCEMENT_MAX);
  const annUntil = cleanDate(ann.until);
  const { date: today, minutes } = berlinParts(now);
  const setOn = cleanDate(obj.setOn);
  let untilTime = cleanTime(obj.untilTime);
  let vacationFrom = cleanDate(obj.vacationFrom);
  let vacationUntil = cleanDate(obj.vacationUntil);

  if ((mode === "available" || mode === "away" || mode === "closed") && setOn !== today) mode = "auto";
  if ((mode === "available" || mode === "away") && untilTime && timeToMinutes(untilTime) <= minutes) mode = "auto";
  if (mode === "vacation" && (!vacationUntil || vacationUntil < today)) mode = "auto";
  if (mode !== "available" && mode !== "away") untilTime = "";
  if (mode !== "vacation") {
    vacationFrom = "";
    vacationUntil = "";
  }
  if (vacationFrom && vacationFrom <= today) vacationFrom = "";

  const annExpired = Boolean(annUntil && annUntil < today);
  return {
    mode,
    setOn,
    untilTime,
    vacationFrom,
    vacationUntil,
    note: cleanLine(obj.note, NOTE_MAX),
    announcement: {
      enabled: Boolean(ann.enabled) && annText.length > 0 && !annExpired,
      text: annText,
      until: annExpired ? "" : annUntil,
    },
    hours: sanitizeHours(obj.hours),
    content: normalizeSiteContent(obj.content),
    updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt.slice(0, 40) : "",
  };
}

/** Validates an admin update. Returns an error message for forbidden wording or impossible dates. */
export function sanitizeSiteStatus(
  raw: unknown,
  now: Date = new Date()
): { ok: true; status: SiteStatus } | { ok: false; error: string } {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const { date: today, minutes } = berlinParts(now);
  const s = normalizeSiteStatus({ ...obj, setOn: today }, now);
  const requestedMode = obj.mode;
  const requestedUntilTime = cleanTime(obj.untilTime);
  const requestedVacationUntil = cleanDate(obj.vacationUntil);
  const requestedVacationFrom = cleanDate(obj.vacationFrom);
  const ann = obj.announcement && typeof obj.announcement === "object"
    ? (obj.announcement as Record<string, unknown>)
    : {};

  for (const text of [
    s.note,
    s.announcement.text,
    s.content.heroTitle,
    s.content.heroSubtitle,
    s.content.quoteText,
    s.content.brands.join(" "),
  ]) {
    const hit = findBlockedWording(text);
    if (hit) {
      return {
        ok: false,
        error: `„${hit}“ darf nicht beworben werden. Bitte z. B. „Ersatzteile“, „Beratung“ oder „Markengeräte“ verwenden.`,
      };
    }
  }
  if (
    s.content.contactPhone &&
    (!/^[+\d\s()./-]{6,32}$/.test(s.content.contactPhone) ||
      s.content.contactPhone.replace(/\D/g, "").length < 6)
  ) {
    return { ok: false, error: "Bitte eine gültige Telefonnummer eingeben (mind. 6 Ziffern)." };
  }
  if (
    s.content.contactEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.content.contactEmail)
  ) {
    return { ok: false, error: "Bitte eine gültige E-Mail-Adresse eingeben." };
  }
  if (requestedMode === "vacation") {
    if (!requestedVacationUntil || requestedVacationUntil < today) {
      return { ok: false, error: "Bitte ein Datum für das Urlaubsende wählen (heute oder später)." };
    }
    if (requestedVacationFrom && requestedVacationFrom > requestedVacationUntil) {
      return { ok: false, error: "Der Urlaubsbeginn liegt nach dem Urlaubsende." };
    }
  }
  if ((requestedMode === "away" || requestedMode === "available") && requestedUntilTime && timeToMinutes(requestedUntilTime) <= minutes) {
    return { ok: false, error: "Die gewählte Uhrzeit ist heute schon vorbei." };
  }
  const annUntil = cleanDate(ann.until);
  if (annUntil && annUntil < today) {
    return { ok: false, error: "Das Enddatum für den Hinweis liegt in der Vergangenheit." };
  }
  if (Array.isArray(obj.hours)) {
    for (const d of obj.hours as unknown[]) {
      if (!d || typeof d !== "object") continue;
      const open = cleanTime((d as Record<string, unknown>).open);
      const close = cleanTime((d as Record<string, unknown>).close);
      if (open && close && timeToMinutes(close) <= timeToMinutes(open)) {
        return { ok: false, error: "Bei den Öffnungszeiten muss „bis“ nach „von“ liegen." };
      }
    }
  }

  return { ok: true, status: { ...s, setOn: today, updatedAt: now.toISOString() } };
}

export type LiveTone = "open" | "closed" | "away" | "vacation";

export interface ResolvedLiveStatus {
  tone: LiveTone;
  /** Full sentence, e.g. "Jetzt erreichbar · bis 18:00 Uhr". */
  label: string;
  /** Short form for tight tiles, e.g. "Jetzt erreichbar". */
  short: string;
  whatsAppHint: boolean;
  note: string;
  /** True when the admin set it manually (not the opening-hours schedule). */
  manual: boolean;
}

export function formatGermanDate(isoDay: string): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  if (!y || !m || !d) return isoDay;
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.`;
}

/** Next opening after today: "Morgen ab 08:00" / "Montag ab 09:00", or null if no day is open. */
function nextOpening(hours: WeeklyHours, day: number): { when: string; open: string } | null {
  for (let i = 1; i <= 7; i++) {
    const d = hours[(day + i) % 7];
    if (d) return { when: i === 1 ? "Morgen" : DAY_NAMES[(day + i) % 7], open: d.open };
  }
  return null;
}

function firstOpenDayAfter(isoDay: string, hours: WeeklyHours): string | null {
  for (let i = 1; i <= 7; i++) {
    const next = addDays(isoDay, i);
    if (hours[new Date(`${next}T12:00:00Z`).getUTCDay()]) return next;
  }
  return null;
}

function scheduleStatus(now: Date, hours: WeeklyHours): ResolvedLiveStatus {
  const { day, minutes } = berlinParts(now);
  const today = hours[day];
  const base = { note: "", manual: false };
  if (today && minutes >= timeToMinutes(today.open) && minutes < timeToMinutes(today.close)) {
    return { ...base, tone: "open", label: `Jetzt erreichbar · bis ${today.close} Uhr`, short: "Jetzt erreichbar", whatsAppHint: false };
  }
  if (today && minutes < timeToMinutes(today.open)) {
    return { ...base, tone: "closed", label: `Heute ab ${today.open} Uhr erreichbar`, short: `Heute ab ${today.open}`, whatsAppHint: true };
  }
  const next = nextOpening(hours, day);
  if (!next) {
    return { ...base, tone: "closed", label: "Termine nach Vereinbarung", short: "Nach Vereinbarung", whatsAppHint: true };
  }
  return { ...base, tone: "closed", label: `${next.when} ab ${next.open} Uhr erreichbar`, short: `${next.when} ab ${next.open}`, whatsAppHint: true };
}

/** What the website shows right now, combining the admin setting with opening hours. */
export function resolveLiveStatus(status: SiteStatus | null | undefined, now: Date = new Date()): ResolvedLiveStatus {
  const s = normalizeSiteStatus(status ?? DEFAULT_SITE_STATUS, now);
  const { date: today, day } = berlinParts(now);
  const note = s.note || "";

  if (s.mode === "vacation" && s.vacationUntil >= today && (!s.vacationFrom || s.vacationFrom <= today)) {
    const backOn = firstOpenDayAfter(s.vacationUntil, s.hours);
    const back = backOn ? ` · ab ${DAY_NAMES[new Date(`${backOn}T12:00:00Z`).getUTCDay()]}, ${formatGermanDate(backOn)} wieder erreichbar` : "";
    return {
      tone: "vacation",
      label: `Im Urlaub bis ${formatGermanDate(s.vacationUntil)}${back}`,
      short: `Urlaub bis ${formatGermanDate(s.vacationUntil)}`,
      whatsAppHint: true,
      note,
      manual: true,
    };
  }
  if (s.mode === "available") {
    const until = s.untilTime ? ` · bis ${s.untilTime} Uhr` : "";
    return { tone: "open", label: `Jetzt erreichbar${until}`, short: "Jetzt erreichbar", whatsAppHint: false, note, manual: true };
  }
  if (s.mode === "away") {
    const back = s.untilTime ? `zurück gegen ${s.untilTime} Uhr` : "Rückmeldung so schnell wie möglich";
    return { tone: "away", label: `Gerade unterwegs · ${back}`, short: "Gerade unterwegs", whatsAppHint: true, note, manual: true };
  }
  if (s.mode === "closed") {
    const next = nextOpening(s.hours, day);
    const again = next ? ` · ${next.when} ab ${next.open} Uhr wieder da` : "";
    return { tone: "closed", label: `Heute nicht erreichbar${again}`, short: "Heute geschlossen", whatsAppHint: true, note, manual: true };
  }
  return { ...scheduleStatus(now, s.hours), note: s.mode === "auto" ? note : "" };
}

/** A planned vacation that has not started yet (to pre-announce it on the site). */
export function upcomingVacation(
  status: SiteStatus | null | undefined,
  now: Date = new Date()
): { from: string; until: string; label: string } | null {
  const s = normalizeSiteStatus(status ?? DEFAULT_SITE_STATUS, now);
  if (s.mode !== "vacation" || !s.vacationFrom) return null;
  return {
    from: s.vacationFrom,
    until: s.vacationUntil,
    label: `Vom ${formatGermanDate(s.vacationFrom)} bis ${formatGermanDate(s.vacationUntil)} im Urlaub`,
  };
}

/** Announcement text that should be visible right now, or null. */
export function activeAnnouncement(status: SiteStatus | null | undefined, now: Date = new Date()): string | null {
  const s = normalizeSiteStatus(status ?? DEFAULT_SITE_STATUS, now);
  return s.announcement.enabled ? s.announcement.text : null;
}
