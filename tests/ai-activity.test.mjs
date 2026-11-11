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
import { convertMassQuantity } from "../lib/carbon/units.ts";
import { consumeRateLimit } from "../lib/ai/rate-limit.ts";

const factors = [
  { id: 1, category: "transport", name: "Bus", unit: "km" },
  { id: 2, category: "food", name: "Beef (herd)", unit: "kg" },
  { id: 4, category: "food", name: "Chicken / poultry", unit: "kg" },
  { id: 5, category: "food", name: "Pork", unit: "kg" },
  { id: 6, category: "food", name: "Rice", unit: "kg" },
  { id: 7, category: "food", name: "Bread / wheat products", unit: "kg" },
  { id: 8, category: "food", name: "Vegetables (fresh)", unit: "kg" },
  { id: 9, category: "food", name: "Cheese", unit: "kg" },
  { id: 3, category: "energy", name: "Electricity (EU mix)", unit: "kWh" },
];

test("validates structured activity output and rejects invented calculation fields", () => {
  const valid = ActivityExtractionResponseSchema.safeParse({
    activities: [
      {
        category: "transport",
        activityType: "Bus",
        ingredientInferred: false,
        quantity: 8,
        quantityEstimated: false,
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
        ingredientInferred: false,
        quantity: 8,
        quantityEstimated: false,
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
      ingredientInferred: false,
      quantity: 8,
      quantityEstimated: false,
      unit: "kilometers",
      additionalDetails: "",
      clarificationQuestion: null,
    }],
    factors,
  );
  assert.equal(bus.factorId, 1);
  assert.equal(bus.resolutionMessage, null);
});

test("maps common food names to broad catalog factors and converts explicit grams to kilograms", () => {
  const [chicken] = resolveExtractedActivities(
    [{
      category: "food",
      activityType: "Chicken breast",
      ingredientInferred: false,
      quantity: 200,
      quantityEstimated: false,
      unit: "grams",
      additionalDetails: "",
      clarificationQuestion: null,
    }],
    factors,
  );

  assert.equal(chicken.category, "food");
  assert.equal(chicken.factorId, 4);
  assert.equal(chicken.quantity, 0.2);
  assert.equal(chicken.unit, "kg");
  assert.equal(chicken.resolutionMessage, null);
  assert.equal(chicken.factorMappingMessage, "Using the broad Chicken / poultry factor for Chicken breast.");
  assert.deepEqual(chicken.unitConversion, {
    originalQuantity: 200,
    originalUnit: "grams",
    convertedQuantity: 0.2,
    convertedUnit: "kg",
  });

  const [rice] = resolveExtractedActivities(
    [{
      category: null,
      activityType: "Brown rice",
      ingredientInferred: false,
      quantity: 150,
      quantityEstimated: false,
      unit: "g",
      additionalDetails: "",
      clarificationQuestion: null,
    }],
    factors,
  );
  assert.equal(rice.category, "food");
  assert.equal(rice.factorId, 6);
  assert.equal(rice.quantity, 0.15);
});

test("resolves estimated portions and decomposed pizza ingredients to editable supported factors", () => {
  const [beef] = resolveExtractedActivities(
    [{
      category: "food",
      activityType: "Beef",
      ingredientInferred: false,
      quantity: 150,
      quantityEstimated: true,
      unit: "g",
      additionalDetails: "Estimated as one standard serving.",
      clarificationQuestion: null,
    }],
    factors,
  );
  assert.equal(beef.factorId, 2);
  assert.equal(beef.quantity, 0.15);
  assert.equal(beef.quantityEstimated, true);
  assert.equal(beef.resolutionMessage, null);

  const pizza = resolveExtractedActivities(
    [
      {
        category: "food",
        activityType: "Pizza crust",
        ingredientInferred: true,
        quantity: 100,
        quantityEstimated: true,
        unit: "g",
        additionalDetails: "Inferred component of one pizza serving.",
        clarificationQuestion: null,
      },
      {
        category: "food",
        activityType: "Cheese",
        ingredientInferred: true,
        quantity: 60,
        quantityEstimated: true,
        unit: "g",
        additionalDetails: "Inferred component of one pizza serving.",
        clarificationQuestion: null,
      },
      {
        category: "food",
        activityType: "Tomato sauce",
        ingredientInferred: true,
        quantity: 40,
        quantityEstimated: true,
        unit: "g",
        additionalDetails: "Inferred component of one pizza serving.",
        clarificationQuestion: null,
      },
      {
        category: "food",
        activityType: "Pepperoni",
        ingredientInferred: true,
        quantity: 30,
        quantityEstimated: true,
        unit: "g",
        additionalDetails: "Possible topping; verify it was included.",
        clarificationQuestion: null,
      },
    ],
    factors,
  );
  assert.deepEqual(pizza.map(({ factorId, quantity, ingredientInferred, quantityEstimated }) => ({
    factorId,
    quantity,
    ingredientInferred,
    quantityEstimated,
  })), [
    { factorId: 7, quantity: 0.1, ingredientInferred: true, quantityEstimated: true },
    { factorId: 9, quantity: 0.06, ingredientInferred: true, quantityEstimated: true },
    { factorId: 8, quantity: 0.04, ingredientInferred: true, quantityEstimated: true },
    { factorId: 5, quantity: 0.03, ingredientInferred: true, quantityEstimated: true },
  ]);
  assert.ok(pizza.every((activity) => activity.resolutionMessage === null));
});

test("converts mass quantities without changing their physical amount", () => {
  assert.equal(convertMassQuantity(200, "g", "kg"), 0.2);
  assert.equal(convertMassQuantity(0.2, "kg", "g"), 200);
  assert.equal(convertMassQuantity(200, "grams", "kilograms"), 0.2);
  assert.equal(convertMassQuantity(2, "km", "kg"), null);
});

test("flags portions, duration, unsupported activities, and unclear quantities", () => {
  const results = resolveExtractedActivities(
    [
      {
        category: "food",
        activityType: "Beef (herd)",
        ingredientInferred: false,
        quantity: 2,
        quantityEstimated: false,
        unit: "burgers",
        additionalDetails: "",
        clarificationQuestion: "How many kilograms of beef?",
      },
      {
        category: "energy",
        activityType: "Electricity (EU mix)",
        ingredientInferred: false,
        quantity: 2,
        quantityEstimated: false,
        unit: "hours",
        additionalDetails: "",
        clarificationQuestion: "Can you provide energy use in kWh?",
      },
      {
        category: "shopping",
        activityType: "Second-hand clothing",
        ingredientInferred: false,
        quantity: 1,
        quantityEstimated: false,
        unit: "item",
        additionalDetails: "",
        clarificationQuestion: "No supported factor was found.",
      },
      {
        category: "transport",
        activityType: "Bus",
        ingredientInferred: false,
        quantity: null,
        quantityEstimated: false,
        unit: "km",
        additionalDetails: "",
        clarificationQuestion: "How far did you travel?",
      },
      {
        category: "food",
        activityType: "Margherita pizza",
        ingredientInferred: true,
        quantity: 300,
        quantityEstimated: true,
        unit: "g",
        additionalDetails: "",
        clarificationQuestion: "No supported meal factor was found.",
      },
    ],
    factors,
  );

  assert.equal(results[0].factorId, 2);
  assert.match(results[0].resolutionMessage, /no conversion/i);
  assert.equal(results[1].factorId, 3);
  assert.match(results[1].resolutionMessage, /no conversion/i);
  assert.equal(results[2].factorId, null);
  assert.match(results[2].resolutionMessage, /does not match/i);
  assert.equal(results[3].factorId, 1);
  assert.match(results[3].resolutionMessage, /enter a quantity/i);
  assert.equal(results[4].factorId, null);
  assert.match(results[4].resolutionMessage, /does not match/i);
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
