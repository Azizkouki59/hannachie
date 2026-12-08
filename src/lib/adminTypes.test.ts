import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeWorkflowStatus,
  stripMockTickets,
  type AdminRepairTicket,
} from "./adminTypes.ts";

const t = (id: string, phone: string, status = "new") =>
  ({ id, phone, status }) as unknown as AdminRepairTicket;

test("test/sample tickets are hidden, real ones stay", () => {
  const out = stripMockTickets([
    t("HN-4918", "0541 99999"),
    t("HN-5001", "0170 1234567"),
    t("HN-5002", "+49 170 1234567"),
    t("HN-5003", "0170 3493494", "parts_ordered"),
  ]);
  assert.deepEqual(out.map((x) => x.id), ["HN-5003"]);
  assert.equal(out[0].status, "parts_ordered");
});

test("normalizeWorkflowStatus maps legacy and workflow states cleanly", () => {
  assert.equal(normalizeWorkflowStatus("new"), "new");
  assert.equal(normalizeWorkflowStatus("parts_ordered"), "parts_ordered");
  assert.equal(normalizeWorkflowStatus("scheduled"), "in_progress");
  assert.equal(normalizeWorkflowStatus("in_progress"), "in_progress");
  assert.equal(normalizeWorkflowStatus("cancelled"), "completed");
  assert.equal(normalizeWorkflowStatus("completed"), "completed");
});
