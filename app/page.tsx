import { getHomePageUser } from "@/services/home/home-service";
import {
  HeroBackground,
  HeroCopy,
  ReasonSection,
  HowItWorksSection,
  Navbar,
} from "@/components/home";

export default async function Home() {
  const user = await getHomePageUser();

  return (
    <>
      <section className="home-page animation-fade-in relative overflow-hidden flex-1">
        <Navbar user={user}/>
        <HeroBackground />
        <HeroCopy user={user} />
      </section>
      <ReasonSection />
      <HowItWorksSection />
    </>
  );
}
