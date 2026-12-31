import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { resolveV82, footerGroups, featureColumns, segmentCards } from "./siteV82.ts";
import { calculateDetail } from "../components/v82-details/detailMath.ts";

type Data = {key:string;path:string;title:string;description:string;sections:{kind:string;className?:string;id?:string;html:string}[];dpData?:{cap:string;dur:number;beats:{t:number;img?:number}[]}[];phData?:{frames:{i:number;dur:number}[]}[];kanban?:{positions:Record<string,unknown>}};
const base = "src/lib/v82-pages";
const pages = readdirSync(base).filter(f=>f.endsWith(".json")).map(f=>JSON.parse(readFileSync(`${base}/${f}`,"utf8")) as Data);
const manifest=JSON.parse(readFileSync("scripts/site-v82-assets.json","utf8")) as Record<string,string>;
const markup=(p:Data)=>p.sections.map(s=>s.html).join("\n");

test("SITE03/04: all 26 functions and seven segments have distinct routes, title, description and reference content",()=>{
  assert.equal(pages.filter(p=>p.key.startsWith("func-")).length,26);
  assert.equal(pages.filter(p=>p.key.startsWith("seg-")).length,7);
  assert.equal(new Set(pages.map(p=>p.path)).size,33);
  assert.equal(new Set(pages.map(p=>p.title)).size,33);
  for(const p of pages){assert.equal(resolveV82(p.key+".html"),p.path);assert.ok(p.description);assert.equal((markup(p).match(/<h1\b/g)||[]).length,1,p.key);assert.equal(p.sections.filter(s=>s.kind==="demo").length,1);assert.ok(p.sections.some(s=>s.className==="fq"),p.key);assert.ok(p.sections.length>=8);}
  for(const group of ["funcionalidades","segmentos"]){const route=readFileSync(`src/app/${group}/[slug]/page.tsx`,"utf8");assert.match(route,/generateStaticParams/);assert.match(route,/generateMetadata/);assert.match(route,/notFound\(\)/);assert.match(route,/dynamicParams = false/);}
});
test("SITE03/04: every reference page is reachable from shared navigation and no internal content link is broken",()=>{
 const refs=new Set([...footerGroups.flatMap(g=>g.links),...featureColumns.flat().flatMap(g=>g.links),...segmentCards].map(r=>r.reference));
 const paths=new Set(pages.map(p=>p.path));for(const p of pages){assert.ok(refs.has(p.key+".html"),p.key);for(const [,href] of markup(p).matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)){assert.ok(["#demo","/planos","/planos#separado","/privacidade","/#modulos","/#para-quem"].includes(href)||paths.has(href),`${p.key}: ${href}`);}}
 const sitemap=readFileSync("src/app/sitemap.ts","utf8");assert.match(sitemap,/v82Pages\.map\(page => page.path\)/);
});
test("SITE03/04: screenshot paths and per-page styles exist in the imported source inventory",()=>{
  for(const p of pages){const path=`public/v82-pages/${p.key}.css`;const style=readFileSync(path,"utf8");assert.ok(style.includes(`.v82-detail[data-page="${p.key}"]`));assert.doesNotMatch(style,/^(body|html|:root)\b/m);for(const [,asset] of (markup(p)+"\n"+style).matchAll(/\/v82\/((?:img|fonts|vid)\/[\w.-]+)/g)){assert.ok(manifest[asset],`${p.key}: ${asset}`);if(existsSync("public/v82"))assert.ok(existsSync(`public/v82/${asset}`),asset);}}
});
test("SITE03/04: trusted reference markup excludes scripts, embedded frames, inline handlers and simulated lead forms",()=>{
  for(const p of pages) assert.doesNotMatch(markup(p),/<(?:script|iframe|form|object|embed)\b|\son[a-z]+\s*=|javascript:|Pedido recebido\./i,p.key);
  const component=readFileSync("src/components/v82-details/V82DetailPage.tsx","utf8");assert.match(component,/<DemoForm variant="v82"\s*\/>/);assert.match(component,/NEXT_PUBLIC_V82_LAUNCH_OFFER/);assert.match(component,/<Header summary=\{pageSummary\(page.key\)\} dark=\{page\.night\}\s*\/>/);assert.match(component,/<Footer\s*\/>/);
});
test("SITE03/04: desktop and phone timelines reference actual captured frames and Kanban has all original screenshot states",()=>{
 assert.equal(pages.filter(p=>p.dpData).length,27);assert.equal(pages.filter(p=>p.phData).length,3);
 for(const p of pages){const html=markup(p);if(p.dpData){const count=(html.match(/class="dp-cam"[\s\S]*?<span aria-hidden="true" class="dp-hl"/g)?.[0]?.match(/<img\b/g)||[]).length;assert.ok(count>0,p.key);for(const scene of p.dpData){assert.ok(scene.dur>0);for(const beat of scene.beats){assert.ok(beat.t>=0&&beat.t<=scene.dur);if(beat.img!==undefined)assert.ok(beat.img>=0&&beat.img<count,p.key);}}}if(p.phData){const count=(html.match(/class="ph-scr"[\s\S]*?<span aria-hidden="true" class="ph-tap"/g)?.[0]?.match(/<img\b/g)||[]).length;assert.ok(count>0,p.key);for(const scene of p.phData)for(const frame of scene.frames)assert.ok(frame.i>=0&&frame.i<count&&frame.dur>0,p.key);}}
 const kanban=pages.find(p=>p.key==="func-tarefas")?.kanban;assert.ok(kanban);assert.equal(Object.keys(kanban.positions).length,16);for(const key of Object.keys(kanban.positions))assert.ok(manifest[`img/kb-${key}.webp`]);
});
test("SITE03/04: calculators reproduce the original formulas, without promised savings",()=>{
 assert.deepEqual(calculateDetail("r",[8,10,45]),[1320,15840]);assert.deepEqual(calculateDetail("q",[4,50]),[200,2400]);assert.deepEqual(calculateDetail("m",[1000,500,200]),[300,30]);assert.deepEqual(calculateDetail("o",[1000,300,20]),[30,100]);assert.deepEqual(calculateDetail("a",[3000,15,2]),[1500,3000]);assert.deepEqual(calculateDetail("e",[1000,10,5]),[100,500]);assert.deepEqual(calculateDetail("h",[0,NaN,-1]),[0,0]);
});
test("SITE03/04: scoped animation lifecycle clears timers, observers and listeners, honors reduced motion",()=>{
 const motion=readFileSync("src/components/v82-details/detailMotion.ts","utf8");assert.match(motion,/AbortController/);assert.match(motion,/abort\.abort\(\)/);assert.match(motion,/clearTimeout/);assert.match(motion,/disconnect\(\)/);assert.match(motion,/document.hidden/);assert.match(motion,/prefers-reduced-motion: reduce/);assert.doesNotMatch(motion,/eval\(|new Function\(|fetch\(/);
});
