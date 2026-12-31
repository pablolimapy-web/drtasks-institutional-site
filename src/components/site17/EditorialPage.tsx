import Link from "next/link";
import {Header} from "@/components/Header";
import {Footer} from "@/components/Footer";
import {createPageMetadata} from "@/lib/seo";
import {editorialNarration} from "@/lib/site17Narration";
import {getArticle,getMaterial,materialCards,materialCategories,materialFormats,editorialCategories} from "@/lib/site17Data";
import {resolveV82} from "@/lib/siteV82";
import {ComparisonTool,EditorialTool} from "./EditorialTools";
import "./editorial.css";
export function EditorialShell({children,reference,kind}:{children:React.ReactNode;reference?:string;kind?:string}){
  return <><Header summary={reference?editorialNarration(reference):undefined}/><main id="v82-main" tabIndex={-1} className={`site17 ${kind??""}`}>{children}</main><Footer/></>
}
export function editorialMeta(title:string,desc:string,href:string,image?:string,article=false){
  const meta=createPageMetadata(title,desc,href);
  return {...meta,openGraph:{...meta.openGraph,type:article?"article" as const:"website" as const,...(image?{images:[{url:image}]}:{})},twitter:{...meta.twitter,...(image?{images:[image]}:{})}};
}
export function ArticlePage({article}:{article:NonNullable<ReturnType<typeof getArticle>>}){
  return <EditorialShell reference={article.reference} kind="s17-article">
    {article.category==="comparativos"&&<aside className="s17-editorial-note">Comparativo de referência de dezembro de 2026. Preços e condições podem mudar. Consulte os <Link href="/planos">planos atuais</Link> e as fontes citadas; o conteúdo foi migrado, não reapurado.</aside>}
    {article.pieces.map((section,i)=>section.kind==="comparison"&&article.comparison?<ComparisonTool key={i} config={article.comparison}/>:section.kind==="html"?<div key={i} className="s17-article-section" dangerouslySetInnerHTML={{__html:section.html}}/>:null)}
    <div className="s17-wrap s17-bottom"><Link href="/blog">← Todos os artigos</Link><Link className="s17-primary" href="/materiais-gratuitos">Explorar materiais gratuitos →</Link></div>
  </EditorialShell>
}
const downloadInfo=(name:string)=>name.endsWith(".csv")?"Baixar modelo CSV":name.endsWith(".zip")?"Baixar kit ZIP":"Baixar versão HTML";
export function MaterialPage({material:m}:{material:NonNullable<ReturnType<typeof getMaterial>>}){
  const module=resolveV82(m.moduleReference);
  const related=[...new Set([...m.members,...m.related])].map(getMaterial).filter((r):r is NonNullable<typeof r>=>Boolean(r));
  const isCSV=m.download?.endsWith(".csv"),isKit=m.download?.endsWith(".zip");
  const labels=Object.fromEntries(materialCards().map(c=>[c.slug,c.title]));
  return <EditorialShell kind="s17-material">
    <section className="s17-material-hero s17-wrap">
      <div><p className="s17-crumb"><Link href="/">Dr. Tasks</Link> / <Link href="/materiais-gratuitos">Materiais gratuitos</Link></p>
      <p className="s17-kicker">{materialCategories[m.category as keyof typeof materialCategories]} · {materialFormats[m.format as keyof typeof materialFormats]}</p>
      <h1>{m.title}</h1><p className="s17-lead">{m.description}</p>
      <div className="s17-actions">{m.tool?<a className="s17-primary" href="#ferramenta">Usar gratuitamente ↓</a>:m.download?<a className="s17-primary" href={"/site17/downloads/"+m.download} download>{downloadInfo(m.download)} ↓</a>:null}<span>{m.formatLabel} · sem cadastro</span></div>
      {m.download&&<p className="s17-preview-note">{isCSV?"Edição inicial: modelo CSV com cabeçalhos derivados da prévia, sem fórmulas ou abas. O XLSX original não está disponível.":isKit?"Edição inicial: contém os materiais alternativos HTML e CSV listados nesta página; os arquivos originais não foram fornecidos.":"Edição inicial: conteúdo de apoio derivado da prévia do material. Use o navegador para imprimir ou salvar em PDF. O arquivo original não foi fornecido."}</p>}
      </div>{m.coverUrl&&<img className="s17-cover" src={m.coverUrl} alt="" width={480} height={480} decoding="async"/>}
    </section>
    <div className="s17-wrap s17-material-sections">
      {m.tool&&<EditorialTool slug={m.slug} config={m.tool} links={labels}/>}
      {m.sections.map((section,i)=><div className="s17-material-content" key={i} dangerouslySetInnerHTML={{__html:section}}/>)}
      {!!m.members.length&&<section><h2>O que vem no kit</h2><div className="s17-related">{m.members.map(slug=>{const v=getMaterial(slug);return v&&<Link key={slug} href={v.route}><strong>{v.title}</strong><small>{v.formatLabel}</small></Link>})}</div></section>}
      <section className="s17-module-cta"><h2>Veja esse controle funcionando no Dr. Tasks</h2><p>{m.moduleText}</p><Link href={module??"/demo"} className="s17-primary">{m.moduleLabel} →</Link></section>
      {related.length>0&&<section><h2>Materiais relacionados</h2><div className="s17-related">{related.filter(v=>!m.members.includes(v.slug)).map(v=><Link href={v.route} key={v.slug}>{v.coverUrl&&<img alt="" src={v.coverUrl} loading="lazy"/>}<strong>{v.title}</strong><small>{v.formatLabel}</small></Link>)}</div></section>}
      <p><Link href="/materiais-gratuitos">← Voltar à Central de Inteligência</Link></p>
    </div>
  </EditorialShell>
}
