import Link from "next/link";
import {EditorialShell,editorialMeta} from "@/components/site17/EditorialPage";
import {Catalog} from "@/components/site17/Catalog";
import {materialCards,materialCategories,materialFormats,getMaterial} from "@/lib/site17Data";

export const metadata=editorialMeta("Materiais gratuitos · Central de Inteligência","Ferramentas, planilhas, guias e diagnósticos para organizar sua construtora e controlar custos.","/materiais-gratuitos");
export default function MaterialsPage(){
  const diagnostic=getMaterial("raio-x-da-construtora");
  return <EditorialShell kind="s17-material-index"><div className="s17-wrap s17-index">
    <p className="s17-crumb"><Link href="/">Dr. Tasks</Link> / Materiais gratuitos</p>
    <section className="s17-central-hero"><div><p className="s17-kicker">Central de Inteligência</p><h1>Gestão de obras, na prática.</h1><p className="s17-lead">Ferramentas, planilhas e materiais para organizar sua construtora, controlar custos e tomar decisões melhores.</p><a href="#catalogo" className="s17-primary">Explorar materiais gratuitos ↓</a></div>
      <Link className="s17-diagnostic" href="/materiais-gratuitos/raio-x-da-construtora">{diagnostic?.coverUrl&&<img src={diagnostic.coverUrl} alt="" width={180} height={180}/>}<div><small>Diagnóstico gratuito</small><h2>Raio-X da sua construtora</h2><p>Descubra o nível de maturidade da sua gestão.</p><b>Começar →</b></div></Link>
    </section>
    <nav className="s17-section-nav" aria-label="Conteúdo relacionado"><Link href="/blog">Blog →</Link><Link href="/podcast">Podcast →</Link></nav>
    <Catalog items={materialCards()} categories={materialCategories} formats={materialFormats} kind="materials"/>
  </div></EditorialShell>
}
