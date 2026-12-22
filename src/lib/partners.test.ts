import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PARTNERS_CONFIG,
  DEFAULT_PARTS_SHOP_NAME,
  DEFAULT_PARTS_SHOP_URL,
  normalizePartnersConfig,
  sanitizePartnerFields,
  sanitizePartnerUrl,
  sanitizePartsShop,
  type PartnersConfig,
} from "./partners.ts";
import { handlePartnersRequest, type PartnersStore } from "../server/partnersApi.ts";

function makeMemoryStore(initial: PartnersConfig = DEFAULT_PARTNERS_CONFIG): PartnersStore {
  let state = normalizePartnersConfig(initial);
  const images = new Map<string, string>();
  return {
    writable: true,
    async getConfig() {
      return state;
    },
    async putConfig(next) {
      state = next;
    },
    async getImage(id) {
      return images.get(id) ?? null;
    },
    async putImage(id, dataUrl) {
      images.set(id, dataUrl);
    },
    async deleteImage(id) {
      images.delete(id);
    },
  };
}

test("sanitizePartnerUrl accepts http/https, adds https, rejects unsafe schemes", () => {
  assert.equal(sanitizePartnerUrl(""), "");
  assert.equal(sanitizePartnerUrl("gundlach-hausgeraete.de"), "https://gundlach-hausgeraete.de/");
  assert.equal(sanitizePartnerUrl("https://example.com/shop"), "https://example.com/shop");
  assert.equal(sanitizePartnerUrl("javascript:alert(1)"), null);
  assert.equal(sanitizePartnerUrl("data:text/html,hi"), null);
  assert.equal(sanitizePartnerUrl("not-a-domain"), null);
});

test("sanitizePartsShop blocks repair wording and keeps defaults on reset", () => {
  const bad = sanitizePartsShop({ enabled: true, name: "Reparatur-Partner", url: "https://example.com" });
  assert.equal(bad.ok, false);

  const custom = sanitizePartsShop({
    enabled: false,
    name: "Mein Teile-Shop",
    url: "shop.example.de",
    note: "Preise inkl. MwSt., zzgl. Versand.",
  });
  assert.ok(custom.ok);
  assert.equal(custom.partsShop.enabled, false);
  assert.equal(custom.partsShop.url, "https://shop.example.de/");

  const reset = sanitizePartsShop({ reset: true }, custom.partsShop);
  assert.ok(reset.ok);
  assert.equal(reset.partsShop.enabled, true);
  assert.equal(reset.partsShop.name, DEFAULT_PARTS_SHOP_NAME);
  assert.equal(reset.partsShop.url, DEFAULT_PARTS_SHOP_URL);
});

test("sanitizePartnerFields validates name, phone, URL, and wording", () => {
  assert.equal(sanitizePartnerFields({ name: "A" }).ok, false);
  assert.equal(sanitizePartnerFields({ name: "Muster", phone: "abc" }).ok, false);
  assert.equal(sanitizePartnerFields({ name: "Muster", description: "Schnelle Reparatur" }).ok, false);

  const ok = sanitizePartnerFields({
    name: "Elektro Partner Osnabrück",
    role: "Liefer- & Abholpartner",
    url: "partner.example.de",
    phone: "0541 123456",
    city: "Osnabrück",
    description: "Zuverlässige Lieferung großer Hausgeräte in der Region.",
    visible: true,
  });
  assert.ok(ok.ok);
  assert.equal(ok.fields.url, "https://partner.example.de/");
  assert.equal(ok.fields.visible, true);
});

test("partners API lifecycle: add, hide from public, reorder, delete", async () => {
  const store = makeMemoryStore();
  const call = async (method: string, pathname: string, body?: Record<string, unknown>, admin = true) => {
    const res = await handlePartnersRequest({
      method,
      pathname,
      store,
      isAdmin: () => admin,
      readBody: async () => body ?? null,
    });
    if (!res || res.kind !== "json") throw new Error("Expected JSON result");
    return res;
  };

  const unauth = await call("GET", "/api/admin/partners", undefined, false);
  assert.equal(unauth.status, 401);

  const created1 = await call("POST", "/api/admin/partners", {
    name: "Partner Eins",
    role: "Marken & Geräte",
    url: "https://eins.example.de",
    visible: true,
  });
  assert.equal(created1.status, 201);
  const id1 = (created1.body as { partner: { id: string } }).partner.id;

  const created2 = await call("POST", "/api/admin/partners", {
    name: "Partner Zwei",
    role: "Kooperation",
    visible: true,
  });
  assert.equal(created2.status, 201);
  const id2 = (created2.body as { partner: { id: string } }).partner.id;

  // Hide Partner 1 -> hidden from /api/partners, kept in /api/admin/partners
  const patched = await call("PATCH", `/api/admin/partners/${id1}`, { visible: false });
  assert.equal(patched.status, 200);

  const pub = await call("GET", "/api/partners", undefined, false);
  const pubPartners = (pub.body as { config: PartnersConfig }).config.partners;
  assert.equal(pubPartners.length, 1);
  assert.equal(pubPartners[0].id, id2);

  // Reorder puts id1 first in admin list
  const reordered = await call("PUT", "/api/admin/partners/reorder", { ids: [id1, id2] });
  assert.equal(reordered.status, 200);
  const adminList = (reordered.body as { config: PartnersConfig }).config.partners;
  assert.deepEqual(
    adminList.map((p) => p.id),
    [id1, id2]
  );

  // Update parts shop & verify public reflects it
  const shopUp = await call("PUT", "/api/admin/partners/shop", { enabled: false });
  assert.equal(shopUp.status, 200);
  const pubAfterShop = await call("GET", "/api/partners", undefined, false);
  assert.equal((pubAfterShop.body as { config: PartnersConfig }).config.partsShop.enabled, false);

  const del = await call("DELETE", `/api/admin/partners/${id1}`);
  assert.equal(del.status, 200);
  const adminAfterDel = await call("GET", "/api/admin/partners");
  assert.equal((adminAfterDel.body as { config: PartnersConfig }).config.partners.length, 1);
});

test("stored legacy shop address now points straight to the euras shop", () => {
  const stored = normalizePartnersConfig({
    partsShop: {
      enabled: true,
      name: DEFAULT_PARTS_SHOP_NAME,
      url: "https://www.gundlach-hausgeraete.de/ersatzteile---onlineshop",
      note: "",
    },
    partners: [],
    updatedAt: "2026-12-13T12:42:08.221Z",
  });
  assert.equal(stored.partsShop.url, DEFAULT_PARTS_SHOP_URL);
  assert.match(DEFAULT_PARTS_SHOP_URL, /^https:\/\/shop\.euras\.com\//);

  // Eine selbst gewählte andere Adresse bleibt unangetastet
  const custom = normalizePartnersConfig({
    partsShop: { enabled: true, name: "Anderer Shop", url: "https://shop.example.de/", note: "" },
    partners: [],
  });
  assert.equal(custom.partsShop.url, "https://shop.example.de/");
});
