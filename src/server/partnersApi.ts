// Storage-agnostic request handling for /api/partners and /api/admin/partners.
// Shared by the Node server (JSON file) and Cloudflare Worker (KV).

import {
  MAX_PARTNERS,
  newPartnerId,
  sanitizePartnerFields,
  sanitizePartsShop,
  toPublicPartnersConfig,
  type PartnerItem,
  type PartnersConfig,
} from "../lib/partners.ts";
import { decodeImageDataUrl, isValidImageDataUrl } from "../lib/spareParts.ts";

export interface PartnersStore {
  writable: boolean;
  getConfig(): Promise<PartnersConfig>;
  putConfig(config: PartnersConfig): Promise<void>;
  getImage(id: string): Promise<string | null>;
  putImage(id: string, dataUrl: string): Promise<void>;
  deleteImage(id: string): Promise<void>;
}

export type PartnersApiResult =
  | { kind: "json"; status: number; body: unknown; cache?: string }
  | { kind: "binary"; status: number; mime: string; bytes: Uint8Array<ArrayBuffer>; cache: string }
  | null;

const PUBLIC_IMAGE_RE = /^\/api\/partners\/([a-z0-9-]{4,40})\/image$/;
const ADMIN_ITEM_RE = /^\/api\/admin\/partners\/([a-z0-9-]{4,40})$/;

export function isPartnersPath(pathname: string): boolean {
  return (
    pathname === "/api/partners" ||
    pathname.startsWith("/api/partners/") ||
    pathname === "/api/admin/partners" ||
    pathname.startsWith("/api/admin/partners/")
  );
}

function err(status: number, error: string): PartnersApiResult {
  return { kind: "json", status, body: { ok: false, error } };
}

