import { test } from "node:test";
import assert from "node:assert/strict";
import { stripMockTickets, type AdminRepairTicket } from "./adminTypes.ts";

const t = (id: string, phone: string) => ({ id, phone, status: "new" }) as unknown as AdminRepairTicket;

test("test/sample tickets are hidden, real ones stay", () => {
  const out = stripMockTickets([t("HN-4918", "0541 99999"), t("HN-5001", "0170 1234567"), t("HN-5002", "+49 170 1234567"), t("HN-5003", "0170 3493494")]);
  assert.deepEqual(out.map((x) => x.id), ["HN-5003"]);
});
