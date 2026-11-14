import benchmarkData from "./footprint-benchmarks-2022.json" with { type: "json" };

type BenchmarkSource = {
  label: string;
  url: string;
};

export type FootprintBenchmark = {
  location: string;
  basis: "country" | "global";
  annualKgCo2ePerCapita: number;
  weeklyKgCo2ePerCapita: number;
  referenceYear: number;
  source: BenchmarkSource;
  fallbackReason: "missing_country" | "unsupported_country" | null;
  globalPopulationCoverage?: number;
  globalCountriesIncluded?: number;
};

const englandBenchmark = {
  annualTonnesPerCapita: 10.635951,
  source: {
    label: "UK Government, England's carbon footprint",
    url: "https://www.gov.uk/government/statistics/uks-carbon-footprint/carbon-footprint-for-the-uk-and-england-to-2023",
  },
};

const countryAliases: Record<string, { country: string; label: string }> = {
  britain: { country: "UK", label: "United Kingdom" },
  "cote d'ivoire": { country: "Cote dIvoire", label: "Côte d’Ivoire" },
  england: { country: "England", label: "England" },
  eswatini: { country: "Swaziland", label: "Eswatini" },
  "great britain": { country: "UK", label: "United Kingdom" },
  "korea, south": { country: "South Korea", label: "South Korea" },
  "north macedonia": { country: "TFYR Macedonia", label: "North Macedonia" },
  "republic of ireland": { country: "Ireland", label: "Ireland" },
  "south korea": { country: "South Korea", label: "South Korea" },
  "united arab emirates": { country: "UAE", label: "United Arab Emirates" },
  "united kingdom": { country: "UK", label: "United Kingdom" },
  "united states": { country: "USA", label: "United States" },
  "united states of america": { country: "USA", label: "United States" },
  usa: { country: "USA", label: "United States" },
  uk: { country: "UK", label: "United Kingdom" },
};

const countryByNormalizedName = new Map(
  Object.keys(benchmarkData.countryAverages).map((country) => [country.toLowerCase(), country]),
);
const countryAverages: Record<string, number> = benchmarkData.countryAverages;

function createBenchmark({
  location,
  basis,
  annualTonnesPerCapita,
  source,
  fallbackReason,
  globalPopulationCoverage,
  globalCountriesIncluded,
}: {
  location: string;
  basis: FootprintBenchmark["basis"];
  annualTonnesPerCapita: number;
  source: BenchmarkSource;
  fallbackReason: FootprintBenchmark["fallbackReason"];
  globalPopulationCoverage?: number;
  globalCountriesIncluded?: number;
}): FootprintBenchmark {
  const annualKgCo2ePerCapita = annualTonnesPerCapita * 1000;
  return {
    location,
    basis,
    annualKgCo2ePerCapita,
    weeklyKgCo2ePerCapita: annualKgCo2ePerCapita / 52,
    referenceYear: benchmarkData.referenceYear,
    source,
    fallbackReason,
    globalPopulationCoverage,
    globalCountriesIncluded,
  };
}

function getGlobalBenchmark(
  fallbackReason: FootprintBenchmark["fallbackReason"],
): FootprintBenchmark {
  return createBenchmark({
    location: "Global",
    basis: "global",
    annualTonnesPerCapita: benchmarkData.globalWeightedMean,
    source: {
      label: benchmarkData.source,
      url: benchmarkData.sourceUrl,
    },
    fallbackReason,
    globalPopulationCoverage: benchmarkData.globalPopulationCoverage,
    globalCountriesIncluded: benchmarkData.globalCountriesIncluded,
  });
}

export function getFootprintBenchmark(country: string | null | undefined): FootprintBenchmark {
  const normalizedCountry = country?.trim().toLowerCase();
  if (!normalizedCountry) return getGlobalBenchmark("missing_country");

  const alias = countryAliases[normalizedCountry];
  if (alias?.country === "England") {
    return createBenchmark({
      location: alias.label,
      basis: "country",
      annualTonnesPerCapita: englandBenchmark.annualTonnesPerCapita,
      source: englandBenchmark.source,
      fallbackReason: null,
    });
  }

  const matchedCountry = alias?.country ?? countryByNormalizedName.get(normalizedCountry);
  const annualTonnesPerCapita = matchedCountry ? countryAverages[matchedCountry] : undefined;
  if (!matchedCountry || !annualTonnesPerCapita || annualTonnesPerCapita <= 0) {
    return getGlobalBenchmark("unsupported_country");
  }

  return createBenchmark({
    location: alias?.label ?? matchedCountry,
    basis: "country",
    annualTonnesPerCapita,
    source: {
      label: benchmarkData.source,
      url: benchmarkData.sourceUrl,
    },
    fallbackReason: null,
  });
}
