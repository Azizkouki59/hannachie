import { test } from "node:test";
import assert from "node:assert/strict";
import { getNewYearPhase, msUntilNextMidnight } from "./newYear.ts";

const at = (y: number, m: number, d: number, h = 12, min = 0) => new Date(y, m - 1, d, h, min);

test("no effect outside the turn of the year", () => {
  assert.equal(getNewYearPhase(at(2026, 12, 25, 23, 59)), null);
  assert.equal(getNewYearPhase(at(2027, 1, 7, 0, 0)), null);
  assert.equal(getNewYearPhase(at(2027, 6, 15)), null);
  assert.equal(getNewYearPhase(at(2026, 11, 30)), null);
});

test("countdown from 26 December to New Year's Eve names the coming year", () => {
  assert.deepEqual(getNewYearPhase(at(2026, 12, 26, 0, 0)), {
    phase: "countdown",
    year: 2027,
    greeting: "Guten Rutsch ins Jahr 2027!",
  });
  assert.equal(getNewYearPhase(at(2026, 12, 31, 23, 59))?.phase, "countdown");
  assert.equal(getNewYearPhase(at(2026, 12, 31, 23, 59))?.year, 2027);
});

test("celebration from 1 to 6 January names the current year", () => {
  assert.deepEqual(getNewYearPhase(at(2027, 1, 1, 0, 0)), {
    phase: "celebrate",
    year: 2027,
    greeting: "Frohes neues Jahr 2027!",
  });
  assert.equal(getNewYearPhase(at(2027, 1, 6, 23, 59))?.phase, "celebrate");
});

test("time until midnight", () => {
  assert.equal(msUntilNextMidnight(at(2026, 12, 31, 23, 59)), 60_000);
  assert.equal(msUntilNextMidnight(at(2026, 12, 31, 0, 0)), 24 * 3600_000);
  assert.equal(msUntilNextMidnight(new Date(2026, 11, 31, 23, 59, 59, 900)), 1000);
});
