import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { appAccessLinks } from "./appAccess.ts";
import { blueprint } from "../components/login-v82/blueprint.ts";
const read=(path:string)=>readFileSync(path,"utf8");
test("SITE08: real app routes resolve without credentials or arbitrary redirect schemes",()=>{
 assert.deepEqual(appAccessLinks("https://app.drtasks.com.br"),{login:"https://app.drtasks.com.br/login",recovery:"https://app.drtasks.com.br/forgot-password"});
 assert.equal(appAccessLinks("http://localhost:8000/")?.login,"http://localhost:8000/login");
 assert.equal(appAccessLinks("https://example.com/app/")?.recovery,"https://example.com/app/forgot-password");
 for(const value of ["javascript:alert(1)","//example.com","http://example.com","https://a:b@example.com","https://example.com/?redirect=https://evil.example","https://example.com/#login",""]) assert.equal(appAccessLinks(value),null,value);
});
test("SITE08: public access screen never collects passwords, OTP or simulated credentials",()=>{
 const ui=read("src/components/login-v82/LoginAccess.tsx"), route=read("src/app/login/page.tsx");
 assert.match(ui,/href=\{links\.login\}/);assert.match(ui,/href=\{links\.recovery\}/);
 assert.doesNotMatch(ui,/<(?:input|form)\b|fetch\(|sessionStorage|document\.cookie|window\.LOGIN/);
 assert.match(route,/configuredAppAccess\(process\.env,site\.appUrl\)/);assert.match(route,/index: false, follow: false/);
 assert.match(read("src/app/app/page.tsx"),/redirect\("\/login"\)/);
});
test("SITE08: original SVG and scoped drawing, no prototype auth script",()=>{
 assert.match(blueprint,/<svg\b/);for(const id of ["trol","cabo","cac"])assert.ok(blueprint.includes(`id="${id}"`));
 assert.doesNotMatch(blueprint,/<(?:script|iframe|object|embed|form)\b|\son\w+\s*=|javascript:/i);
 const css=read("src/components/login-v82/login.css");assert.match(css,/38\.2%/);assert.match(css,/max-width:900px/);assert.match(css,/prefers-reduced-motion/);assert.doesNotMatch(css,/^(body|html|:root)\b/m);
 const ui=read("src/components/login-v82/LoginAccess.tsx");for(const term of ["cancelAnimationFrame","observer?.disconnect()","document.hidden","removeEventListener","Pausar animação"])assert.ok(ui.includes(term),term);
});
test("SITE09: plan preview is reachable, draft and checkout remain noindex",()=>{
 assert.doesNotMatch(read("next.config.mjs"),/source:\s*["']\/planos["']/);assert.ok(existsSync("src/app/planos/page.tsx"));
 assert.match(read("src/app/checkout/page.tsx"),/index: false, follow: false/);
 const sitemap=read("src/app/sitemap.ts");assert.match(sitemap,/publishedRoutes\.filter/);assert.match(sitemap,/v82Pages\.map/);assert.match(sitemap,/new Set\(\["\/login"\]\)/);for(const p of ["/planos","/privacidade","/termos"])assert.ok(sitemap.includes(`"${p}"`),p);
});
test("SITE09: 45 reference pages have local route inventory and all staged media are present",()=>{
 const all=[...readdirSync("src/lib/v82-pages").map(f=>`src/lib/v82-pages/${f}`),...readdirSync("src/lib/v82-extra").map(f=>`src/lib/v82-extra/${f}`)];assert.equal(all.length+2,45);
 const assets=JSON.parse(read("scripts/site-v82-assets.json")) as Record<string,string>;
 for(const file of Object.keys(assets))assert.ok(existsSync(`public/v82/${file}`),file);
 for(const file of all){const page=JSON.parse(read(file)) as {path:string;key:string};const isDynamic=file.includes("v82-pages/");const route=isDynamic?`src/app/${page.path.split("/")[1]}/[slug]/page.tsx`:page.key==="404"?"src/app/not-found.tsx":`src/app${page.path}/page.tsx`;assert.ok(existsSync(route),route);}
 assert.ok(existsSync("src/app/login/page.tsx"));assert.ok(existsSync("src/app/page.tsx"));
});
