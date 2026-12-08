// Ersatzteile, die der Inhaber im Admin ("Teile"-Tab) pflegt.
// Shared by the Node server, the Cloudflare edge API and the browser.
// Everything here is pure (no DOM / no Node APIs).

import { findBlockedWording } from "./siteStatus.ts";

export type PartCondition = "neu" | "original" | "gebraucht";
export type CatalogItemKind = "part" | "appliance";

export const PART_CONDITIONS: { id: PartCondition; label: string }[] = [
  { id: "original", label: "Original-Ersatzteil (neu)" },
  { id: "neu", label: "Neu (Qualitäts-Ersatzteil)" },
  { id: "gebraucht", label: "Gebraucht" },
];

export const PART_DEVICES = [
  "Waschmaschine",
  "Geschirrspüler",
  "Kühlschrank",
  "Backofen / Herd",
  "Trockner",
  "Kaffeevollautomat",
  "Sonstiges",
] as const;

export interface SparePart {
  id: string;
  /** Optional item category: "part" (default) or "appliance" (Markengerät). */
  kind?: CatalogItemKind;
  title: string;
  brand: string;
  /** Hersteller-/Originalnummer, optional. */
  partNumber: string;
  device: string;
  condition: PartCondition;
  /** Endpreis in Cent inkl. MwSt. – null = "Preis auf Anfrage". */
  priceCents: number | null;
  /** Bestand. 0 = ausverkauft → nicht auf der Website. */
  quantity: number;
  description: string;
  /** "" = kein Foto. Sonst wechselnder Wert für Cache-Busting. */
  imageVersion: string;
  createdAt: string;
  updatedAt: string;
}

export const MAX_PARTS = 80;
/** Data-URL length limit (~330 KB binary). Admin compresses photos before upload. */
export const MAX_IMAGE_DATA_URL = 450_000;
export const TITLE_MAX = 80;
export const DESCRIPTION_MAX = 300;

const CONDITIONS = new Set<PartCondition>(["neu", "original", "gebraucht"]);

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

/** "12,50" / "12.5" / 12.5 / "" → cents or null. Returns undefined if invalid. */
export function parsePriceToCents(value: unknown): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0 || value > 100_000) return undefined;
    return Math.round(value * 100);
  }
  if (typeof value !== "string") return undefined;
  const s = value.replace(/€|eur/gi, "").replace(/\s/g, "");
  if (!s) return null;
  // German format: 1.234,56 → 1234.56
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return undefined;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n > 100_000) return undefined;
  return Math.round(n * 100);
}

