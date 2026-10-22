import { createClient } from "@/lib/supabase/server";
import {
  HeroBackground,
  HeroCopy,
  FeaturesSection,
  ThesisFoundation,
  InfoSection,
  Navbar,
} from "@/components/home";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      <section className="home-page animation-fade-in relative overflow-hidden flex-1">
        <Navbar user={user}/>
        <HeroBackground />
        <HeroCopy user={user} />
      </section>
      <FeaturesSection />
      <InfoSection />
      <ThesisFoundation user={user} />
    </>
  );
}
