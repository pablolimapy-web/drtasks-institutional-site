import { createPageMetadata } from "@/lib/seo";
import { homeHeroNarrative } from "@/lib/homeCommercialNarrative";
import { CodropsReferenceHome } from "@/components/home-commercial/CodropsReferenceHome";
import { Header } from "@/components/Header";
import { HomeModulesOverview } from "@/components/home-commercial/HomeModulesOverview";
import { OperationalEfficiencyStory } from "@/components/home-commercial/OperationalEfficiencyStory";
import { OperationalProof } from "@/components/home-commercial/OperationalProof";
import { CompetitiveDifference } from "@/components/home-commercial/CompetitiveDifference";
import { AIPositioning } from "@/components/home-commercial/AIPositioning";
import { OriginStory } from "@/components/OriginStory";
import { FinalCTA } from "@/components/FinalCTA";
import { Footer } from "@/components/Footer";
import editorial from "@/components/home-commercial/HomeEditorialSystem.module.css";

export const metadata = createPageMetadata("Gestão operacional conectada", homeHeroNarrative.metadataDescription, "/");

export default function HomePage() {
  return (
    <>
      <div className={editorial.homeHeader}><Header /></div>
      <main className={editorial.home}>
        <CodropsReferenceHome />
        <HomeModulesOverview />
        <OperationalEfficiencyStory />
        <OperationalProof />
        <CompetitiveDifference />
        <AIPositioning />
        <OriginStory />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
