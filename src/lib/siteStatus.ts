// Live website status controlled from the admin ("Website" tab).
// Shared by the Node server, the Cloudflare edge API and the browser.
// Everything here is pure (no DOM / no Node APIs).

export type LiveMode = "auto" | "available" | "away" | "closed" | "vacation";

export interface SiteStatus {
  mode: LiveMode;
  /** Berlin calendar day (YYYY-MM-DD) the mode was set on. "away"/"closed" only count for that day. */
  setOn: string;
  /** Last day of the vacation (YYYY-MM-DD, inclusive). Only used with mode "vacation". */
  vacationUntil: string;
  /** Optional short note shown next to the status, e.g. "Rückruf ab 15 Uhr". */
  note: string;
  announcement: { enabled: boolean; text: string };
  updatedAt: string;
}

export const DEFAULT_SITE_STATUS: SiteStatus = {
  mode: "auto",
  setOn: "",
  vacationUntil: "",
  note: "",
  announcement: { enabled: false, text: "" },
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

export function findBlockedWording(text: string): string | null {
  for (const re of BLOCKED_WORDING) {
    // Return the whole word ("Reparaturservice"), not just the matched stem.
    const m = text.match(new RegExp(`[\\p{L}-]*${re.source}[\\p{L}-]*`, "iu"));
    if (m) return m[0];
  }
  return null;
}

const OPEN_MIN = 8 * 60;
const CLOSE_MIN = 18 * 60;
const DAY_NAMES = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];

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

/** Normalises untrusted input. Returns an error message for forbidden wording. */
export function sanitizeSiteStatus(
  raw: unknown,
  now: Date = new Date()
): { ok: true; status: SiteStatus } | { ok: false; error: string } {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const modes: LiveMode[] = ["auto", "available", "away", "closed", "vacation"];
  const mode = modes.includes(obj.mode as LiveMode) ? (obj.mode as LiveMode) : "auto";
  const note = cleanLine(obj.note, NOTE_MAX);
  const ann = obj.announcement && typeof obj.announcement === "object"
    ? (obj.announcement as Record<string, unknown>)
    : {};
  const annText = cleanLine(ann.text, ANNOUNCEMENT_MAX);
  const vacationUntil = cleanDate(obj.vacationUntil);
  const today = berlinParts(now).date;

  for (const text of [note, annText]) {
    const hit = findBlockedWording(text);
    if (hit) {
      return {
        ok: false,
        error: `„${hit}“ darf nicht beworben werden. Bitte z. B. „Ersatzteile“, „Beratung“ oder „Markengeräte“ verwenden.`,
      };
    }
  }
  if (mode === "vacation" && (!vacationUntil || vacationUntil < today)) {
    return { ok: false, error: "Bitte ein Datum für das Urlaubsende wählen (heute oder später)." };
  }

  return {
    ok: true,
    status: {
      mode,
      setOn: today,
      vacationUntil: mode === "vacation" ? vacationUntil : "",
      note,
      announcement: { enabled: Boolean(ann.enabled) && annText.length > 0, text: annText },
      updatedAt: now.toISOString(),
    },
  };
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

function formatGermanDate(isoDay: string): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  if (!y || !m || !d) return isoDay;
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.`;
}

/** "Morgen" or the weekday name of the next opening day (Mon–Sat). */
function nextOpenDayLabel(day: number): string {
  let next = (day + 1) % 7;
  if (next === 0) next = 1;
  return next === (day + 1) % 7 ? "Morgen" : DAY_NAMES[next];
}

function scheduleStatus(now: Date): ResolvedLiveStatus {
  const { day, minutes } = berlinParts(now);
  const isWorkday = day >= 1 && day <= 6;
  if (isWorkday && minutes >= OPEN_MIN && minutes < CLOSE_MIN) {
    return { tone: "open", label: "Jetzt erreichbar · bis 18:00 Uhr", short: "Jetzt erreichbar", whatsAppHint: false, note: "", manual: false };
  }
  if (isWorkday && minutes < OPEN_MIN) {
    return { tone: "closed", label: "Heute ab 08:00 Uhr erreichbar", short: "Heute ab 08:00", whatsAppHint: true, note: "", manual: false };
  }
  const when = nextOpenDayLabel(day);
  return { tone: "closed", label: `${when} ab 08:00 Uhr erreichbar`, short: `${when} ab 08:00`, whatsAppHint: true, note: "", manual: false };
}

/** What the website shows right now, combining the admin setting with opening hours. */
export function resolveLiveStatus(status: SiteStatus | null | undefined, now: Date = new Date()): ResolvedLiveStatus {
  const s = status ?? DEFAULT_SITE_STATUS;
  const { date: today, day } = berlinParts(now);
  const note = s.note || "";

  if (s.mode === "vacation" && s.vacationUntil && s.vacationUntil >= today) {
    return {
      tone: "vacation",
      label: `Im Urlaub bis ${formatGermanDate(s.vacationUntil)} · Nachrichten werden danach beantwortet`,
      short: `Urlaub bis ${formatGermanDate(s.vacationUntil)}`,
      whatsAppHint: true,
      note,
      manual: true,
    };
  }
  if (s.setOn === today) {
    if (s.mode === "available") {
      return { tone: "open", label: "Jetzt erreichbar", short: "Jetzt erreichbar", whatsAppHint: false, note, manual: true };
    }
    if (s.mode === "away") {
      return { tone: "away", label: "Gerade unterwegs · Rückmeldung so schnell wie möglich", short: "Gerade unterwegs", whatsAppHint: true, note, manual: true };
    }
    if (s.mode === "closed") {
      return { tone: "closed", label: `Heute nicht erreichbar · ${nextOpenDayLabel(day)} ab 08:00 Uhr wieder da`, short: "Heute geschlossen", whatsAppHint: true, note, manual: true };
    }
  }
  return { ...scheduleStatus(now), note: s.mode === "auto" ? note : "" };
}
