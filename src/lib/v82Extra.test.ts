import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import test from "node:test";
import { checkoutExtras } from "./v82ExtraData.ts";
import { checkoutMonthly, separateCosts, partnerEstimate } from "../components/v82-extra/extraMath.ts";
import { resolveV82 } from "./siteV82.ts";
const read=(path:string)=>readFileSync(path,"utf8");
const pages=readdirSync("src/lib/v82-extra").map(f=>JSON.parse(read(`src/lib/v82-extra/${f}`)) as {key:string;path:string;title:string;description:string;html:string;draft:boolean});
const manifest=JSON.parse(read("scripts/site-v82-assets.json")) as Record<string,string>;
test("SITE05/06/07: ten reference pages, real Next routes and unique metadata",()=>{
 assert.equal(pages.length,10);assert.equal(new Set(pages.map(p=>p.path)).size,10);
 for(const p of pages){assert.ok(p.title&&p.description);assert.equal((p.html.match(/<h1\b/g)||[]).length,1,p.key);assert.ok(existsSync(p.key==="404"?"src/app/not-found.tsx":`src/app${p.path}/page.tsx`));if(!["404","obrigado"].includes(p.key))assert.equal(resolveV82(`${p.key}.html`),p.path);}
 assert.equal(resolveV82("parceiros.html#contadores"),"/parceiros#contadores");assert.equal(resolveV82("parceiros.html#embaixadores"),"/parceiros#embaixadores");
 assert.equal(resolveV82("parceiros.html#inscricao"),"/parceiros#inscricao");
});
test("SITE05/06/07: original media and scoped styles, no raw prototype scripts or inline handlers",()=>{
 for(const p of pages){const css=read(`public/v82-pages/${p.key}.css`);assert.ok(css.includes(`.v82-extra[data-page="${p.key}"]`));assert.doesNotMatch(css,/^(body|html|:root)\b/m);assert.doesNotMatch(p.html,/<(?:script|iframe|object|embed|form)\b|\son[a-z]+\s*=|javascript:/i,p.key);for(const [,asset] of (p.html+css).matchAll(/\/v82\/((?:img|vid|fonts)\/[\w.-]+)/g)){assert.ok(manifest[asset],asset);if(existsSync("public/v82"))assert.ok(existsSync(`public/v82/${asset}`),asset);}}
});
test("SITE05: the 7 IA requests of the v82 prototype have real screens, narration, routes and selection geometry",()=>{
 const ia=JSON.parse(read("src/lib/v82IaData.json")) as {scenes:{key:string;name:string;href:string;image:string;question:string;answer:string}[];boxes:number[][][];voice:{scenes:string[];end:string}};
 assert.deepEqual(ia.scenes.map(s=>s.key),["bancos","nfse","contrato","emails","cotacao","medicoes","nfs"]);
 assert.equal(ia.boxes.length,7);assert.equal(ia.voice.scenes.length,7);assert.ok(existsSync(`public${ia.voice.end}`));
 const html=pages.find(p=>p.key==="ia")!.html;assert.equal((html.match(/role="tab"/g)||[]).length,7);
 for(const [i,s] of ia.scenes.entries()){assert.ok(existsSync(`public${s.image}`),s.image);assert.ok(existsSync(`public${ia.voice.scenes[i]}`));assert.ok(s.question&&s.answer);assert.ok(existsSync(`src/lib/v82-pages/func-${s.href.split("/").at(-1)}.json`),s.href);assert.ok(ia.boxes[i].length>0);for(const b of ia.boxes[i])assert.equal(b.length,6)}
});
test("SITE05: IA demo keeps the prototype timings and final state for reduced motion",()=>{
 const motion=read("src/components/v82-extra/iaMotion.ts"),css=read("public/v82-pages/ia.css");
 assert.match(motion,/type: 26, think: 350, swarm: 3200, answer: 3400, done: 1900, next: 4200, click: 250, box: 980/);
 assert.match(motion,/threshold: \.35/);assert.match(motion,/if \(red \|\| full\)/);assert.match(motion,/drt-audio/);
 for(const k of ["ixBx","ixCk","ixOk","iaDn","iaW","iaQ","iaTab","sndP"])assert.match(css,new RegExp(`@keyframes v82ia-${k}\\{`),k);
 assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);assert.doesNotMatch(css,/\.eva|header\.top|footer/);
});
test("SITE06: price reference, extras, users and separate-tool estimates",()=>{
 assert.equal(checkoutExtras.length,8);assert.equal(checkoutMonthly("a",[],0),399);assert.equal(checkoutMonthly("m",[109,69],2),735);assert.equal(checkoutMonthly("a",[],-5),399);assert.equal(checkoutMonthly("a",[],100),3270);assert.deepEqual(separateCosts([60,99,69,60],"a"),{total:3456,annual:3456});assert.deepEqual(separateCosts([60],"m"),{total:60,annual:720});
});
test("SITE07: partner example uses 399 * 30% * 6, not a guaranteed commission",()=>{assert.equal(partnerEstimate(10).monthly,1197);assert.equal(partnerEstimate(10).sixMonths,7182);assert.equal(partnerEstimate(0).sixMonths,0);});
test("SITE06/07: draft commercial and legal pages are noindex; no simulated payment or applicant data collection",()=>{
 for(const name of ["precos","contratar","parceiros","carreiras","privacidade","termos"]){const p=pages.find(x=>x.key===name)!;assert.equal(p.draft,true);assert.match(p.html,/v82-preview-note/);}
 for(const name of ["contratar","parceiros","carreiras"]){const html=pages.find(x=>x.key===name)!.html;for(const tag of html.match(/<(?:input|select|textarea)\b[^>]*>/g)||[]){if(/name="extra"|id="paN"/.test(tag))continue;assert.match(tag,/\bdisabled\b/,tag);}assert.doesNotMatch(html,/Inscrição recebida\.|Candidatura recebida\./);}
 assert.match(read("src/components/v82-extra/V82ExtraPage.tsx"),/robots:\{index:false,follow:true\}/);assert.doesNotMatch(read("src/components/v82-extra/extraMotion.ts"),/fetch\(|eval\(|new Function\(/);
});
test("SITE19: direct thank-you visit is neutral; no obsolete receipt can be shown",()=>{
 assert.match(pages.find(p=>p.key==="obrigado")!.html,/Obrigado pelo interesse/);assert.doesNotMatch(pages.find(p=>p.key==="obrigado")!.html,/Pedido recebido\./);
 assert.doesNotMatch(read("src/components/DemoForm.tsx"),/drtasks-demo-receipt|href="\/obrigado"/);
 assert.doesNotMatch(read("src/components/v82-extra/extraMotion.ts"),/drtasks-demo-receipt|Pedido recebido/);
});
test("SITE05/07: interactions dispose timers, observers and listeners",()=>{const motion=read("src/components/v82-extra/extraMotion.ts")+read("src/components/v82-extra/iaMotion.ts");for(const term of ["AbortController","clearTimeout","disconnect()","abort.abort()","prefers-reduced-motion: reduce","document.hidden"])assert.ok(motion.includes(term));});
