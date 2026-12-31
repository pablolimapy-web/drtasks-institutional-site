import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolveV82 } from "./siteV82.ts";
const read=(name:string)=>readFileSync(`src/components/home-v82/${name}`,"utf8");
const content=read("HomeV82Content.tsx"), interactive=read("HomeV82Interactions.tsx"), modules=read("module-data.tsx"), css=read("home-v82.css"), motion=read("homeMotion.ts");
const manifest=JSON.parse(readFileSync("scripts/site-v82-assets.json","utf8")) as Record<string,string>;

test("SITE02: original v82 page has eleven top-level sections in order",()=>{
  const main=content.slice(content.indexOf('<main'),content.indexOf('</main>'));
  const sections=[...main.matchAll(/^<section\b([^>]+)>/gm)].map(m=>m[1]);
  assert.equal(sections.length,11);
  for (const [i,id] of [[1,"video"],[3,"dinheiro"],[4,"ia"],[5,"modulos"],[6,"como-funciona"],[7,"origem"],[8,"para-quem"],[9,"faq"],[10,"agendar"]] as const) assert.ok(sections[i].includes(`id="${id}"`));
  assert.ok(sections[0].includes('h82-hero'));assert.ok(sections[2].includes('h82-proof'));
  assert.equal((content.match(/<details className="h82-rv"/g)||[]).length,9);assert.match(content,/Tem taxa de implantação\?[\s\S]*?R\$ 799/);
});
test("SITE02: eleven module options use the original images and video",()=>{
  assert.equal((modules.match(/name: "/g)||[]).length,11);
  assert.match(modules,/Assinatura de contratos/);
  assert.match(modules,/\/v82\/vid\/obras\.mp4/);
  assert.match(interactive,/aria-controls="v82-module-preview"/);
  for(const key of ["ArrowRight","ArrowLeft","Home","End"])assert.ok(interactive.includes(`"${key}"`));
  assert.match(interactive,/onTouchEnd/);
});
test("SITE02: every literal and dynamic asset is in the SITE01 import manifest",()=>{
  const paths=new Set([...`${content}\n${interactive}\n${modules}\n${css}`.matchAll(/(?:\/v82\/|asset\(")(img|vid|fonts)\/([\w.-]+\.(?:webp|mp4|woff2|png|svg))/g)].map(m=>`${m[1]}/${m[2]}`));
  for(const n of ["app-home","app-diario","app-form","app-clima1","app-clima2","app-clima3","app-ativ0","app-picker","app-ativ1","app-ativ2","app-fotos","app-relato","app-conf0","app-conf1","app-conf2","app-sent"])paths.add(`img/${n}.webp`);
  for(const n of [160,215,265,320,430,530,640,780])paths.add(`img/app-home-${n}.webp`);
  for(const n of ["m-cotacao","m-bancos","m-obras","m-nfs"])for(const suffix of ["","-n"])paths.add(`img/${n}${suffix}.webp`);
  for(let i=0;i<5;i++)paths.add(`img/flx-m${i}.webp`);
  assert.ok(paths.size>40);
  for(const path of paths) {assert.ok(manifest[path],path);if(existsSync("public/v82"))assert.ok(existsSync(`public/v82/${path}`),path);}
});
test("SITE02: commercial CTAs reuse the actual lead form and do not fake submissions",()=>{
  assert.match(interactive,/<DemoForm\s*\/>/);assert.match(interactive,/href="\/demo"/);assert.match(interactive,/showModal\(\)/);assert.match(interactive,/onCancel=/);
  assert.match(interactive,/NEXT_PUBLIC_EVA_WHATSAPP_NUMBER/);assert.match(interactive,/href="\/contato"/);
  assert.match(interactive,/NEXT_PUBLIC_V82_LAUNCH_OFFER/);assert.match(interactive,/NEXT_PUBLIC_V82_VERIFIED_SAVINGS/);
  assert.doesNotMatch(interactive,/Pedido recebido|setItem\([^)]*lead/i);
});
test("SITE02: pending pages use registry instead of broken HTML links",()=>{
  assert.match(interactive,/resolveV82\(reference\)/);assert.match(interactive,/aria-disabled="true"/);
  assert.equal(resolveV82("sobre.html"),"/sobre");
  for(const id of ["ai-positioning-title","modulo-cotacoes","modulo-solicitacoes","modulo-chat"])assert.ok(content.includes(`id="${id}"`));
  assert.doesNotMatch(content,/href="[^"\s]+\.html"/);
});
test("SITE02: animations observe visibility, honor reduced motion and dispose resources",()=>{
  assert.match(interactive,/IntersectionObserver/);assert.match(interactive,/document\.hidden/);assert.match(interactive,/aiNextFrame/);assert.match(interactive,/clearTimeout\(timer\)/);assert.match(interactive,/detachMotion\(\)/);
  assert.match(motion,/animations\.forEach\(a=>a\.cancel\(\)\)/);assert.match(motion,/cancelAnimationFrame/);assert.match(motion,/removeEventListener/);assert.match(css,/prefers-reduced-motion:\s*reduce/);
  assert.doesNotMatch(interactive,/dangerouslySetInnerHTML|eval\(/);
});
test("SITE02: new CSS does not install global root/body styles or scripts",()=>{
  assert.match(css,/\.v82-home\s+\.h82-hero-grid/);
  assert.doesNotMatch(css,/^(?:body|html|:root)\b/m);
  assert.match(css,/@media\s*\(max-width:640px\)/);
  assert.doesNotMatch(content,/<script\b|<iframe\b/i);
});


test("SITE02-FIX01: the desktop hero keeps the full window inside the centered grid, aligned with the header, without page scaling",()=>{
  const desktop=css.slice(css.lastIndexOf("@media (min-width:1101px)"));
  // The hero grid shares the header row's width so both edges line up.
  const header=readFileSync(new URL("../app/site-v82.css",import.meta.url),"utf8");
  assert.doesNotMatch(desktop,/1600px/);
  // Header, sections and footer share one content column.
  assert.match(header,/--v82-content:min\(1320px,calc\(100% - 48px\)\)/);
  assert.match(header,/\.v82-wrap,[\s\S]*?\.v82-home \.h82-hero-grid,[\s\S]*?width:var\(--v82-content\)!important/);
  assert.match(desktop,/\.h82-hero \.h82-win\{width:100%\}/);
  assert.match(desktop,/min-height:100svh/);
  assert.doesNotMatch(desktop,/\bzoom\s*:|transform\s*:\s*scale\(/);
  assert.match(css,/@media \(max-width:1100px\)\{\s*\.v82-home \.h82-hero-grid\{grid-template-columns:1fr/);
});
