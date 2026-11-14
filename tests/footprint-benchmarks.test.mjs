import assert from "node:assert/strict";
import test from "node:test";
import { getFootprintBenchmark } from "../lib/carbon/footprint-benchmarks.ts";

test("uses the England-specific benchmark and converts annual emissions to weekly", () => {
  const benchmark = getFootprintBenchmark("England");

  assert.equal(benchmark.location, "England");
  assert.equal(benchmark.basis, "country");
  assert.equal(benchmark.referenceYear, 2022);
  assert.ok(Math.abs(benchmark.annualKgCo2ePerCapita - 10635.951) < 1e-9);
  assert.ok(Math.abs(benchmark.weeklyKgCo2ePerCapita - 10635.951 / 52) < 1e-9);
  assert.match(benchmark.source.label, /England/);
});

test("resolves country aliases to their country-specific benchmark", () => {
  const benchmark = getFootprintBenchmark("United States");

  assert.equal(benchmark.location, "United States");
  assert.equal(benchmark.basis, "country");
  assert.equal(benchmark.annualKgCo2ePerCapita, 20006.25);
});

test("uses the global benchmark when country is missing or unsupported", () => {
  const missingCountry = getFootprintBenchmark(null);
  const unsupportedCountry = getFootprintBenchmark("Atlantis");

  assert.equal(missingCountry.basis, "global");
  assert.equal(missingCountry.fallbackReason, "missing_country");
  assert.equal(unsupportedCountry.basis, "global");
  assert.equal(unsupportedCountry.fallbackReason, "unsupported_country");
  assert.equal(unsupportedCountry.weeklyKgCo2ePerCapita, missingCountry.weeklyKgCo2ePerCapita);
});
