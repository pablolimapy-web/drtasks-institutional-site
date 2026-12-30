import { createPageMetadata } from "@/lib/seo";
import { pageSummary } from "@/lib/site13Narration";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { HomeV82Content } from "@/components/home-v82/HomeV82Content";
import { HomeV82Experience } from "@/components/home-v82/HomeV82Interactions";
import "@/components/home-v82/home-v82.css";

export const metadata = createPageMetadata(
  "Sistema de gestão de obras para construtoras",
  "Sistema de gestão de obras para construtoras: orçamento, cronograma, diário de obra, medições, compras e financeiro num só fluxo. Feito dentro de uma construtora.",
  "/",
);

export default function HomePage() {
  return <HomeV82Experience header={<Header summary={pageSummary("home")} />} footer={<Footer />}><HomeV82Content /></HomeV82Experience>;
}
