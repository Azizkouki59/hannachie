// Storage-agnostic request handling for /api/spare-parts and /api/admin/spare-parts.
// Used by the Node server (JSON files) and the Cloudflare worker (KV).

import {
  MAX_PARTS,
  decodeImageDataUrl,
  isValidImageDataUrl,
  newPartId,
  sanitizePartFields,
  toPublicParts,
  type SparePart,
} from "../lib/spareParts.ts";

export interface SparePartsStore {
  /** False when there is no persistent storage (writes are refused). */
  writable: boolean;
  getParts(): Promise<SparePart[]>;
  putParts(parts: SparePart[]): Promise<void>;
  getImage(id: string): Promise<string | null>;
  putImage(id: string, dataUrl: string): Promise<void>;
  deleteImage(id: string): Promise<void>;
}

export type SparePartsResult =
  | { kind: "json"; status: number; body: unknown; cache?: string }
  | { kind: "binary"; status: number; mime: string; bytes: Uint8Array<ArrayBuffer>; cache: string }
  | null; // not a spare-parts route

const PUBLIC_IMAGE_RE = /^\/api\/spare-parts\/([a-z0-9-]{4,40})\/image$/;
const ADMIN_ITEM_RE = /^\/api\/admin\/spare-parts\/([a-z0-9-]{4,40})$/;

export function isSparePartsPath(pathname: string): boolean {
  return pathname === "/api/spare-parts" || pathname.startsWith("/api/spare-parts/") ||
    pathname === "/api/admin/spare-parts" || pathname.startsWith("/api/admin/spare-parts/");
}

function err(status: number, error: string): SparePartsResult {
  return { kind: "json", status, body: { ok: false, error } };
}

export async function handleSparePartsRequest(opts: {
  method: string;
  pathname: string;
  /** Lazily parsed JSON body (only called for writes). */
  readBody: () => Promise<Record<string, unknown> | null>;
  /** Lazily checked admin authorization (only called for admin routes). */
  isAdmin: () => Promise<boolean> | boolean;
  store: SparePartsStore;
}): Promise<SparePartsResult> {
  const { method, pathname, store } = opts;
  if (!isSparePartsPath(pathname)) return null;

  // ── Public ────────────────────────────────────────────────────────────────
  if (pathname === "/api/spare-parts") {
    if (method !== "GET") return err(405, "Methode nicht erlaubt.");
    const parts = toPublicParts(await store.getParts());
    return { kind: "json", status: 200, body: { ok: true, parts }, cache: "no-cache" };
  }

  const imgMatch = PUBLIC_IMAGE_RE.exec(pathname);
  if (imgMatch) {
    if (method !== "GET") return err(405, "Methode nicht erlaubt.");
    const dataUrl = await store.getImage(imgMatch[1]);
    const decoded = dataUrl ? decodeImageDataUrl(dataUrl) : null;
    if (!decoded) return err(404, "Kein Bild vorhanden.");
    return {
      kind: "binary",
      status: 200,
      mime: decoded.mime,
      bytes: decoded.bytes,
      // URL carries ?v=<imageVersion>, so the image can be cached for a long time.
      cache: "public, max-age=31536000, immutable",
    };
  }

  if (pathname.startsWith("/api/spare-parts/")) return err(404, "Nicht gefunden.");

  // ── Admin ─────────────────────────────────────────────────────────────────
  if (!(await opts.isAdmin())) return err(401, "Nicht autorisiert.");

  if (pathname === "/api/admin/spare-parts") {
    if (method === "GET") {
      const parts = await store.getParts();
      return { kind: "json", status: 200, body: { ok: true, parts }, cache: "no-store" };
    }
    if (method !== "POST") return err(405, "Methode nicht erlaubt.");
    if (!store.writable) return err(503, "Speicher (KV) ist nicht verbunden.");
    const body = await opts.readBody();
    if (!body) return err(400, "Ungültige JSON-Anfrage.");
    const parts = await store.getParts();
    if (parts.length >= MAX_PARTS) {
      return err(400, `Maximal ${MAX_PARTS} Ersatzteile. Bitte alte Einträge löschen.`);
    }
    const res = sanitizePartFields(body);
    if (!res.ok) return err(400, res.error);
    const hasImage = body.image !== undefined && body.image !== null && body.image !== "";
    if (hasImage && !isValidImageDataUrl(body.image)) {
      return err(400, "Foto ungültig oder zu groß.");
    }
    const now = new Date().toISOString();
    const part: SparePart = {
      id: newPartId(),
      ...res.fields,
      imageVersion: hasImage ? Date.now().toString(36) : "",
      createdAt: now,
      updatedAt: now,
    };
    if (hasImage) await store.putImage(part.id, body.image as string);
    await store.putParts([part, ...parts]);
    return { kind: "json", status: 201, body: { ok: true, part }, cache: "no-store" };
  }

  const itemMatch = ADMIN_ITEM_RE.exec(pathname);
  if (!itemMatch) return err(404, "Nicht gefunden.");
  const id = itemMatch[1];
  if (method !== "PATCH" && method !== "DELETE") return err(405, "Methode nicht erlaubt.");
  if (!store.writable) return err(503, "Speicher (KV) ist nicht verbunden.");

  const parts = await store.getParts();
  const index = parts.findIndex((p) => p.id === id);
  if (index === -1) return err(404, "Ersatzteil nicht gefunden.");

  if (method === "DELETE") {
    const next = parts.filter((p) => p.id !== id);
    await store.putParts(next);
    if (parts[index].imageVersion) await store.deleteImage(id);
    return { kind: "json", status: 200, body: { ok: true }, cache: "no-store" };
  }

  const body = await opts.readBody();
  if (!body) return err(400, "Ungültige JSON-Anfrage.");
  const current = parts[index];
  const res = sanitizePartFields(body, current);
  if (!res.ok) return err(400, res.error);

  let imageVersion = current.imageVersion;
  if ("image" in body) {
    if (body.image === null || body.image === "") {
      if (current.imageVersion) await store.deleteImage(id);
      imageVersion = "";
    } else if (isValidImageDataUrl(body.image)) {
      await store.putImage(id, body.image);
      imageVersion = Date.now().toString(36);
    } else {
      return err(400, "Foto ungültig oder zu groß.");
    }
  }

  const updated: SparePart = {
    ...current,
    ...res.fields,
    imageVersion,
    updatedAt: new Date().toISOString(),
  };
  const next = parts.slice();
  next[index] = updated;
  await store.putParts(next);
  return { kind: "json", status: 200, body: { ok: true, part: updated }, cache: "no-store" };
}
