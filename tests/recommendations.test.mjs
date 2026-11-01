import assert from "node:assert/strict";
import test from "node:test";
import { chooseCategoryRecommendation } from "../lib/carbon/recommendations.ts";

test("prefers a recorded category selected as a focus area", () => {
  assert.deepEqual(
    chooseCategoryRecommendation(
      { transport: 4, food: 12 },
      ["transport"],
      "detailed",
    ),
    {
      category: "transport",
      amount: 4,
      style: "detailed",
      isFocusCategory: true,
    },
  );
});

test("uses the largest recorded category when no focus area has activity", () => {
  assert.deepEqual(
    chooseCategoryRecommendation(
      { transport: 4, food: 12 },
      ["energy"],
      null,
    ),
    {
      category: "food",
      amount: 12,
      style: "quick_tips",
      isFocusCategory: false,
    },
  );
});

test("respects the no-recommendations preference and ignores empty categories", () => {
  assert.equal(chooseCategoryRecommendation({ food: 12 }, [], "none"), null);
  assert.equal(chooseCategoryRecommendation({ food: 0 }, [], "quick_tips"), null);
});