export async function handlePartnersRequest(opts: {
  method: string;
  pathname: string;
  readBody: () => Promise<Record<string, unknown> | null>;
  isAdmin: () => Promise<boolean> | boolean;
  store: PartnersStore;
}): Promise<PartnersApiResult> {
  const { method, pathname, store } = opts;
  if (!isPartnersPath(pathname)) return null;

  // ── Public ────────────────────────────────────────────────────────────────
  if (pathname === "/api/partners") {
    if (method !== "GET") return err(405, "Methode nicht erlaubt.");
    const config = toPublicPartnersConfig(await store.getConfig());
    return {
      kind: "json",
      status: 200,
      body: { ok: true, config },
      cache: "no-cache, max-age=0, must-revalidate",
    };
  }

  const imgMatch = PUBLIC_IMAGE_RE.exec(pathname);
  if (imgMatch) {
    if (method !== "GET") return err(405, "Methode nicht erlaubt.");
    const dataUrl = await store.getImage(imgMatch[1]);
    const decoded = dataUrl ? decodeImageDataUrl(dataUrl) : null;
    if (!decoded) return err(404, "Kein Logo vorhanden.");
    return {
      kind: "binary",
      status: 200,
      mime: decoded.mime,
      bytes: decoded.bytes,
      cache: "public, max-age=31536000, immutable",
    };
  }

  if (pathname.startsWith("/api/partners/")) return err(404, "Nicht gefunden.");

  // ── Admin ─────────────────────────────────────────────────────────────────
  if (!(await opts.isAdmin())) return err(401, "Nicht autorisiert.");

  if (pathname === "/api/admin/partners" && method === "GET") {
    const config = await store.getConfig();
    return { kind: "json", status: 200, body: { ok: true, config }, cache: "no-store" };
  }

  if (pathname === "/api/admin/partners/shop") {
    if (method !== "PUT") return err(405, "Methode nicht erlaubt.");
    if (!store.writable) return err(503, "Speicher (KV) ist nicht verbunden.");
    const body = await opts.readBody();
    if (!body) return err(400, "Ungültige JSON-Anfrage.");

    const current = await store.getConfig();
    const res = sanitizePartsShop(body, current.partsShop);
    if (!res.ok) return err(400, res.error);

    const next: PartnersConfig = {
      ...current,
      partsShop: res.partsShop,
      updatedAt: new Date().toISOString(),
    };
    await store.putConfig(next);
    return { kind: "json", status: 200, body: { ok: true, config: next }, cache: "no-store" };
  }

  if (pathname === "/api/admin/partners/reorder") {
    if (method !== "PUT") return err(405, "Methode nicht erlaubt.");
    if (!store.writable) return err(503, "Speicher (KV) ist nicht verbunden.");
    const body = await opts.readBody();
    if (!body || !Array.isArray(body.ids)) {
      return err(400, "Ungültige Reihenfolge.");
    }

    const current = await store.getConfig();
    const byId = new Map(current.partners.map((p) => [p.id, p]));
    const reordered: PartnerItem[] = [];
    const seen = new Set<string>();
    for (const id of body.ids) {
      if (typeof id !== "string" || seen.has(id)) continue;
      const item = byId.get(id);
      if (item) {
        reordered.push(item);
        seen.add(id);
      }
    }
    for (const p of current.partners) {
      if (!seen.has(p.id)) reordered.push(p);
    }

    const next: PartnersConfig = {
      ...current,
      partners: reordered,
      updatedAt: new Date().toISOString(),
    };
    await store.putConfig(next);
    return { kind: "json", status: 200, body: { ok: true, config: next }, cache: "no-store" };
  }

  if (pathname === "/api/admin/partners") {
    if (method !== "POST") return err(405, "Methode nicht erlaubt.");
    if (!store.writable) return err(503, "Speicher (KV) ist nicht verbunden.");
    const body = await opts.readBody();
    if (!body) return err(400, "Ungültige JSON-Anfrage.");

    const current = await store.getConfig();
    if (current.partners.length >= MAX_PARTNERS) {
      return err(400, `Maximal ${MAX_PARTNERS} Partner möglich. Bitte alte Einträge löschen.`);
    }

    const res = sanitizePartnerFields(body);
    if (!res.ok) return err(400, res.error);

    const hasImage = body.image !== undefined && body.image !== null && body.image !== "";
    if (hasImage && !isValidImageDataUrl(body.image)) {
      return err(400, "Logo ungültig oder zu groß.");
    }

    const now = new Date().toISOString();
    const partner: PartnerItem = {
      id: newPartnerId(),
      ...res.fields,
      imageVersion: hasImage ? Date.now().toString(36) : "",
      createdAt: now,
      updatedAt: now,
    };
    if (hasImage) await store.putImage(partner.id, body.image as string);
    const next: PartnersConfig = {
      ...current,
      partners: [partner, ...current.partners],
      updatedAt: now,
    };
    await store.putConfig(next);
    return { kind: "json", status: 201, body: { ok: true, partner, config: next }, cache: "no-store" };
  }

  const itemMatch = ADMIN_ITEM_RE.exec(pathname);
  if (!itemMatch) return err(404, "Nicht gefunden.");
  const id = itemMatch[1];
  if (method !== "PATCH" && method !== "DELETE") return err(405, "Methode nicht erlaubt.");
  if (!store.writable) return err(503, "Speicher (KV) ist nicht verbunden.");

  const current = await store.getConfig();
  const idx = current.partners.findIndex((p) => p.id === id);
  if (idx === -1) return err(404, "Partner nicht gefunden.");

  const now = new Date().toISOString();
  if (method === "DELETE") {
    const next: PartnersConfig = {
      ...current,
      partners: current.partners.filter((p) => p.id !== id),
      updatedAt: now,
    };
    await store.putConfig(next);
    if (current.partners[idx].imageVersion) await store.deleteImage(id);
    return { kind: "json", status: 200, body: { ok: true, config: next }, cache: "no-store" };
  }

  const body = await opts.readBody();
  if (!body) return err(400, "Ungültige JSON-Anfrage.");
  const existing = current.partners[idx];
  const res = sanitizePartnerFields(body, existing);
  if (!res.ok) return err(400, res.error);

  let imageVersion = existing.imageVersion;
  if ("image" in body) {
    if (body.image === null || body.image === "") {
      if (existing.imageVersion) await store.deleteImage(id);
      imageVersion = "";
    } else if (isValidImageDataUrl(body.image)) {
      await store.putImage(id, body.image);
      imageVersion = Date.now().toString(36);
    } else {
      return err(400, "Logo ungültig oder zu groß.");
    }
  }

  const updated: PartnerItem = {
    ...existing,
    ...res.fields,
    imageVersion,
    updatedAt: now,
  };
  const nextPartners = current.partners.slice();
  nextPartners[idx] = updated;
  const next: PartnersConfig = {
    ...current,
    partners: nextPartners,
    updatedAt: now,
  };
  await store.putConfig(next);
  return { kind: "json", status: 200, body: { ok: true, partner: updated, config: next }, cache: "no-store" };
}
