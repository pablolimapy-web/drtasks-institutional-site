import Link from "next/link";
import {EditorialShell,editorialMeta} from "@/components/site17/EditorialPage";
import {Catalog} from "@/components/site17/Catalog";
import {articleCards,editorialCategories} from "@/lib/site17Data";

export const metadata=editorialMeta("Blog: comparativos e guias de obra","Comparativos de sistemas e guias de diário, cronograma, medição e orçamento para engenheiros, arquitetos e estudantes.","/blog");
export default function BlogPage(){
  return <EditorialShell reference="blog.html" kind="s17-blog"><div className="s17-wrap s17-index">
    <p className="s17-crumb"><Link href="/">Dr. Tasks</Link> / Blog</p><h1>Comparativos e guias para quem constrói</h1><p className="s17-lead">Comparativos para escolher o sistema certo, e guias práticos de diário, cronograma, medição e orçamento para engenheiros, arquitetos e estudantes.</p>
    <nav className="s17-section-nav" aria-label="Seções do blog">{Object.entries(editorialCategories).map(([id,label])=><a key={id} href={"#"+id}>{label}</a>)}<Link href="/materiais-gratuitos">Materiais gratuitos →</Link><Link href="/podcast">Podcast →</Link></nav>
    <Catalog items={articleCards()} categories={editorialCategories} kind="blog"/>
  </div></EditorialShell>
}
