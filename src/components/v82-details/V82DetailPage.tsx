import { pageSummary } from "@/lib/site13Narration";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { DemoForm } from "@/components/DemoForm";
import type { V82Page } from "@/lib/v82Pages";
import { DetailInteractions } from "./DetailInteractions";

// The strings below are static, reviewed markup from the supplied v82 files,
// checked into src/lib/v82-pages. Never pass request, CMS or user input here.
// Prototype scripts, inline handlers and simulated lead submissions were removed.
export function V82DetailPage({ page }: { page: V82Page }) {
  return <>
    <link rel="stylesheet" href={`/v82-pages/${page.key}.css`} precedence="v82-details" />
    <link rel="stylesheet" href="/v82-pages/site13.css" precedence="v82-details" />
    <Header summary={pageSummary(page.key)} dark={page.night} />
    <main id="v82-main" tabIndex={-1} className={`v82-detail${page.night ? " noite" : ""}`} data-page={page.key}>
      {page.sections.map((section, i) => {
        if (section.kind === "demo") return <section className="vf" id="demo" key={i}>
          <div className="wrap"><div className="vf-g">
            <aside className="vf-a"><div className="v82-lead-copy" dangerouslySetInnerHTML={{ __html: section.html }} />
              {process.env.NEXT_PUBLIC_V82_LAUNCH_OFFER === "true" && <p className="of">Oferta de lançamento: 2 meses grátis. Consulte as condições com a equipe comercial.</p>}
            </aside>
            <div className="vf-b"><DemoForm variant="v82" /></div>
          </div></div>
        </section>;
        const Tag = section.tag === "div" ? "div" : "section";
        return <Tag key={i} className={section.className} id={section.id ?? undefined} dangerouslySetInnerHTML={{ __html: section.html }} />;
      })}
      <div className="mb" id="mb" role="region" aria-label="Agendar demonstração" hidden><a className="btn btn-p" href="#demo">Agende uma demonstração</a></div>
      <DetailInteractions key={page.key} scenes={page.dpData} phone={page.phData} kanban={page.kanban}/>
    </main>
    <Footer />
  </>;
}
