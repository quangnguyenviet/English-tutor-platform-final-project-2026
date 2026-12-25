import Hero from "../../components/landing/hero";
import PainPoints from "../../components/landing/pain-points";
import Features from "../../components/landing/features";
import Testimonials from "../../components/landing/testimonials";
import FinalCTA from "../../components/landing/final-cta";

export function GuestHomePage() {
  return (
    <div className="flex flex-col gap-0">
      <Hero />
      <PainPoints />
      <Features />
      <Testimonials />
      <FinalCTA />
    </div>
  );
}

export default GuestHomePage;
