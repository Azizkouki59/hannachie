import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parsePriceToCents,
  sanitizePartFields,
  toPublicParts,
  parseStoredParts,
  decodeImageDataUrl,
  isValidImageDataUrl,
  type SparePart,
} from "./spareParts.ts";
import { handleSparePartsRequest, type SparePartsStore } from "../server/sparePartsApi.ts";

test("price parsing accepts German and dot formats", () => {
  assert.equal(parsePriceToCents("24,90"), 2490);
  assert.equal(parsePriceToCents("1.234,50 €"), 123450);
  assert.equal(parsePriceToCents("12.5"), 1250);
  assert.equal(parsePriceToCents(""), null);
  assert.equal(parsePriceToCents("abc"), undefined);
  assert.equal(parsePriceToCents("-3"), undefined);
});

test("part fields: title required, repair wording blocked", () => {
  assert.equal(sanitizePartFields({ title: "" }).ok, false);
  const blocked = sanitizePartFields({ title: "Laugenpumpe inkl. Reparatur" });
  assert.equal(blocked.ok, false);
  const ok = sanitizePartFields({ title: "Laugenpumpe", brand: "Bosch", price: "29,90", quantity: "2" });
  assert.ok(ok.ok);
  if (ok.ok) {
    assert.equal(ok.fields.priceCents, 2990);
    assert.equal(ok.fields.quantity, 2);
    assert.equal(ok.fields.condition, "original");
  }
});

test("patch keeps old values for missing keys", () => {
  const base = { ...partStub("p-aaaa"), title: "Türdichtung", priceCents: 1500, quantity: 3 };
  const res = sanitizePartFields({ quantity: 0 }, base);
  assert.ok(res.ok);
  if (res.ok) {
    assert.equal(res.fields.title, "Türdichtung");
    assert.equal(res.fields.priceCents, 1500);
    assert.equal(res.fields.quantity, 0);
  }
});

test("public list hides parts without stock", () => {
  const list = [partStub("p-aaaa", 0), partStub("p-bbbb", 2)];
  assert.deepEqual(toPublicParts(list).map((p) => p.id), ["p-bbbb"]);
});

test("stored data is parsed defensively", () => {
  const parsed = parseStoredParts([partStub("p-aaaa"), { id: "../evil", title: "x" }, null]);
  assert.equal(parsed.length, 1);
});

test("image data URLs are validated and decoded", () => {
  const url = "data:image/png;base64,iVBORw0KGgo=";
  assert.ok(isValidImageDataUrl(url));
  assert.equal(isValidImageDataUrl("data:text/html;base64,PGI+"), false);
  assert.equal(decodeImageDataUrl(url)?.mime, "image/png");
});

test("API: create, hide when sold out, delete", async () => {
  const store = memoryStore();
  const call = (method: string, pathname: string, body?: Record<string, unknown>, admin = true) =>
    handleSparePartsRequest({ method, pathname, store, isAdmin: () => admin, readBody: async () => body ?? null });

  assert.equal((await call("GET", "/api/admin/spare-parts", undefined, false))?.status, 401);

  const created = await call("POST", "/api/admin/spare-parts", {
    title: "Heizstab 2000 W",
    price: "39,00",
    image: "data:image/png;base64,iVBORw0KGgo=",
  });
  assert.equal(created?.status, 201);
  const id = ((created as { body: { part: SparePart } }).body.part).id;

  let pub = await call("GET", "/api/spare-parts", undefined, false);
  assert.equal((pub as { body: { parts: SparePart[] } }).body.parts.length, 1);

  const img = await call("GET", `/api/spare-parts/${id}/image`, undefined, false);
  assert.equal(img?.kind, "binary");

  await call("PATCH", `/api/admin/spare-parts/${id}`, { quantity: 0 });
  pub = await call("GET", "/api/spare-parts", undefined, false);
  assert.equal((pub as { body: { parts: SparePart[] } }).body.parts.length, 0);

  assert.equal((await call("DELETE", `/api/admin/spare-parts/${id}`))?.status, 200);
  assert.equal(store.images.size, 0);
});

function partStub(id: string, quantity = 1): SparePart {
  return {
    id,
    title: "Teil",
    brand: "",
    partNumber: "",
    device: "",
    condition: "original",
    priceCents: null,
    quantity,
    description: "",
    imageVersion: "",
    createdAt: new Date().toISOString(),
    updatedAt: "",
  };
}

function memoryStore(): SparePartsStore & { images: Map<string, string> } {
  let parts: SparePart[] = [];
  const images = new Map<string, string>();
  return {
    writable: true,
    images,
    async getParts() { return parts; },
    async putParts(p) { parts = p; },
    async getImage(id) { return images.get(id) ?? null; },
    async putImage(id, d) { images.set(id, d); },
    async deleteImage(id) { images.delete(id); },
  };
}
