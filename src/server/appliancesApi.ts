// Storage-agnostic request handling for /api/appliances and /api/admin/appliances.
// Shared by the Node server (JSON files) and Cloudflare Worker (KV).

import {
  MAX_APPLIANCES,
  newApplianceId,
  sanitizeApplianceFields,
  toPublicAppliances,
  type ApplianceItem,
} from "../lib/appliances.ts";
import { decodeImageDataUrl, isValidImageDataUrl } from "../lib/spareParts.ts";

export interface AppliancesStore {
  writable: boolean;
  getAppliances(): Promise<ApplianceItem[]>;
  putAppliances(items: ApplianceItem[]): Promise<void>;
  getImage(id: string): Promise<string | null>;
  putImage(id: string, dataUrl: string): Promise<void>;
  deleteImage(id: string): Promise<void>;
}

export type AppliancesApiResult =
  | { kind: "json"; status: number; body: unknown; cache?: string }
  | { kind: "binary"; status: number; mime: string; bytes: Uint8Array<ArrayBuffer>; cache: string }
  | null;

const PUBLIC_IMAGE_RE = /^\/api\/appliances\/([a-z0-9-]{4,40})\/image$/;
const ADMIN_ITEM_RE = /^\/api\/admin\/appliances\/([a-z0-9-]{4,40})$/;

export function isAppliancesPath(pathname: string): boolean {
  return (
    pathname === "/api/appliances" ||
    pathname.startsWith("/api/appliances/") ||
    pathname === "/api/admin/appliances" ||
    pathname.startsWith("/api/admin/appliances/")
  );
}

function err(status: number, error: string): AppliancesApiResult {
  return { kind: "json", status, body: { ok: false, error } };
}

export async function handleAppliancesRequest(opts: {
  method: string;
  pathname: string;
  readBody: () => Promise<Record<string, unknown> | null>;
  isAdmin: () => Promise<boolean> | boolean;
  store: AppliancesStore;
}): Promise<AppliancesApiResult> {
  const { method, pathname, store } = opts;
  if (!isAppliancesPath(pathname)) return null;

  // ── Public ────────────────────────────────────────────────────────────────
  if (pathname === "/api/appliances") {
    if (method !== "GET") return err(405, "Methode nicht erlaubt.");
    const appliances = toPublicAppliances(await store.getAppliances());
    return { kind: "json", status: 200, body: { ok: true, appliances }, cache: "no-cache" };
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
      cache: "public, max-age=31536000, immutable",
    };
  }

  if (pathname.startsWith("/api/appliances/")) return err(404, "Nicht gefunden.");

  // ── Admin ─────────────────────────────────────────────────────────────────
  if (!(await opts.isAdmin())) return err(401, "Nicht autorisiert.");

  if (pathname === "/api/admin/appliances") {
    if (method === "GET") {
      const appliances = await store.getAppliances();
      return { kind: "json", status: 200, body: { ok: true, appliances }, cache: "no-store" };
    }
    if (method !== "POST") return err(405, "Methode nicht erlaubt.");
    if (!store.writable) return err(503, "Speicher (KV) ist nicht verbunden.");
    const body = await opts.readBody();
    if (!body) return err(400, "Ungültige JSON-Anfrage.");

    const items = await store.getAppliances();
    if (items.length >= MAX_APPLIANCES) {
      return err(400, `Maximal ${MAX_APPLIANCES} Markengeräte. Bitte verkaufte Einträge löschen.`);
    }

    const res = sanitizeApplianceFields(body);
    if (!res.ok) return err(400, res.error);

    const hasImage = body.image !== undefined && body.image !== null && body.image !== "";
    if (hasImage && !isValidImageDataUrl(body.image)) {
      return err(400, "Foto ungültig oder zu groß.");
    }

    const now = new Date().toISOString();
    const appliance: ApplianceItem = {
      id: newApplianceId(),
      ...res.fields,
      imageVersion: hasImage ? Date.now().toString(36) : "",
      createdAt: now,
      updatedAt: now,
    };

    if (hasImage) await store.putImage(appliance.id, body.image as string);
    await store.putAppliances([appliance, ...items]);
    return { kind: "json", status: 201, body: { ok: true, appliance }, cache: "no-store" };
  }

  const itemMatch = ADMIN_ITEM_RE.exec(pathname);
  if (!itemMatch) return err(404, "Nicht gefunden.");
  const id = itemMatch[1];
  if (method !== "PATCH" && method !== "DELETE") return err(405, "Methode nicht erlaubt.");
  if (!store.writable) return err(503, "Speicher (KV) ist nicht verbunden.");

  const items = await store.getAppliances();
  const index = items.findIndex((a) => a.id === id);
  if (index === -1) return err(404, "Gerät nicht gefunden.");

  if (method === "DELETE") {
    const next = items.filter((a) => a.id !== id);
    await store.putAppliances(next);
    if (items[index].imageVersion) await store.deleteImage(id);
    return { kind: "json", status: 200, body: { ok: true }, cache: "no-store" };
  }

  const body = await opts.readBody();
  if (!body) return err(400, "Ungültige JSON-Anfrage.");
  const current = items[index];
  const res = sanitizeApplianceFields(body, current);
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

  const updated: ApplianceItem = {
    ...current,
    ...res.fields,
    imageVersion,
    updatedAt: new Date().toISOString(),
  };
  const next = items.slice();
  next[index] = updated;
  await store.putAppliances(next);
  return { kind: "json", status: 200, body: { ok: true, appliance: updated }, cache: "no-store" };
}
