import assert from "node:assert/strict";
import test from "node:test";
import { habitOccursOnDate } from "../lib/carbon/habits.ts";

test("daily, weekday, weekend, weekly, and custom schedules use ISO weekdays", () => {
  assert.equal(habitOccursOnDate("daily", null, "2026-10-30"), true);
  assert.equal(habitOccursOnDate("weekdays", null, "2026-10-30"), true);
  assert.equal(habitOccursOnDate("weekends", null, "2026-10-30"), false);
  assert.equal(habitOccursOnDate("weekly", [5], "2026-10-30"), true);
  assert.equal(habitOccursOnDate("custom", [1, 3], "2026-10-30"), false);
  assert.equal(habitOccursOnDate("custom", [1, 3], "2026-10-28"), true);
});

test("invalid calendar dates never schedule a habit", () => {
  assert.equal(habitOccursOnDate("daily", null, "2026-02-30"), false);
});
