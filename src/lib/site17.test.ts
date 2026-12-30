import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync,statSync} from "node:fs";
import {calculateTool,parseBR,estimatePlan,type ToolConfig,type Outcome} from "./site17Math.ts";
import {filterCatalog,type SearchCard} from "./site17Search.ts";
const read=(p:string)=>readFileSync(p,"utf8");
const json=(p:string)=>JSON.parse(read(p));
const inventory=json("src/lib/site12/editorial.json");
const articles=json("src/lib/site17/articles.json");
const materials=json("src/lib/site17/materials.json");
const tools=json("src/lib/site17/tools.json") as Record<string,ToolConfig>;
const assets=json("scripts/site12-assets.json").assets;
const routes=json("src/lib/site12/reference.json").pages;
const result=(out:Outcome)=>{assert.ok("result" in out,"error" in out?out.error:undefined);return out.result;};
const input=(slug:string)=>Object.fromEntries((tools[slug].fields??[]).map(f=>[f.name,f.value]));

test("SITE17: all 25 full articles, 40 material details and 2 public indexes are present",()=>{
  assert.equal(Object.keys(articles).length,25);
  assert.equal(Object.keys(materials).length,40);
  assert.equal(new Set(inventory.articles.map((a:{route:string})=>a.route)).size,25);
  assert.equal(new Set(inventory.materials.map((a:{route:string})=>a.route)).size,40);
  for(const a of inventory.articles){
    assert.ok(articles[a.slug].title.length>10);
    const h=articles[a.slug].pieces.map((p:{html?:string})=>p.html??"").join("");
    assert.equal((h.match(/<h1[\s>]/g)||[]).length,1);
    assert.ok(h.length>3000,a.slug);
    assert.ok(routes.some((r:{route:string;state:string})=>r.route===a.route&&r.state==="existing"));
    assert.ok(existsSync("public/"+assets[a.poster].target));
    assert.ok(existsSync("public/"+assets[a.previewVideo].target));
  }
  for(const m of inventory.materials){assert.ok(materials[m.slug].description.length>10);assert.ok(existsSync("public/"+assets[m.cover].target));}
  for(const path of ["src/app/blog/page.tsx","src/app/blog/[slug]/page.tsx","src/app/materiais-gratuitos/page.tsx","src/app/materiais-gratuitos/[slug]/page.tsx"])assert.ok(existsSync(path));
});
test("SITE17: legacy markup is inert: no iframe/srcdoc/script/event handler/forms or unsafe URLs",()=>{
  const html=[...Object.values(articles).flatMap((a:any)=>a.pieces.map((p:any)=>p.html??"")),...Object.values(materials).flatMap((m:any)=>m.sections)].join("\n");
  assert.doesNotMatch(html,/<(?:script|iframe|object|embed|form|input|button|link|base)\b|\ssrcdoc\s*=|\son[a-z]+\s*=|(?:href|src)="(?:javascript:|data:|\/\/)/i);
  assert.doesNotMatch(read("src/components/site17/Catalog.tsx"),/iframe|srcdoc|innerHTML/);
});
test("SITE17: download types are explicitly labeled and all thirty files exist",()=>{
  const items=Object.values(materials) as {download:string|null;members:string[]}[];
  const downloads=items.filter(x=>x.download);
  assert.equal(downloads.length,30);
  assert.equal(downloads.filter(x=>x.download?.endsWith(".zip")).length,6);
  for(const x of downloads){
    assert.match(x.download!,/^[a-z0-9-]+\.(?:html|csv|zip)$/);
    const path="public/site17/downloads/"+x.download;
    assert.ok(statSync(path).size>20);
    if(x.download?.endsWith(".zip")){assert.equal(readFileSync(path).subarray(0,4).toString("hex"),"504b0304");assert.ok(x.members.length>=3);assert.ok(x.members.every(m=>materials[m].download));}
    if(x.download?.endsWith(".html"))assert.doesNotMatch(read(path),/<script\b|<iframe\b|\son[a-z]+=/i);
  }
  assert.match(read("src/components/site17/EditorialPage.tsx"),/O XLSX original não está disponível/);
  assert.match(read("next.config.mjs"),/Content-Disposition.*attachment/);
});
test("SITE17: search combines accents, multiple terms, category and format",()=>{
  const v:SearchCard[]=[{slug:"a",href:"/a",title:"Orçamento de obra",description:"Controle de custos",category:"gestao",format:"guia",reading:"HTML",cover:""},{slug:"b",href:"/b",title:"Cotação de obra",description:"Orçamento",category:"orcamentos",format:"planilha",reading:"CSV",cover:""}];
  assert.equal(filterCatalog(v,"ORCAMENTO obra","","",{gestao:"Gestão",orcamentos:"Orçamentos"}).length,2);
  assert.equal(filterCatalog(v,"orcamento","gestao","guia",{}).length,1);
  assert.equal(filterCatalog(v,"não existe","","",{}).length,0);
});
test("SITE17: six source price calculators handle public prices and unsupported plans",()=>{
  const configs=Object.values(articles).flatMap((a:any)=>a.comparison?[a.comparison]:[]);
  assert.equal(configs.length,6);
  for(const c of configs)assert.ok(c.planos.length>=3);
  assert.equal(estimatePlan({nome:"A",nota:"",cur:"R$",base:399,inc:12,extra:29,add:{x:60}},13,2,["x"]),488);
  assert.equal(estimatePlan({nome:"A",nota:"",cur:"R$",base:399,maxU:2},3,1,[]),null);
  assert.equal(estimatePlan({nome:"A",nota:"",cur:"R$",base:399,sem:["x"]},3,1,["x"]),null);
  assert.equal(estimatePlan({nome:"A",nota:"",cur:"R$",na:1},3,1,[]),null);
});
test("SITE17: pt-BR numbers are parsed strictly, with no partial garbage or non-finite data",()=>{
  assert.equal(parseBR("1.200,50"),1200.5);
  assert.equal(parseBR("R$ 100.000,00"),100000);
  assert.equal(parseBR("1.080"),1080);
  assert.equal(parseBR("-500,25"),-500.25);
  for(const v of ["","a","1abc","1e10","Infinity","1,2,3","--2"])assert.ok(Number.isNaN(parseBR(v)),v);
});
for(const slug of Object.keys(tools)){
  test("SITE17: calculates the reference example — "+slug,()=>{
    const c=tools[slug];
    const v=c.questions?Object.fromEntries(c.questions.map((_,i)=>["q"+i,"3"])):input(slug);
    const r=result(calculateTool(slug,v,c));
    assert.ok(r.metrics.length>=2);
    assert.doesNotMatch(JSON.stringify(r),/NaN|Infinity|undefined/);
  });
}
test("SITE17: BDI, margin and cash reconcile independently",()=>{
  const b=result(calculateTool("calculadora-bdi",{custo:"100000",ac:"0",s:"0",g:"0",r:"0",df:"0",l:"10",pis:"0",cofins:"0",iss:"0",cprb:"0"}));
  assert.equal(b.metrics[0][1],"10%");
  assert.match(b.metrics[1][1],/110\.000,00/);
  const m=result(calculateTool("calculadora-margem",{valor:"1000",imp:"10",mat:"200",mo:"200",emp:"0",eq:"0",adm:"0",out:"0",rat:"10"}));
  assert.match(m.metrics[2][1],/400,00/);
  const c=result(calculateTool("simulador-fluxo-de-caixa",{saldo:"100",min:"80",fx_0_0:"A",fx_0_1:"10",fx_0_2:"60",fx_1_0:"B",fx_1_1:"100",fx_1_2:"20"}));
  assert.match(c.metrics[0][1],/50,00/);assert.match(c.metrics[2][1],/130,00/);
});
test("SITE17: edge cases reject invalid denominators, bad ABC rows and incomplete diagnoses",()=>{
  assert.ok("error" in calculateTool("calculadora-bdi",{...input("calculadora-bdi"),iss:"100"}));
  assert.ok("error" in calculateTool("calculadora-margem",{...input("calculadora-margem"),valor:"0"}));
  assert.ok("error" in calculateTool("calculadora-produtividade",{...input("calculadora-produtividade"),hp:"0"}));
  assert.ok("error" in calculateTool("simulador-desconto-licitacao",{...input("simulador-desconto-licitacao"),desc:"100"}));
  assert.ok("error" in calculateTool("calculadora-curva-abc",{...input("calculadora-curva-abc"),lista:"item;0"}));
  assert.ok("error" in calculateTool("calculadora-curva-abc",{...input("calculadora-curva-abc"),lista:"item;1\ninválido"}));
  assert.ok("error" in calculateTool("raio-x-da-construtora",{},tools["raio-x-da-construtora"]));
});
test("SITE17: sitemap, navigation, narration and unknown pages use existing infrastructure",()=>{
  assert.match(read("src/app/sitemap.ts"),/site17Routes/);
  assert.match(read("src/lib/siteV82.ts"),/"blog.html": "\/blog"/);
  assert.match(read("src/lib/siteV82.ts"),/"materiais-gratuitos.html": "\/materiais-gratuitos"/);
  for(const path of ["blog","materiais-gratuitos"]){const p=read("src/app/"+path+"/[slug]/page.tsx");assert.match(p,/dynamicParams=false/);assert.match(p,/notFound\(\)/);assert.match(p,/generateStaticParams/);}
  assert.match(read("src/components/site17/EditorialPage.tsx"),/Header summary=/);
  assert.match(read("src/components/Site13MediaCoordinator.tsx"),/main.site17 video/);
});
