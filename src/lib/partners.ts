// Partnerverwaltung (Admin "Website & Partner" -> öffentliche Website).
// Pure module shared by Node server, Cloudflare Worker edge API, and browser.

import { findBlockedWording } from "./siteStatus.ts";

export const DEFAULT_PARTS_SHOP_NAME = "Elektro Gundlach / euras (Osnabrück)";
/** Direkt in den euras-Shop (Partnerzugang von Elektro Gundlach), ohne Umweg über deren Website. */
export const DEFAULT_PARTS_SHOP_URL =
  "https://shop.euras.com/eshopmvc/de_de/gundlach-hausgeraete/startpage.html";
/** Frühere Standardadresse (Zwischenseite bei Gundlach). Gespeicherte Einstellungen damit zeigen jetzt direkt auf euras. */
export const LEGACY_PARTS_SHOP_URLS = [
  "https://www.gundlach-hausgeraete.de/ersatzteile---onlineshop",
  "https://shop.euras.com/de_de/gundlach-hausgeraete/startpage.html",
];
export const DEFAULT_PARTS_SHOP_NOTE =
  "Rund 2 Millionen Ersatz- und Zubehörteile aller Hersteller. Preise inkl. MwSt., zzgl. Versand.";

export const PARTNER_ROLES = [
  "Ersatzteil-Partner",
  "Marken & Geräte",
  "Liefer- & Abholpartner",
  "Kooperation",
  "Sonstiges",
] as const;

export const MAX_PARTNERS = 30;

export interface PartsShopPartnerConfig {
  enabled: boolean;
  name: string;
  url: string;
  note: string;
}

export interface PartnerItem {
  id: string;
  name: string;
  role: string;
  description: string;
  url: string;
  phone: string;
  city: string;
  visible: boolean;
  imageVersion: string;
  createdAt: string;
  updatedAt: string;
}

export interface PartnersConfig {
  partsShop: PartsShopPartnerConfig;
  partners: PartnerItem[];
  updatedAt: string;
}

export const DEFAULT_PARTS_SHOP: PartsShopPartnerConfig = {
  enabled: true,
  name: DEFAULT_PARTS_SHOP_NAME,
  url: DEFAULT_PARTS_SHOP_URL,
  note: DEFAULT_PARTS_SHOP_NOTE,
};

export const DEFAULT_PARTNERS_CONFIG: PartnersConfig = {
  partsShop: { ...DEFAULT_PARTS_SHOP },
  partners: [],
  updatedAt: "",
};

const CERTIFIED_CLAIM_RE = /\bgepr(?:ü|ue)ft(?:e|er|es|en)?\b/i;

export function findUnsafePartnerWording(text: string): string | null {
  const blocked = findBlockedWording(text);
  if (blocked) return blocked;
  const m = text.match(CERTIFIED_CLAIM_RE);
  return m ? m[0] : null;
}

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

/**
 * Validates and normalizes an external URL.
 * Returns "" for empty input, a normalized http(s) URL, or null if unsafe/invalid.
 */
export function sanitizePartnerUrl(value: unknown): string | null {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, 300);
  if (!trimmed) return "";

  if (/^javascript:|data:|vbscript:|file:/i.test(trimmed)) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (!parsed.hostname || !parsed.hostname.includes(".")) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizePartsShop(
  raw: unknown,
  base: PartsShopPartnerConfig = DEFAULT_PARTS_SHOP
): { ok: true; partsShop: PartsShopPartnerConfig } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Ungültige Partner-Shop-Daten." };
  }
  const o = raw as Record<string, unknown>;
  if (o.reset === true) {
    return { ok: true, partsShop: { ...DEFAULT_PARTS_SHOP } };
  }

  const enabled = typeof o.enabled === "boolean" ? o.enabled : base.enabled;
  const name = "name" in o ? cleanLine(o.name, 80) : base.name;
  const note = "note" in o ? cleanLine(o.note, 180) : base.note;
  const urlInput = "url" in o ? o.url : base.url;
  const parsedUrl = sanitizePartnerUrl(urlInput);

  if (parsedUrl === null) {
    return { ok: false, error: "Bitte eine gültige Web-Adresse (https://...) eingeben." };
  }

  if (enabled) {
    if (name.length < 2) {
      return { ok: false, error: "Bitte den Namen des Partner-Shops eingeben." };
    }
    if (!parsedUrl) {
      return { ok: false, error: "Bitte den Link zum Partner-Shop eingeben." };
    }
  }

  const unsafe = findUnsafePartnerWording(`${name} ${note}`);
  if (unsafe) {
    return {
      ok: false,
      error: `„${unsafe}“ darf nicht verwendet werden. Bitte neutral formulieren (z. B. Ersatzteile, Fachhandel).`,
    };
  }

  return {
    ok: true,
    partsShop: {
      enabled,
      name: name || base.name,
      url: parsedUrl || base.url,
      note,
    },
  };
}

