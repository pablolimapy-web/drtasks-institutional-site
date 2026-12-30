"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {filterCatalog,type SearchCard as Card} from "@/lib/site17Search";
export function Catalog({items,categories,formats,kind}:{items:Card[];categories:Record<string,string>;formats?:Record<string,string>;kind:"blog"|"materials"}){
  const [query,setQuery]=useState(""),[category,setCategory]=useState(""),[format,setFormat]=useState("");
  const filtered=useMemo(()=>filterCatalog(items,query,category,format,categories,formats),[items,category,format,query,categories,formats]);
  useEffect(()=>{
    // Legacy hash URLs from the supplied exported central. Never navigate to a visitor-provided URL.
    if(kind!=="materials")return;
    const recover=()=>{
      const params=new URLSearchParams(location.hash.slice(1));
      const page=params.get("page");const item=items.find(x=>page===x.slug+".html");
      if(item){location.replace(item.href);return}
      const term=params.get("query");if(term)setQuery(term.slice(0,160));
    };
    recover();window.addEventListener("hashchange",recover);return()=>window.removeEventListener("hashchange",recover);
  },[items,kind]);
  const groups=kind==="blog"?Object.entries(categories):[["all","Todos os materiais"]];
  return <section id="catalogo" className={`s17-catalog s17-${kind}`}>
    <div className="s17-filter">
      <label className="s17-search"><span>Buscar {kind==="blog"?"artigos":"materiais"}</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={kind==="blog"?"Ex.: orçamento, RDO, cronograma":"Ex.: BDI, cotação, fluxo de caixa"} maxLength={160}/></label>
      <label>Categoria<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">Todas as categorias</option>{Object.entries(categories).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      {formats&&<label>Formato<select value={format} onChange={e=>setFormat(e.target.value)}><option value="">Todos os formatos</option>{Object.entries(formats).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}
      {(query||category||format)&&<button className="s17-clear" type="button" onClick={()=>{setQuery("");setCategory("");setFormat("")}}>Limpar filtros</button>}
    </div>
    <div className="s17-count" role="status">{filtered.length} {kind==="blog"?"artigos":"recursos"} encontrados</div>
    {!filtered.length&&<div className="s17-empty"><h2>Nenhum resultado encontrado</h2><p>Tente outro termo ou limpe os filtros.</p></div>}
    {groups.map(([id,label])=>{const group=filtered.filter(x=>id==="all"||id===x.category);return group.length>0&&<section id={id} key={id} className="s17-group"><h2>{label}</h2><div className="s17-grid">{group.map(item=><Link className="s17-card" href={item.href} key={item.slug}>
      {item.cover&&<img src={item.cover} alt="" loading="lazy" decoding="async"/>}
      <div className="s17-card-body"><small>{item.topic||categories[item.category]}{item.format?" · "+formats?.[item.format]:""}</small><h3>{item.title}</h3><p>{item.description}</p><div className="s17-card-footer"><b>{kind==="blog"?"Ler artigo →":item.format==="calculadora"||item.format==="diagnostico"?"Usar ferramenta →":"Ver material →"}</b><span>{item.reading}</span></div></div>
    </Link>)}</div></section>})}
  </section>
}
