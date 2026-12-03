import assert from "node:assert/strict";
import test from "node:test";
import { getRecommendations } from "./recommendations.ts";

const today = "2026-12-02";

function createInput(overrides = {}) {
  return {
    categoryTotals: {},
    activityEmissionsByCategory: {},
    manualActivities: [],
    habits: [],
    focusCategories: [],
    style: "quick_tips",
    today,
    ...overrides,
  };
}

function manualActivity(label, overrides = {}) {
  return {
    category: "transport",
    label,
    logDate: today,
    habitId: null,
    notes: null,
    ...overrides,
  };
}

test("returns no emission recommendation without positive activity evidence", () => {
  assert.deepEqual(getRecommendations(createInput()), []);
  assert.deepEqual(
    getRecommendations(
      createInput({
        categoryTotals: { transport: 0 },
        activityEmissionsByCategory: { transport: { "Car (petrol)": 0 } },
      }),
    ),
    [],
  );
});

test("recommends a car action from the top activity in the top category", () => {
  const [recommendation] = getRecommendations(
    createInput({
      categoryTotals: { transport: 45, food: 25 },
      activityEmissionsByCategory: {
        transport: { "Car (petrol)": 32, Bus: 8 },
      },
    }),
  );

  assert.equal(recommendation.id, "reduce-car-trip");
  assert.equal(recommendation.relatedActivityType, "Car (petrol)");
  assert.match(recommendation.reason, /largest recorded activity/);
});

test("recommends beef, energy, and shopping actions only when their category leads", () => {
  const beef = getRecommendations(
    createInput({
      categoryTotals: { food: 25, transport: 20 },
      activityEmissionsByCategory: { food: { "Beef (herd)": 15, Pork: 5 } },
    }),
  );
  const energy = getRecommendations(
    createInput({
      categoryTotals: { energy: 30, transport: 20 },
      activityEmissionsByCategory: { energy: { "Electricity (EU mix)": 18 } },
    }),
  );
  const shopping = getRecommendations(
    createInput({
      categoryTotals: { shopping: 30, transport: 20 },
      activityEmissionsByCategory: { shopping: { "Clothing & footwear": 18 } },
    }),
  );

  assert.equal(beef[0].id, "replace-beef-meal");
  assert.equal(energy[0].id, "review-home-energy");
  assert.equal(shopping[0].id, "review-shopping");
});

test("uses a focused category only to break an equal-emissions tie", () => {
  const focusedTie = getRecommendations(
    createInput({
      categoryTotals: { transport: 45, food: 45 },
      activityEmissionsByCategory: {
        transport: { Bus: 30 },
        food: { "Beef (herd)": 30 },
      },
      focusCategories: ["food"],
    }),
  );
  const higherEmissionsWin = getRecommendations(
    createInput({
      categoryTotals: { transport: 46, food: 45 },
      activityEmissionsByCategory: {
        transport: { "Car (petrol)": 31 },
        food: { "Beef (herd)": 30 },
      },
      focusCategories: ["food"],
    }),
  );

  assert.equal(focusedTie[0].id, "replace-beef-meal");
  assert.equal(higherEmissionsWin[0].id, "reduce-car-trip");
});

test("suggests a routine after three recent manual entries, but not before", () => {
  const twoEntries = [
    manualActivity("Bus", { logDate: "2026-12-01" }),
    manualActivity("Bus", { logDate: "2026-11-30" }),
  ];
  const threeEntries = [
    ...twoEntries,
    manualActivity("Bus", { logDate: "2026-11-29" }),
  ];

  assert.equal(
    getRecommendations(createInput({ manualActivities: twoEntries })).length,
    0,
  );
  const [recommendation] = getRecommendations(
    createInput({ manualActivities: threeEntries }),
  );
  assert.equal(recommendation.id, "create-habit-transport-bus");
  assert.match(recommendation.reason, /3 times in the last 30 days/);
});

test("ignores check-ins and activities already covered by an active routine", () => {
  const activities = [
    manualActivity("Bus", { notes: "Weekly check-in: Bus" }),
    manualActivity("Train", { habitId: "habit-1" }),
    ...Array.from({ length: 3 }, () => manualActivity("Walking")),
    ...Array.from({ length: 3 }, () => manualActivity("Bus")),
  ];
  const recommendations = getRecommendations(
    createInput({
      manualActivities: activities,
      habits: [
        {
          category: "transport",
          label: "Bus",
          factorName: null,
          effectiveFrom: "2026-01-01",
          effectiveTo: null,
        },
      ],
    }),
  );

  assert.equal(recommendations.length, 1);
  assert.equal(recommendations[0].relatedActivityType, "Walking");
});

test("uses an inclusive 30-day window and does not treat an expired routine as active", () => {
  const activities = [
    manualActivity("Bus", { logDate: "2026-11-02" }),
    manualActivity("Bus", { logDate: "2026-11-03" }),
    manualActivity("Bus", { logDate: "2026-11-04" }),
  ];
  const input = {
    manualActivities: activities,
    habits: [
      {
        category: "transport",
        label: "Bus",
        factorName: null,
        effectiveFrom: "2026-01-01",
        effectiveTo: "2026-11-30",
      },
    ],
  };

  assert.equal(getRecommendations(createInput(input)).length, 0);
  const [recommendation] = getRecommendations(
    createInput({
      ...input,
      manualActivities: [...activities, manualActivity("Bus", { logDate: today })],
    }),
  );
  assert.equal(recommendation.id, "create-habit-transport-bus");
});

test("combines several repeated activities into one routine suggestion", () => {
  const recommendations = getRecommendations(
    createInput({
      manualActivities: [
        ...Array.from({ length: 3 }, () => manualActivity("Bus")),
        ...Array.from(
          { length: 3 },
          () => manualActivity("Beef (herd)", { category: "food" }),
        ),
      ],
    }),
  );

  assert.equal(recommendations.length, 1);
  assert.equal(recommendations[0].id, "set-up-recurring-habits");
  assert.match(recommendations[0].reason, /Bus, Beef \(herd\)/);
});

test("suppresses recommendations when opted out and remains deterministic within the cap", () => {
  const input = createInput({
    categoryTotals: { transport: 45 },
    activityEmissionsByCategory: { transport: { "Car (petrol)": 32 } },
    manualActivities: [
      ...Array.from({ length: 3 }, () => manualActivity("Bus")),
      ...Array.from({ length: 3 }, () => manualActivity("Train")),
    ],
  });

  assert.deepEqual(getRecommendations({ ...input, style: "none" }), []);
  const first = getRecommendations(input);
  const second = getRecommendations(input);
  assert.deepEqual(first, second);
  assert.ok(first.length <= 3);
  assert.equal(first[0].id, "reduce-car-trip");

  assert.match(
    getRecommendations({ ...input, style: "weekly_challenges" })[0].description,
    /^This week's challenge:/,
  );
  assert.match(
    getRecommendations({ ...input, style: "detailed" })[0].description,
    /not a guaranteed reduction/,
  );
});