export function formatPriceCents(cents: number | null): string {
  if (cents === null) return "Preis auf Anfrage";
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function isPartVisible(part: SparePart): boolean {
  return part.quantity > 0;
}

/** Public list: only parts in stock, newest first. */
export function toPublicParts(parts: SparePart[]): SparePart[] {
  return parts
    .filter(isPartVisible)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}

export type PartFieldsResult =
  | { ok: true; fields: Omit<SparePart, "id" | "imageVersion" | "createdAt" | "updatedAt"> }
  | { ok: false; error: string };

/**
 * Validates admin input. With `base`, missing keys keep the old value (PATCH).
 */
export function sanitizePartFields(raw: unknown, base?: SparePart): PartFieldsResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Ungültige Daten." };
  }
  const o = raw as Record<string, unknown>;
  const pick = <K extends keyof SparePart>(key: K): unknown =>
    key in o ? o[key as string] : base ? base[key] : undefined;

  const title = cleanLine(pick("title"), TITLE_MAX);
  if (title.length < 2) return { ok: false, error: "Bitte eine Bezeichnung eingeben." };

  const brand = cleanLine(pick("brand"), 40);
  const partNumber = cleanLine(pick("partNumber"), 40);
  const device = cleanLine(pick("device"), 40);
  const description = cleanText(pick("description"), DESCRIPTION_MAX);

  const kindRaw = pick("kind");
  const kind: CatalogItemKind | undefined =
    kindRaw === "appliance" ? "appliance" : kindRaw === "part" ? "part" : base?.kind;

  const conditionRaw = pick("condition");
  const condition: PartCondition =
    typeof conditionRaw === "string" && CONDITIONS.has(conditionRaw as PartCondition)
      ? (conditionRaw as PartCondition)
      : "original";

  let priceCents: number | null;
  if ("price" in o) {
    const parsed = parsePriceToCents(o.price);
    if (parsed === undefined) return { ok: false, error: "Preis bitte als Zahl, z. B. 24,90." };
    priceCents = parsed;
  } else if ("priceCents" in o) {
    const v = o.priceCents;
    if (v === null) priceCents = null;
    else if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 10_000_000) priceCents = v;
    else return { ok: false, error: "Ungültiger Preis." };
  } else {
    priceCents = base ? base.priceCents : null;
  }

  const qtyRaw = pick("quantity");
  const quantity =
    qtyRaw === undefined || qtyRaw === "" ? 1 : Math.floor(Number(qtyRaw));
  if (!Number.isFinite(quantity) || quantity < 0 || quantity > 999) {
    return { ok: false, error: "Bestand bitte zwischen 0 und 999." };
  }

  const blocked = findBlockedWording(`${title} ${description}`);
  if (blocked) {
    return {
      ok: false,
      error: `Bitte keine Reparatur-/Handwerks-Begriffe verwenden („${blocked}“).`,
    };
  }

  return {
    ok: true,
    fields: {
      ...(kind ? { kind } : {}),
      title,
      brand,
      partNumber,
      device,
      condition,
      priceCents,
      quantity,
      description,
    },
  };
}

const IMAGE_DATA_URL_RE = /^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/]+={0,2})$/;

export function isValidImageDataUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_IMAGE_DATA_URL &&
    IMAGE_DATA_URL_RE.test(value)
  );
}

export function decodeImageDataUrl(value: string): { mime: string; bytes: Uint8Array<ArrayBuffer> } | null {
  const m = IMAGE_DATA_URL_RE.exec(value);
  if (!m) return null;
  try {
    const bin = atob(m[2]);
    const bytes = new Uint8Array(new ArrayBuffer(bin.length));
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { mime: m[1], bytes };
  } catch {
    return null;
  }
}

/** Accepts stored list data defensively (corrupt entries are dropped). */
export function parseStoredParts(raw: unknown): SparePart[] {
  if (!Array.isArray(raw)) return [];
  const out: SparePart[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const p = item as Partial<SparePart>;
    if (typeof p.id !== "string" || !/^[a-z0-9-]{4,40}$/.test(p.id)) continue;
    const res = sanitizePartFields({ ...p, priceCents: p.priceCents ?? null });
    if (!res.ok) continue;
    out.push({
      id: p.id,
      ...res.fields,
      imageVersion: typeof p.imageVersion === "string" ? p.imageVersion.slice(0, 40) : "",
      createdAt: typeof p.createdAt === "string" ? p.createdAt : "",
      updatedAt: typeof p.updatedAt === "string" ? p.updatedAt : "",
    });
  }
  return out;
}

export function newPartId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `p-${Date.now().toString(36)}-${rand}`;
}

export function partImageUrl(part: Pick<SparePart, "id" | "imageVersion">): string | null {
  return part.imageVersion
    ? `/api/spare-parts/${encodeURIComponent(part.id)}/image?v=${encodeURIComponent(part.imageVersion)}`
    : null;
}

export type PartAvailability = "in_stock" | "low" | "last";

/** Bestandsanzeige für die Website (nur sichtbare Teile, also quantity > 0). */
export function partAvailability(quantity: number): { state: PartAvailability; label: string } {
  if (quantity <= 1) return { state: "last", label: "Letztes Stück" };
  if (quantity <= 3) return { state: "low", label: `Nur noch ${quantity} Stück` };
  return { state: "in_stock", label: "Auf Lager" };
}
