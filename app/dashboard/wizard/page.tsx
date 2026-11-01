import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WizardClient } from "@/components/dashboard/wizard";
import { getWizardPageData } from "@/services/dashboard/wizard-service";

export const metadata: Metadata = {
  title: "Footprint Wizard — Carbon Footprint Tracker",
  description: "Build a personal footprint estimate step by step.",
};

export default async function CalculatorWizardPage() {
  const wizardData = await getWizardPageData();
  if (!wizardData) {
    redirect("/login?next=/calculator/wizard");
  }

  return (
    <main className="min-w-0 animation-fade-in">
      <WizardClient
        factors={wizardData.factors}
        queryError={wizardData.queryError}
        wizardCompleted={wizardData.wizardCompleted}
        preferencesCompleted={wizardData.preferencesCompleted}
        initialPreferences={wizardData.initialPreferences}
      />
    </main>
  );
}