export type PartnerFields = Omit<
  PartnerItem,
  "id" | "imageVersion" | "createdAt" | "updatedAt"
>;

export function sanitizePartnerFields(
  raw: unknown,
  base?: PartnerItem
): { ok: true; fields: PartnerFields } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Ungültige Partnerdaten." };
  }
  const o = raw as Record<string, unknown>;
  const pick = <K extends keyof PartnerItem>(key: K): unknown =>
    key in o ? o[key as string] : base ? base[key] : undefined;

  const name = cleanLine(pick("name"), 80);
  if (name.length < 2) {
    return { ok: false, error: "Bitte den Namen des Partners eingeben (mind. 2 Zeichen)." };
  }

  const role = cleanLine(pick("role"), 40) || "Kooperation";
  const description = cleanText(pick("description"), 220);
  const city = cleanLine(pick("city"), 60);
  const phone = cleanLine(pick("phone"), 30);
  if (phone && (!/^[+\d\s()./-]{6,30}$/.test(phone) || phone.replace(/\D/g, "").length < 6)) {
    return { ok: false, error: "Bitte eine gültige Telefonnummer eingeben oder das Feld leer lassen." };
  }

  const rawUrl = "url" in o ? o.url : "websiteUrl" in o ? o.websiteUrl : base?.url;
  const url = sanitizePartnerUrl(rawUrl);
  if (url === null) {
    return { ok: false, error: "Bitte eine gültige Website-URL eingeben (z. B. https://beispiel.de)." };
  }

  const visibleRaw = pick("visible");
  const visible = typeof visibleRaw === "boolean" ? visibleRaw : true;

  const unsafe = findUnsafePartnerWording(`${name} ${role} ${description} ${city}`);
  if (unsafe) {
    return {
      ok: false,
      error: `„${unsafe}“ darf rechtlich nicht verwendet werden.`,
    };
  }

  return {
    ok: true,
    fields: { name, role, description, url, phone, city, visible },
  };
}

function parsePartnerArray(entries: unknown[]): PartnerItem[] {
  const partners: PartnerItem[] = [];
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Partial<PartnerItem>;
    if (typeof item.id !== "string" || !/^[a-z0-9-]{4,40}$/.test(item.id)) continue;
    const res = sanitizePartnerFields(item);
    if (!res.ok) continue;
    partners.push({
      id: item.id,
      ...res.fields,
      imageVersion: typeof item.imageVersion === "string" ? item.imageVersion.slice(0, 40) : "",
      createdAt: typeof item.createdAt === "string" ? item.createdAt : "",
      updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : "",
    });
    if (partners.length >= MAX_PARTNERS) break;
  }
  return partners;
}

function isLegacyPartsShopUrl(url: string): boolean {
  return LEGACY_PARTS_SHOP_URLS.some((legacy) => sanitizePartnerUrl(legacy) === url);
}

export function normalizePartnersConfig(raw: unknown): PartnersConfig {
  if (Array.isArray(raw)) {
    return {
      partsShop: { ...DEFAULT_PARTS_SHOP },
      partners: parsePartnerArray(raw),
      updatedAt: "",
    };
  }
  if (!raw || typeof raw !== "object") {
    return {
      partsShop: { ...DEFAULT_PARTS_SHOP },
      partners: [],
      updatedAt: "",
    };
  }
  const o = raw as Record<string, unknown>;
  const shopRes = sanitizePartsShop(o.partsShop ?? {}, DEFAULT_PARTS_SHOP);
  const partsShop = shopRes.ok ? shopRes.partsShop : { ...DEFAULT_PARTS_SHOP };
  if (isLegacyPartsShopUrl(partsShop.url)) {
    partsShop.url = DEFAULT_PARTS_SHOP_URL;
  }

  const partners = Array.isArray(o.partners) ? parsePartnerArray(o.partners) : [];

  return {
    partsShop,
    partners,
    updatedAt: typeof o.updatedAt === "string" ? o.updatedAt.slice(0, 40) : "",
  };
}

export function toPublicPartnersConfig(cfg: PartnersConfig): PartnersConfig {
  const normalized = normalizePartnersConfig(cfg);
  return {
    partsShop: normalized.partsShop,
    partners: normalized.partners.filter((p) => p.visible),
    updatedAt: normalized.updatedAt,
  };
}

export function newPartnerId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `pt-${Date.now().toString(36)}-${rand}`;
}

export function partnerImageUrl(
  partner: Pick<PartnerItem, "id" | "imageVersion">
): string | null {
  return partner.imageVersion
    ? `/api/partners/${encodeURIComponent(partner.id)}/image?v=${encodeURIComponent(
        partner.imageVersion
      )}`
    : null;
}

export function partnerInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0 && /[A-Za-z0-9ÄÖÜäöüß]/.test(w));
  if (words.length === 0) return "P";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
