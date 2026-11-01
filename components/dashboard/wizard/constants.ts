import type { WizardChoice, WizardStepId } from "./types";

export type WizardStepDefinition = {
  id: WizardStepId;
  title: string;
  description: string;
  choices?: WizardChoice[];
};

const transportChoices: WizardChoice[] = [
  { id: "walking-cycling", label: "Mostly walking or cycling", description: "You usually get around under your own power.", factorName: "Bicycle", estimatedQuantity: 40 },
  { id: "bus", label: "Mostly bus", description: "The bus is your usual way to get around.", factorName: "Bus", estimatedQuantity: 100 },
  { id: "petrol-car", label: "Petrol car most days", description: "You usually drive a petrol car for your regular trips.", factorName: "Car (petrol)", estimatedQuantity: 150 },
  { id: "electric-car", label: "Electric car most days", description: "You usually drive an electric car for your regular trips.", factorName: "Car (electric)", estimatedQuantity: 150 },
];

const energyChoices: WizardChoice[] = [
  { id: "low-energy-home", label: "Low energy home", description: "A smaller or especially energy-efficient home. The app estimates this from your living pattern.", factorName: "Electricity (EU mix)", estimatedQuantity: 45 },
  { id: "typical-home", label: "Typical home", description: "An average home and everyday energy use. The app estimates this from your living pattern.", factorName: "Electricity (EU mix)", estimatedQuantity: 69 },
  { id: "high-energy-home", label: "High energy home", description: "A larger home or higher everyday energy use. The app estimates this from your living pattern.", factorName: "Electricity (EU mix)", estimatedQuantity: 110 },
];

const foodChoices: WizardChoice[] = [
  { id: "plant-based", label: "Mostly plant-based", description: "Most of your meals are built around vegetables, grains, beans, or other plants.", factorName: "Vegetables (fresh)", estimatedQuantity: 7 },
  { id: "mixed-diet", label: "Mixed diet", description: "You eat a mixture of plant-based foods and meat.", factorName: "Chicken / poultry", estimatedQuantity: 2 },
  { id: "meat-heavy", label: "Meat-heavy", description: "Meat is part of most of your meals.", factorName: "Beef (herd)", estimatedQuantity: 2 },
];

const travelChoices: WizardChoice[] = [
  { id: "no-flights", label: "No flights", description: "You do not usually take flights.", factorName: "Flight (short-haul <1500km economy)", estimatedQuantity: 0 },
  { id: "occasional-flight", label: "Occasional flight", description: "You take a flight now and then, such as for a holiday.", factorName: "Flight (short-haul <1500km economy)", estimatedQuantity: 100 },
  { id: "frequent-flights", label: "Frequent flights", description: "You take flights several times a year or more.", factorName: "Flight (short-haul <1500km economy)", estimatedQuantity: 500 },
];

const shoppingChoices: WizardChoice[] = [
  { id: "low-shopping", label: "Low spending", description: "You usually buy only what you need.", factorName: "Other goods & services", estimatedQuantity: 30 },
  { id: "typical-shopping", label: "Typical spending", description: "You make regular everyday purchases.", factorName: "Other goods & services", estimatedQuantity: 50 },
  { id: "high-shopping", label: "High spending", description: "You often make extra or larger purchases.", factorName: "Other goods & services", estimatedQuantity: 100 },
];

const customChoice: WizardChoice = {
  id: "custom",
  label: "Custom",
  description: "You want to be more specific? Choose an emission factor and enter your own weekly amount.",
  isCustom: true,
};

export const WIZARD_STEPS: WizardStepDefinition[] = [
  {
    id: "intro",
    title: "About your week",
    description: "Set up the footprint estimate.",
  },
  {
    id: "transport",
    title: "Transport",
    description: "Tell us about your usual travel habits.",
    choices: [...transportChoices, customChoice],
  },
  {
    id: "energy",
    title: "Home energy",
    description: "Tell us about your home energy use.",
    choices: [...energyChoices, customChoice],
  },
  {
    id: "food",
    title: "Food",
    description: "Describe your usual food choices.",
    choices: [...foodChoices, customChoice],
  },
  {
    id: "travel",
    title: "Travel",
    description: "Do you travel a lot? Tell us about your usual flights.",
    choices: [...travelChoices, customChoice],
  },
  {
    id: "shopping",
    title: "Shopping",
    description: "Shopping is always fun! Estimate regular purchases.",
    choices: [...shoppingChoices, customChoice],
  },
  {
    id: "result",
    title: "Your estimate",
    description: "Review the estimated result.",
  },
  {
    id: "cadence",
    title: "Check-in schedule",
    description: "How often would you like to record your activities?",
  },
  {
    id: "goal",
    title: "Your main goal",
    description: "What would you most like to get from tracking your footprint? This is optional.",
  },
  {
    id: "time",
    title: "Time commitment",
    description: "How much time would you like to spend on check-ins? This is optional.",
  },
  {
    id: "focus",
    title: "Improvement areas",
    description: "Which areas would you like help improving? Select any that apply; this is optional.",
  },
  {
    id: "recommendations",
    title: "Recommendations",
    description: "How would you like to receive recommendations? This is optional.",
  },
];
