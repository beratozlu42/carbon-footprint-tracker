import assert from "node:assert/strict";
import test from "node:test";
import {
  getPreviousPeriodChangePct,
  splitCategoryTrendSegments,
} from "../lib/carbon/stats.ts";

test("category trend segments preserve recorded zeroes and split around missing data", () => {
  assert.deepEqual(
    splitCategoryTrendSegments([4, null, 0, 2, null, 3]),
    [
      [{ index: 0, value: 4 }],
      [{ index: 2, value: 0 }, { index: 3, value: 2 }],
      [{ index: 5, value: 3 }],
    ],
  );
});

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
