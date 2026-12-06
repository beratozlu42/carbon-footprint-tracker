import type { Metadata } from "next";
import { redirect } from "next/navigation";
import HomeEnergyClient from "@/components/dashboard/home-energy/home-energy-client";
import { getHomeEnergyPageData } from "@/services/dashboard/home-energy-service";

export const metadata: Metadata = {
  title: "Home Energy — Carbon Footprint Tracker",
  description: "Estimate your household electricity and heating emissions by week or month.",
};

export default async function HomeEnergyPage() {
  const data = await getHomeEnergyPageData();
  if (!data) redirect("/login?next=/dashboard/energy");

  return (
    <main className="min-w-0 animation-fade-in">
      <HomeEnergyClient {...data} />
    </main>
  );
}
