import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createScrollLock,initialRevealState,isolateNavigation,tabStops,SITE20_MOBILE_HEADER} from "./site20Accessibility.ts";
const read=(path:string)=>readFileSync(path,"utf8");

test("SITE20 multiple scroll locks can close out of order, restore original overflow once",()=>{
  const style={overflow:"auto"};
  const acquire=createScrollLock(style);
  const drawer=acquire(),dialog=acquire(),nested=acquire();
  assert.equal(style.overflow,"hidden");
  drawer(); drawer(); dialog();
  assert.equal(style.overflow,"hidden");
  nested(); assert.equal(style.overflow,"auto");
  const next=acquire(); assert.equal(style.overflow,"hidden"); next();
  assert.equal(style.overflow,"auto");
});
test("SITE20 reveal policy keeps initial and above-viewport content visible",()=>{
  for(const top of [-1000,0,400,767])assert.equal(initialRevealState(top,768),"visible");
  for(const top of [768,1000,12000])assert.equal(initialRevealState(top,768),"pending");
  const css=read("src/app/site-pages.css"),js=read("src/components/SiteReveal.tsx");
  assert.doesNotMatch(css,/\[data-site-reveal\]\s*\{\s*opacity:/);
  assert.match(css,/\[data-site-reveal-state="pending"\]:focus-within/);
  assert.match(js,/threshold: 0/);assert.match(js,/unobserve\(node\)/);
  assert.doesNotMatch(js,/intersectionRatio >=/);
  assert.match(js,/typeof IntersectionObserver === "undefined"/);
  assert.match(js,/showAll\(\)/);
});
test("SITE20 mobile isolation keeps header/drawer interactive, preserves existing inert and late widgets",()=>{
  class FakeElement{
    children:FakeElement[]; inert:boolean;
    constructor(children:FakeElement[]=[],inert=false){this.children=children;this.inert=inert;}
    contains(node:FakeElement):boolean{return this===node||this.children.some(child=>child.contains(node));}
  }
  const header=new FakeElement(),drawer=new FakeElement(),content=new FakeElement(),existing=new FakeElement([],true);
  const wrapper=new FakeElement([header,drawer,content]),body=new FakeElement([wrapper,existing]);
  let mutation=()=>{},disconnected=false;
  class FakeObserver{constructor(fn:()=>void){mutation=fn;}observe(){}disconnect(){disconnected=true;}}
  const old=Object.getOwnPropertyDescriptors(globalThis);
  for(const [key,value] of Object.entries({HTMLElement:FakeElement,document:{body},MutationObserver:FakeObserver}))Object.defineProperty(globalThis,key,{value,configurable:true});
  try{
    const restore=isolateNavigation([header,drawer] as unknown as HTMLElement[]);
    assert.equal(header.inert,false);assert.equal(drawer.inert,false);assert.equal(content.inert,true);assert.equal(existing.inert,true);
    const late=new FakeElement();body.children.push(late);mutation();assert.equal(late.inert,true);
    restore();assert.equal(disconnected,true);assert.equal(content.inert,false);assert.equal(late.inert,false);assert.equal(existing.inert,true);
  }finally{for(const key of ["HTMLElement","document","MutationObserver"]){if(old[key])Object.defineProperty(globalThis,key,old[key]);else Reflect.deleteProperty(globalThis,key);}}
});
test("SITE20 keyboard traversal excludes disabled, hidden, negative tabindex and inert elements",()=>{
  const el=(name:string,options:{tabIndex?:number;disabled?:boolean;hidden?:boolean;inert?:boolean;visibility?:string}={})=>({
    name,tabIndex:options.tabIndex??0,matches:()=>!!options.disabled,closest:()=>options.inert?{}:null,getClientRects:()=>options.hidden?[]:[{}],visibility:options.visibility??"visible"
  });
  const a=el("brand"),b=el("menu"),disabled=el("disabled",{disabled:true}),hidden=el("hidden",{hidden:true}),inert=el("inert",{inert:true}),negative=el("negative",{tabIndex:-1}),invisible=el("invisible",{visibility:"hidden"});
  const old=Object.getOwnPropertyDescriptor(globalThis,"getComputedStyle");
  Object.defineProperty(globalThis,"getComputedStyle",{value:(node:{visibility:string})=>({visibility:node.visibility}),configurable:true});
  try{
    const regions=[{querySelectorAll:()=>[a,disabled,negative]},{querySelectorAll:()=>[hidden,b,inert,invisible]}] as unknown as HTMLElement[];
    assert.deepEqual(tabStops(...regions).map(node=>(node as unknown as {name:string}).name),["brand","menu"]);
  }finally{if(old)Object.defineProperty(globalThis,"getComputedStyle",old);else Reflect.deleteProperty(globalThis,"getComputedStyle");}
});
test("SITE20 desktop disclosures are adjacent to triggers and mobile breakpoint is matched",()=>{
  const header=read("src/components/Header.tsx"),css=read("src/app/site20.css");
  assert.equal(SITE20_MOBILE_HEADER,"(max-width: 1280px)");
  assert.match(header,/window\.matchMedia\(SITE20_MOBILE_HEADER\)/);
  assert.match(css,/@media\(max-width:1280px\)/);
  assert.match(header,/data-v82-item=\{menu.id\}[\s\S]*?aria-controls=\{\x60v82-menu-\$\{menu.id\}\x60\}[\s\S]*?id=\{\x60v82-menu-\$\{menu.id\}\x60\}/);
  assert.match(header,/isolateNavigation\(\[root.current, drawer.current\]\)/);
  assert.match(header,/tabStops\(root.current, drawer.current\)/);
  assert.match(header,/href="\/contato" onClick=\{close\}>Contato/);
});
test("SITE20 every active route main source has a native skip target",()=>{
  const layout=read("src/app/layout.tsx");
  assert.match(layout,/href="#v82-main">Ir para o conteúdo/);
  for(const path of [
    "src/components/home-v82/HomeV82Content.tsx","src/components/v82-extra/V82ExtraPage.tsx","src/components/v82-details/V82DetailPage.tsx","src/components/site17/EditorialPage.tsx","src/components/login-v82/LoginAccess.tsx",
    ...["podcast","checkout","checkout/retorno","como-funciona","contato","cookies","demo","guia","guia/fluxos","guia/projeto-estagio-tarefa","produto/equipe","produto/financeiro","produto/fluxos","produto/projetos-e-tarefas","produto/recursos","segmentos/construcao"].map(p=>"src/app/"+p+"/page.tsx")
  ])assert.match(read(path),/<main id="v82-main" tabIndex=\{-1\}/,path);
  assert.match(read("src/components/motion/v82Scroll.ts"),/hasAttribute\("data-site20-skip"\)/);
});
test("SITE20 EVA full view is native modal, mini is nonmodal, closes without CRM and restores focus",()=>{
  const ui=read("src/components/eva/EvaCallWidget.tsx");
  assert.match(ui,/<dialog ref=\{fullRef\}/);
  assert.match(ui,/dialog\.showModal\(\)/);
  assert.match(ui,/onCancel=\{event => \{event\.preventDefault\(\); closeWidget\(\)/);
  assert.match(ui,/launcherRef.current\?\.focus/);
  assert.match(ui,/miniRef.current\?\.querySelector/);
  assert.doesNotMatch(ui,/fetch\("\/api\/(?:leads|eva\/lead)"/);
  assert.match(read("src/components/site19/cookies.css"),/bottom:calc\(146px/);
});
