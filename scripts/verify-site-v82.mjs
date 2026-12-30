// Read-only smoke test against a locally running production build; never submits forms or opens the app origin.
import { readFileSync, readdirSync } from "node:fs";
const origin = new URL(process.argv[2] ?? "http://localhost:3000");
if (!["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname) || !["http:","https:"].includes(origin.protocol) || origin.username || origin.password) throw new Error("Use a URL local do site institucional.");
const readPages = dir => readdirSync(dir).filter(f=>f.endsWith(".json")).map(f=>JSON.parse(readFileSync(`${dir}/${f}`,"utf8")));
const pages=[{path:"/",draft:false},{path:"/login",draft:true},...readPages("src/lib/v82-pages"),...readPages("src/lib/v82-extra")];
const get=path=>fetch(new URL(path,origin),{redirect:"manual",signal:AbortSignal.timeout(20000)});
let failed=0;
for(const page of pages){
 const path=page.key==="404"?"/__site09_pagina_inexistente__":page.path;
 try{
  const response=await get(path),html=await response.text();
  const expected=page.key==="404"?404:200;
  if(response.status!==expected)throw new Error(`HTTP ${response.status}, esperado ${expected}`);
  if(!/<h1\b/i.test(html))throw new Error("Título principal ausente");
  if(page.draft&&!/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)&&!/<meta\b[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(html))throw new Error("Noindex ausente");
  if(path==="/login"&&/<input\b[^>]*type=["']password/i.test(html))throw new Error("O institucional não deve coletar senhas");
  console.log(`PASS ${path}`);
 }catch(error){failed++;console.error(`FAIL ${path}: ${error.message}`);}
}
try{
 const response=await get("/sitemap.xml"),xml=await response.text();if(response.status!==200)throw new Error(`HTTP ${response.status}`);
 for(const page of pages){if(page.draft && new RegExp(`<loc>[^<]*${page.path.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}</loc>`).test(xml))throw new Error(`Rota não indexável no sitemap: ${page.path}`);}
 console.log("PASS /sitemap.xml");
}catch(error){failed++;console.error(`FAIL /sitemap.xml: ${error.message}`);}
console.log(`${pages.length+1-failed}/${pages.length+1} verificações aprovadas`);process.exitCode=failed?1:0;
