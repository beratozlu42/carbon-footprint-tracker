import assert from "node:assert/strict";
import test from "node:test";
import { z } from "zod";
import {
  ActivityExtractionRequestSchema,
  ActivityExtractionResponseSchema,
  MAX_ACTIVITY_DESCRIPTION_LENGTH,
  resolveExtractedActivities,
} from "../lib/ai/activity-extraction.ts";
import { canConfirmReviewActivities } from "../lib/ai/activity-review.ts";
import { consumeRateLimit } from "../lib/ai/rate-limit.ts";

const factors = [
  { id: 1, category: "transport", name: "Bus", unit: "km" },
  { id: 2, category: "food", name: "Beef (herd)", unit: "kg" },
  { id: 3, category: "energy", name: "Electricity (EU mix)", unit: "kWh" },
];

test("validates structured activity output and rejects invented calculation fields", () => {
  const valid = ActivityExtractionResponseSchema.safeParse({
    activities: [
      {
        category: "transport",
        activityType: "Bus",
        quantity: 8,
        unit: "km",
        additionalDetails: "",
        clarificationQuestion: null,
      },
    ],
  });
  assert.equal(valid.success, true);
  const jsonSchema = z.toJSONSchema(ActivityExtractionResponseSchema);
  assert.equal(jsonSchema.type, "object");
  assert.equal(jsonSchema.additionalProperties, false);
  assert.deepEqual(jsonSchema.required, ["activities"]);

  const invalid = ActivityExtractionResponseSchema.safeParse({
    activities: [
      {
        category: "transport",
        activityType: "Bus",
        quantity: 8,
        unit: "km",
        additionalDetails: "",
        clarificationQuestion: null,
        emissions: 0.712,
      },
    ],
  });
  assert.equal(invalid.success, false);
});

test("requires explicit Google-processing acknowledgement and bounds raw input size", () => {
  assert.equal(
    ActivityExtractionRequestSchema.safeParse({
      description: "Bus 8 km",
      acknowledgedGoogleProcessing: true,
    }).success,
    true,
  );
  assert.equal(
    ActivityExtractionRequestSchema.safeParse({
      description: "Bus 8 km",
      acknowledgedGoogleProcessing: false,
    }).success,
    false,
  );
  assert.equal(
    ActivityExtractionRequestSchema.safeParse({
      description: " ".repeat(MAX_ACTIVITY_DESCRIPTION_LENGTH + 1),
      acknowledgedGoogleProcessing: true,
    }).success,
    false,
  );
});

test("resolves exact catalog activities and same-unit spelling aliases only", () => {
  const [bus] = resolveExtractedActivities(
    [{
      category: "transport",
      activityType: "bus",
      quantity: 8,
      unit: "kilometers",
      additionalDetails: "",
      clarificationQuestion: null,
    }],
    factors,
  );
  assert.equal(bus.factorId, 1);
  assert.equal(bus.resolutionMessage, null);
});

test("flags portions, duration, unsupported activities, and unclear quantities", () => {
  const results = resolveExtractedActivities(
    [
      {
        category: "food",
        activityType: "Beef (herd)",
        quantity: 2,
        unit: "burgers",
        additionalDetails: "",
        clarificationQuestion: "How many kilograms of beef?",
      },
      {
        category: "energy",
        activityType: "Electricity (EU mix)",
        quantity: 2,
        unit: "hours",
        additionalDetails: "",
        clarificationQuestion: "Can you provide energy use in kWh?",
      },
      {
        category: "shopping",
        activityType: "Second-hand clothing",
        quantity: 1,
        unit: "item",
        additionalDetails: "",
        clarificationQuestion: "No supported factor was found.",
      },
      {
        category: "transport",
        activityType: "Bus",
        quantity: null,
        unit: "km",
        additionalDetails: "",
        clarificationQuestion: "How far did you travel?",
      },
    ],
    factors,
  );

  assert.equal(results[0].factorId, 2);
  assert.match(results[0].resolutionMessage, /no conversion/i);
  assert.equal(results[1].factorId, 3);
  assert.match(results[1].resolutionMessage, /no conversion/i);
  assert.equal(results[2].factorId, null);
  assert.match(results[2].resolutionMessage, /does not exactly match/i);
  assert.equal(results[3].factorId, 1);
  assert.match(results[3].resolutionMessage, /enter a quantity/i);
});

test("applies independent per-user limits and resets expired windows", () => {
  const store = new Map();
  assert.deepEqual(consumeRateLimit(store, "user-a", 1_000, 2, 60_000), {
    allowed: true,
    retryAfterSeconds: 0,
  });
  assert.equal(consumeRateLimit(store, "user-a", 2_000, 2, 60_000).allowed, true);
  assert.deepEqual(consumeRateLimit(store, "user-a", 3_000, 2, 60_000), {
    allowed: false,
    retryAfterSeconds: 58,
  });
  assert.equal(consumeRateLimit(store, "user-b", 3_000, 2, 60_000).allowed, true);
  assert.equal(consumeRateLimit(store, "user-a", 61_000, 2, 60_000).allowed, true);
});

test("requires every suggestion to have a supported factor and valid edited quantity before confirmation", () => {
  const supportedFactors = [
    { id: 1, category: "transport" },
    { id: 2, category: "food" },
  ];
  const ready = [
    { category: "transport", selectedFactorId: "1", quantityInput: "8" },
    { category: "food", selectedFactorId: "2", quantityInput: "0.25" },
  ];

  assert.equal(canConfirmReviewActivities(ready, supportedFactors), true);
  assert.equal(
    canConfirmReviewActivities(
      [...ready, { category: "energy", selectedFactorId: "", quantityInput: "" }],
      supportedFactors,
    ),
    false,
  );
  assert.equal(
    canConfirmReviewActivities(
      [{ category: "transport", selectedFactorId: "1", quantityInput: "100000000" }],
      supportedFactors,
    ),
    false,
  );
  assert.equal(canConfirmReviewActivities([], supportedFactors), false);
});
