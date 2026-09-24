import type { CalculatorCategoryDefinition, CalculatorValues } from "./types";

export const CALCULATOR_CATEGORIES: CalculatorCategoryDefinition[] = [
  {
    id: "transport",
    label: "Transport",
    description: "Total distance travelled by car or public transport.",
    unit: "km per week",
    factor: 0.17,
    hint: "Average reference: about 150 km per person each week.",
  },
  {
    id: "energy",
    label: "Home energy",
    description: "Electricity and heating used by everyone in your home.",
    unit: "kWh per week",
    factor: 0.276,
    hint: "Solo-home reference: about 69 kWh weekly, based on 300 kWh monthly.",
  },
  {
    id: "food",
    label: "Food",
    description: "Approximate kilograms of food bought or consumed.",
    unit: "kg per week",
    factor: 3,
    hint: "Average reference: about 7 kg per person each week.",
  },
  {
    id: "travel",
    label: "Flights",
    description: "Flight distance averaged across the year.",
    unit: "km per week",
    factor: 0.225,
    hint: "Use 0 if you did not fly; average your yearly flight distance across 52 weeks.",
  },
  {
    id: "shopping",
    label: "Shopping",
    description: "Approximate weekly spend on new goods and services.",
    unit: "EUR per week",
    factor: 0.54,
    hint: "Average reference: about EUR 50 per person each week.",
  },
];

export const INITIAL_CALCULATOR_VALUES: CalculatorValues = {
  transport: 0,
  energy: 0,
  food: 0,
  travel: 0,
  shopping: 0,
};
