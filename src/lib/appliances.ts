// Markengeräte für die öffentliche Website (Admin "Geräte & Teile" -> Website).
// Pure module shared by Node server, Cloudflare Worker edge API, and browser.

import { findUnsafePartnerWording } from "./partners.ts";
import {
  formatPriceCents,
  parsePriceToCents,
} from "./spareParts.ts";

export type ApplianceCondition = "neugeraet" | "ausstellung" | "gebraucht";
export type ApplianceStatus = "verfuegbar" | "reserviert" | "verkauft";

export const APPLIANCE_CONDITIONS: Array<{ id: ApplianceCondition; label: string }> = [
  { id: "gebraucht", label: "Gebrauchtgerät" },
  { id: "ausstellung", label: "Ausstellungsgerät / B-Ware" },
  { id: "neugeraet", label: "Neugerät" },
];

export const APPLIANCE_STATUS_META: Record<
  ApplianceStatus,
  { label: string; publicLabel: string }
> = {
  verfuegbar: { label: "Verfügbar", publicLabel: "Sofort verfügbar" },
  reserviert: { label: "Reserviert", publicLabel: "Reserviert" },
  verkauft: { label: "Verkauft (ausgeblendet)", publicLabel: "Verkauft" },
};

export const APPLIANCE_CATEGORIES = [
  "Waschmaschine",
  "Wäschetrockner",
  "Geschirrspüler",
  "Kühl- & Gefriergerät",
  "Backofen / Herd",
  "Kaffeevollautomat",
  "Sonstiges",
] as const;

export const MAX_APPLIANCES = 60;
export const APPLIANCE_TITLE_MAX = 80;
export const APPLIANCE_DESC_MAX = 300;

export interface ApplianceItem {
  id: string;
  title: string;
  brand: string;
  category: string;
  modelNumber: string;
  condition: ApplianceCondition;
  warrantyMonths: number;
  energyClass: string;
  /** Endpreis in Cent inkl. MwSt. – null = "Preis auf Anfrage". */
  priceCents: number | null;
  status: ApplianceStatus;
  description: string;
  imageVersion: string;
  createdAt: string;
  updatedAt: string;
}

const CONDITIONS = new Set<ApplianceCondition>(["neugeraet", "ausstellung", "gebraucht"]);
const STATUSES = new Set<ApplianceStatus>(["verfuegbar", "reserviert", "verkauft"]);

function cleanLine(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f<>]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
}

export { formatPriceCents };

export function isApplianceVisible(item: ApplianceItem): boolean {
  return item.status !== "verkauft";
}

export function toPublicAppliances(items: ApplianceItem[]): ApplianceItem[] {
  return items
    .filter(isApplianceVisible)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

export type ApplianceFieldsResult =
  | {
      ok: true;
      fields: Omit<ApplianceItem, "id" | "imageVersion" | "createdAt" | "updatedAt">;
    }
  | { ok: false; error: string };

export function sanitizeApplianceFields(
  raw: unknown,
  base?: ApplianceItem
): ApplianceFieldsResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Ungültige Gerätedaten." };
  }
  const o = raw as Record<string, unknown>;
  const pick = <K extends keyof ApplianceItem>(key: K): unknown =>
    key in o ? o[key as string] : base ? base[key] : undefined;

  const title = cleanLine(pick("title"), APPLIANCE_TITLE_MAX);
  if (title.length < 2) {
    return { ok: false, error: "Bitte eine Gerätebezeichnung eingeben." };
  }

  const brand = cleanLine(pick("brand"), 40);
  const category = cleanLine(pick("category"), 40) || "Waschmaschine";
  const modelNumber = cleanLine(pick("modelNumber"), 40);
  const energyClass = cleanLine(pick("energyClass"), 12).toUpperCase();
  const description = cleanText(pick("description"), APPLIANCE_DESC_MAX);

  const condRaw = pick("condition");
  const condition: ApplianceCondition =
    typeof condRaw === "string" && CONDITIONS.has(condRaw as ApplianceCondition)
      ? (condRaw as ApplianceCondition)
      : "gebraucht";

  const statusRaw = pick("status");
  const status: ApplianceStatus =
    typeof statusRaw === "string" && STATUSES.has(statusRaw as ApplianceStatus)
      ? (statusRaw as ApplianceStatus)
      : "verfuegbar";

  const warrantyRaw = pick("warrantyMonths");
  const warrantyNum =
    warrantyRaw === undefined || warrantyRaw === ""
      ? 12
      : Math.floor(Number(warrantyRaw));
  if (!Number.isFinite(warrantyNum) || warrantyNum < 0 || warrantyNum > 60) {
    return { ok: false, error: "Garantie bitte zwischen 0 und 60 Monaten angeben." };
  }

  let priceCents: number | null;
  if ("price" in o) {
    const parsed = parsePriceToCents(o.price);
    if (parsed === undefined) {
      return { ok: false, error: "Preis bitte als Zahl eingeben, z. B. 299,00." };
    }
    priceCents = parsed;
  } else if ("priceCents" in o) {
    const v = o.priceCents;
    if (v === null) priceCents = null;
    else if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 10_000_000) {
      priceCents = v;
    } else {
      return { ok: false, error: "Ungültiger Preis." };
    }
  } else {
    priceCents = base ? base.priceCents : null;
  }

  const unsafe = findUnsafePartnerWording(
    `${title} ${brand} ${category} ${modelNumber} ${description}`
  );
  if (unsafe) {
    return {
      ok: false,
      error: `„${unsafe}“ darf rechtlich nicht verwendet werden (z. B. stattdessen „Funktionsbereit“ oder „Verkäufergarantie“).`,
    };
  }

  return {
    ok: true,
    fields: {
      title,
      brand,
      category,
      modelNumber,
      condition,
      warrantyMonths: warrantyNum,
      energyClass,
      priceCents,
      status,
      description,
    },
  };
}

export function parseStoredAppliances(raw: unknown): ApplianceItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ApplianceItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Partial<ApplianceItem>;
    if (typeof item.id !== "string" || !/^[a-z0-9-]{4,40}$/.test(item.id)) continue;
    const res = sanitizeApplianceFields({ ...item, priceCents: item.priceCents ?? null });
    if (!res.ok) continue;
    out.push({
      id: item.id,
      ...res.fields,
      imageVersion: typeof item.imageVersion === "string" ? item.imageVersion.slice(0, 40) : "",
      createdAt: typeof item.createdAt === "string" ? item.createdAt : "",
      updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : "",
    });
  }
  return out;
}

export function newApplianceId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `g-${Date.now().toString(36)}-${rand}`;
}

export function applianceImageUrl(
  item: Pick<ApplianceItem, "id" | "imageVersion">
): string | null {
  return item.imageVersion
    ? `/api/appliances/${encodeURIComponent(item.id)}/image?v=${encodeURIComponent(
        item.imageVersion
      )}`
    : null;
}
