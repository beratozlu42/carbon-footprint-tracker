import assert from "node:assert/strict";
import test from "node:test";
import { getPreviousPeriodChangePct } from "../lib/carbon/stats.ts";

test("compares adjacent weeks only when both have complete daily coverage", () => {
  assert.equal(
    getPreviousPeriodChangePct([
      { totalKgCo2e: 100, trackedDays: 7, usedWeeklyLegacy: false },
      { totalKgCo2e: 80, trackedDays: 7, usedWeeklyLegacy: false },
    ]),
    -20,
  );
});

test("does not compare a partial current or previous week", () => {
  assert.equal(
    getPreviousPeriodChangePct([
      { totalKgCo2e: 100, trackedDays: 7, usedWeeklyLegacy: false },
      { totalKgCo2e: 80, trackedDays: 4, usedWeeklyLegacy: false },
    ]),
    null,
  );
  assert.equal(
    getPreviousPeriodChangePct([
      { totalKgCo2e: 100, trackedDays: 3, usedWeeklyLegacy: false },
      { totalKgCo2e: 80, trackedDays: 7, usedWeeklyLegacy: false },
    ]),
    null,
  );
});

test("allows legacy weekly estimates as complete periods", () => {
  assert.equal(
    getPreviousPeriodChangePct([
      { totalKgCo2e: 100, trackedDays: 1, usedWeeklyLegacy: true },
      { totalKgCo2e: 110, trackedDays: 1, usedWeeklyLegacy: true },
    ]),
    10,
  );
});

test("does not compare when the previous period has no positive total", () => {
  assert.equal(
    getPreviousPeriodChangePct([
      { totalKgCo2e: 0, trackedDays: 7, usedWeeklyLegacy: false },
      { totalKgCo2e: 20, trackedDays: 7, usedWeeklyLegacy: false },
    ]),
    null,
  );
});
