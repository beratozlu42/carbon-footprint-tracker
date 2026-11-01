import assert from "node:assert/strict";
import test from "node:test";
import { calculateEmission } from "../lib/carbon/calculateEmission.ts";

const factors = [
  {
    id: 1,
    category: "transport",
    name: "Bus",
    unit: "km",
    factorKgCo2e: 0.089,
    source: "Documented source",
  },
  {
    id: 2,
    category: "food",
    name: "Chicken",
    unit: "kg",
    factorKgCo2e: 5.7,
    source: "Documented source",
  },
];

test("calculates deterministic emissions from quantities and compatible factors", () => {
  const result = calculateEmission(
    {
      transport: { factorId: 1, quantity: 8 },
      food: { factorId: 2, quantity: 0.2 },
    },
    factors,
  );

  assert.ok(Math.abs(result.activities[0].emissions - 0.712) < 1e-12);
  assert.ok(Math.abs(result.activities[1].emissions - 1.14) < 1e-12);
  assert.ok(Math.abs(result.total - 1.852) < 1e-12);
});

test("rejects a selected factor from another category", () => {
  assert.throws(
    () => calculateEmission({ transport: { factorId: 2, quantity: 1 } }, factors),
    /not compatible/,
  );
});

test("rejects an unavailable factor rather than silently dropping the activity", () => {
  assert.throws(
    () => calculateEmission({ transport: { factorId: 99, quantity: 1 } }, factors),
    /unavailable/,
  );
});

test("rejects invalid quantities", () => {
  assert.throws(
    () => calculateEmission({ transport: { factorId: 1, quantity: -1 } }, factors),
    /non-negative quantity/,
  );
});
