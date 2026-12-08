import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseStoredAppliances,
  sanitizeApplianceFields,
  toPublicAppliances,
  type ApplianceItem,
} from "./appliances.ts";
import { handleAppliancesRequest, type AppliancesStore } from "../server/appliancesApi.ts";

function makeMemoryStore(): AppliancesStore {
  let items: ApplianceItem[] = [];
  const images = new Map<string, string>();
  return {
    writable: true,
    async getAppliances() {
      return items;
    },
    async putAppliances(next) {
      items = next;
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

test("sanitizeApplianceFields enforces legal wording and parses German prices", () => {
  assert.equal(sanitizeApplianceFields({ title: "X" }).ok, false);
  assert.equal(
    sanitizeApplianceFields({ title: "Miele Waschmaschine", description: "Vom Meister geprüft" }).ok,
    false
  );
  assert.equal(
    sanitizeApplianceFields({ title: "Bosch Trockner", description: "Reparatur inklusive" }).ok,
    false
  );

  const ok = sanitizeApplianceFields({
    title: "Miele W1 Waschmaschine 8 kg",
    brand: "Miele",
    category: "Waschmaschine",
    condition: "gebraucht",
    warrantyMonths: 12,
    price: "349,00",
    status: "verfuegbar",
  });
  assert.ok(ok.ok);
  assert.equal(ok.fields.priceCents, 34900);
  assert.equal(ok.fields.warrantyMonths, 12);
});

test("toPublicAppliances hides sold items and keeps available/reserved", () => {
  const stored = parseStoredAppliances([
    {
      id: "g-test-1",
      title: "Miele W1",
      brand: "Miele",
      status: "verfuegbar",
      createdAt: "2026-12-01T10:00:00Z",
    },
    {
      id: "g-test-2",
      title: "Bosch Serie 6",
      brand: "Bosch",
      status: "verkauft",
      createdAt: "2026-12-02T10:00:00Z",
    },
    {
      id: "g-test-3",
      title: "Siemens iQ500",
      brand: "Siemens",
      status: "reserviert",
      createdAt: "2026-12-03T10:00:00Z",
    },
  ]);

  const pub = toPublicAppliances(stored);
  assert.deepEqual(
    pub.map((x) => x.id),
    ["g-test-3", "g-test-1"]
  );
});

test("appliances API lifecycle: create, mark sold (hides publicly), delete", async () => {
  const store = makeMemoryStore();
  const call = async (method: string, pathname: string, body?: Record<string, unknown>, admin = true) => {
    const res = await handleAppliancesRequest({
      method,
      pathname,
      store,
      isAdmin: () => admin,
      readBody: async () => body ?? null,
    });
    if (!res || res.kind !== "json") throw new Error("Expected JSON result");
    return res;
  };

  const unauth = await call("GET", "/api/admin/appliances", undefined, false);
  assert.equal(unauth.status, 401);

  const created = await call("POST", "/api/admin/appliances", {
    title: "Bosch Serie 6 Waschmaschine",
    brand: "Bosch",
    category: "Waschmaschine",
    price: "299",
    warrantyMonths: 12,
    status: "verfuegbar",
  });
  assert.equal(created.status, 201);
  const id = (created.body as { appliance: ApplianceItem }).appliance.id;

  const pub1 = await call("GET", "/api/appliances", undefined, false);
  assert.equal((pub1.body as { appliances: ApplianceItem[] }).appliances.length, 1);

  const sold = await call("PATCH", `/api/admin/appliances/${id}`, { status: "verkauft" });
  assert.equal(sold.status, 200);

  const pub2 = await call("GET", "/api/appliances", undefined, false);
  assert.equal((pub2.body as { appliances: ApplianceItem[] }).appliances.length, 0);

  const del = await call("DELETE", `/api/admin/appliances/${id}`);
  assert.equal(del.status, 200);
});
