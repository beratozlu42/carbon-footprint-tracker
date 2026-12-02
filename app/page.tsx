import { getHomePageUser } from "@/services/home/home-service";
import {
  HeroCopy,
  ImpactPhotoSection,
  ReasonSection,
  HowItWorksSection,
  Navbar,
} from "@/components/home";

export default async function Home() {
  const user = await getHomePageUser();

  return (
    <>
      <section className="home-page animation-fade-in flex-1 bg-white">
        <Navbar user={user} />
        <HeroCopy user={user} />
      </section>
      <ImpactPhotoSection />
      <ReasonSection />
      <HowItWorksSection />
    </>
  );
}
