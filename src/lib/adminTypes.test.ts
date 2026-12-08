import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildSingleGrossInvoiceItems,
  computePipelineStats,
  normalizeWorkflowStatus,
  sortPipelineTickets,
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

test("computePipelineStats and sortPipelineTickets prioritize open and urgent deals", () => {
  const today = "2026-12-08";
  const tickets = [
    {
      id: "HN-1001",
      createdAt: "2026-12-08T10:00:00Z",
      status: "completed",
      urgency: "normal",
      scheduledDate: "",
      invoiceItems: buildSingleGrossInvoiceItems(119, "Gerät"),
    },
    {
      id: "HN-1002",
      createdAt: "2026-12-08T08:00:00Z",
      status: "new",
      urgency: "normal",
      scheduledDate: "",
      invoiceItems: [],
    },
    {
      id: "HN-1003",
      createdAt: "2026-12-08T07:00:00Z",
      status: "parts_ordered",
      urgency: "express",
      scheduledDate: "",
      invoiceItems: buildSingleGrossInvoiceItems(50, "Pumpe"),
    },
    {
      id: "HN-1004",
      createdAt: "2026-12-08T09:00:00Z",
      status: "in_progress",
      urgency: "normal",
      scheduledDate: today,
      invoiceItems: [],
    },
  ] as unknown as AdminRepairTicket[];

  const stats = computePipelineStats(tickets, today);
  assert.equal(stats.all, 4);
  assert.equal(stats.open, 3);
  assert.equal(stats.new, 1);
  assert.equal(stats.parts_ordered, 1);
  assert.equal(stats.in_progress, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.todayScheduled, 1);
  assert.equal(stats.completedGrossTotal, 119);
  assert.equal(stats.openGrossTotal, 50);

  const prioritized = sortPipelineTickets(tickets, "priority", today);
  assert.deepEqual(
    prioritized.map((x) => x.id),
    ["HN-1003", "HN-1004", "HN-1002", "HN-1001"]
  );
});
