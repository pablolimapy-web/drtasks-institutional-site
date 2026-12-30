import source from "./site12/editorial.json";
import articles from "./site17/articles.json";
import materials from "./site17/materials.json";
import tools from "./site17/tools.json";
import {site12MediaUrl,site12Reference} from "./site12Catalog";
import type {Comparison,ToolConfig} from "./site17Math";
type ArticleBody={title:string;pieces:({kind:"html";html:string}|{kind:"comparison"})[];comparison:Comparison|null};
type MaterialBody={description:string;sections:string[];members:string[];download:string|null};
const articleData=articles as unknown as Record<string,ArticleBody>;
const materialData=materials as Record<string,MaterialBody>;
const toolData=tools as Record<string,ToolConfig>;
export const editorialCategories={comparativos:"Comparativos",engenheiros:"Para engenheiros",arquitetos:"Para arquitetos",estudantes:"Para estudantes"};
export const materialCategories={orcamentos:"Orçamentos e compras",gestao:"Gestão de obras",planejamento:"Planejamento",licitacoes:"Licitações",financeiro:"Financeiro",kits:"Kits"};
export const materialFormats={guia:"Guia",checklist:"Checklist",planilha:"Planilha",modelo:"Modelo",calculadora:"Calculadora",diagnostico:"Diagnóstico",kit:"Kit"};
export function resourceLabel(format:string,download:string|null){
  if(format==="calculadora"||format==="diagnostico")return "On-line";
  if(download?.endsWith(".csv"))return "CSV · modelo inicial";
  if(download?.endsWith(".zip"))return "ZIP · materiais iniciais";
  return "HTML · versão para impressão";
}
export function getArticle(slug:string){
  const item=source.articles.find(a=>a.slug===slug);
  if(!item||!Object.hasOwn(articleData,slug))return undefined;
  return {...item,...articleData[slug],posterUrl:site12MediaUrl(item.poster),videoUrl:site12MediaUrl(item.previewVideo)};
}
export function getMaterial(slug:string){
  const item=source.materials.find(a=>a.slug===slug);
  if(!item||!Object.hasOwn(materialData,slug))return undefined;
  const detail=materialData[slug];
  return {...item,...detail,coverUrl:site12MediaUrl(item.cover),tool:Object.hasOwn(toolData,slug)?toolData[slug]:undefined,formatLabel:resourceLabel(item.format,detail.download)};
}
export const articleSlugs=()=>source.articles.map(a=>({slug:a.slug}));
export const materialSlugs=()=>source.materials.map(a=>({slug:a.slug}));
export function articleCards(){return source.articles.map(a=>({slug:a.slug,href:a.route,title:a.title,description:a.description,topic:a.topic,category:a.category,reading:a.reading,cover:site12MediaUrl(a.poster)??""}))}
export function materialCards(){return source.materials.map(a=>({slug:a.slug,href:a.route,title:a.title,description:materialData[a.slug].description,category:a.category,format:a.format,reading:resourceLabel(a.format,materialData[a.slug].download),cover:site12MediaUrl(a.cover)??""}))}
export const site17Routes=["/blog","/materiais-gratuitos",...source.articles.map(a=>a.route),...source.materials.map(a=>a.route)];
export function editorialNarration(reference:string){
  const audio=site12Reference.pages.find(p=>p.reference===reference)?.summaryAudio;
  const src=audio?site12MediaUrl(audio):undefined;
  return src?{src,label:"Ouvir resumo desta página",transcript:""}:undefined;
}
