import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCustomerMail, buildOwnerMail, sendInquiryMails, type InquiryMailData } from "./inquiryMail.ts";

const sample: InquiryMailData = {
  referenceId: "HN-1234",
  name: "Max <b>Muster</b>",
  phone: "0541 123456",
  email: "max@example.org",
  problem: "Waschmaschine pumpt nicht ab",
  device: "Waschmaschine",
  brand: "Bosch",
  visitType: "workshop",
  zip: "",
  streetAddress: "",
  callbackTime: "Vormittags",
};

test("owner mail escapes HTML and contains the reference", () => {
  const mail = buildOwnerMail(sample);
  assert.match(mail.subject, /HN-1234/);
  assert.ok(!mail.html.includes("<b>Muster</b>"));
  assert.ok(mail.html.includes("&lt;b&gt;Muster&lt;/b&gt;"));
});

test("customer mail contains the reference", () => {
  assert.match(buildCustomerMail(sample).html, /HN-1234/);
});

test("sends nothing without RESEND_API_KEY", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = (async () => {
    calls++;
    return new Response("{}");
  }) as typeof fetch;
  try {
    await sendInquiryMails({}, sample);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = original;
  }
});

test("sends owner and customer mail when configured", async () => {
  const original = globalThis.fetch;
  const bodies: Array<Record<string, unknown>> = [];
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    bodies.push(JSON.parse(String(init?.body)));
    return new Response("{}", { status: 200 });
  }) as typeof fetch;
  try {
    await sendInquiryMails({ RESEND_API_KEY: "re_test", NOTIFY_EMAIL: "owner@example.org" }, sample);
    assert.equal(bodies.length, 2);
    assert.deepEqual(bodies[0].to, ["owner@example.org"]);
    assert.deepEqual(bodies[1].to, ["max@example.org"]);
  } finally {
    globalThis.fetch = original;
  }
});
