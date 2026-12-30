// Offline integrity audit. No third-party requests, no credentials or environment values.
import assert from "node:assert/strict";
import {readFileSync,existsSync,statSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve,sep} from "node:path";
import {files,json,reference,editorial,pages,aliases,redirects,downloads,podcasts,noindex} from "./site19-inventory.mjs";
const read=p=>readFileSync(p,"utf8");
const hash=p=>createHash("sha256").update(readFileSync(p)).digest("hex");
const issues=[];
const check=(condition,label)=>{if(!condition)issues.push(label);};
const publicRoot=resolve("public");
function localAsset(path){
 try{const target=resolve("public","."+decodeURIComponent(path));return target.startsWith(publicRoot+sep)&&existsSync(target)&&statSync(target).isFile();}catch{return false;}
}
check(reference.length===73,"reference count");
check(reference.filter(p=>p.state==="existing").length===72,"implemented reference count");
check(reference.filter(p=>p.state==="not-found").length===1,"404 reference");
check(editorial.articles.length===25&&editorial.materials.length===40&&editorial.episodes.length===10,"editorial inventory");
check(aliases.size===74,"legacy aliases");
for(const [source,dest] of redirects)check(pages.includes(dest),"Redirect without actual destination: "+source);
for(const route of pages){
 const prefix=route.split("/").slice(0,2).join("/");
 const file="src/app"+(route==="/"?"":route)+"/page.tsx";
 check(existsSync(file)||["/blog","/materiais-gratuitos","/funcionalidades","/segmentos"].includes(prefix)&&existsSync("src/app"+prefix+"/[slug]/page.tsx"),"Page source missing: "+route);
}
const verified=new Map();
for(const [key,digest] of Object.entries(json("scripts/site-v82-assets.json")))verified.set("/v82/"+key,{sha256:digest});
for(const entry of Object.values(json("scripts/site12-assets.json").assets)){
 const previous=verified.get("/"+entry.target);
 if(previous)check(previous.sha256===entry.sha256,"Conflicting hash: "+entry.target);
 verified.set("/"+entry.target,entry);
}
for(const [slug,entry] of Object.entries(json("src/lib/site18/clips.json")))verified.set("/site18/podcast/"+slug+".mp3",entry);
for(const [path,entry] of verified){
 if(!localAsset(path)){issues.push("Asset missing: "+path);continue;}
 const file="public"+path;
 check(hash(file)===entry.sha256,"Hash mismatch: "+path);
 if(entry.bytes!==undefined)check(statSync(file).size===entry.bytes,"Size mismatch: "+path);
}
for(const path of downloads)check(localAsset(path)&&statSync("public"+path).size>20,"Download missing: "+path);
check(downloads.length===30&&new Set(downloads).size===30,"downloads count");
check(podcasts.length===10&&new Set(podcasts).size===10,"podcast count");

let count=0,external=0;
function inspectUrl(value,file){
 count++;
 if(value.startsWith("#"))return;
 if(/^https?:\/\//i.test(value)){
  external++;
  try{const url=new URL(value);check(!url.username&&!url.password,"Credentials in URL: "+file);check(!(url.hostname==="wa.me"&&!/^\/[1-9]\d{7,14}\/?$/.test(url.pathname)),"Recipient-less WhatsApp: "+file);}catch{issues.push("Invalid URL: "+file);}
  return;
 }
 if(/^(mailto:|tel:)/i.test(value)){external++;return;}
 if(!value.startsWith("/")||value.startsWith("//")){issues.push("Non-local or unsafe reference: "+file+" "+value.slice(0,100));return;}
 try{const p=new URL(value,"https://audit.invalid").pathname;check(pages.includes(p)||redirects.has(p)||localAsset(p),"Unresolved internal reference: "+file+" "+p);}
 catch{issues.push("Malformed path: "+file);}
}
function examineHtml(value,path){
 if(typeof value==="string"&&/<[a-z][\s\w/>]/i.test(value)){
  check(!/<(?:script|iframe|object|embed|form)\b|\son[a-z]+\s*=|(?:href|src)\s*=\s*["']\s*(?:javascript:|data:|\/\/)/i.test(value),"Unsafe HTML: "+path);
  for(const m of value.matchAll(/\b(?:href|src|poster)\s*=\s*["']([^"']+)["']/gi))inspectUrl(m[1].replace(/&amp;/g,"&"),path);
 }else if(Array.isArray(value))for(const v of value)examineHtml(v,path);
 else if(value&&typeof value==="object")for(const v of Object.values(value))examineHtml(v,path);
}
for(const dir of ["src/lib/v82-pages","src/lib/v82-extra","src/lib/site17"])for(const p of files(dir).filter(p=>p.endsWith(".json")))examineHtml(json(p),p);
for(const path of files("src/app").concat(files("src/components")).filter(p=>p.endsWith(".tsx"))){
 for(const m of read(path).matchAll(/\b(?:href|src|poster)=["'](\/[^"']+)["']/g))inspectUrl(m[1],path);
}
check(!existsSync("src/lib/institutionalGateway.ts")&&!existsSync("src/components/useInstitutionalIntake.ts"),"Legacy capture still present");
for(const p of ["src/components/DemoForm.tsx","src/components/v82-extra/InstitutionalIntakeMount.tsx","src/lib/retiredIntake.ts"])check(!/\bfetch\(|INSTITUTIONAL_CRM_|sessionStorage|upload/i.test(read(p)),"Unexpected capture/transport: "+p);
check(!read("src/lib/januaryCampaign.ts").includes("lista.drtasks.com.br"),"Legacy landing still present");
check(!read("src/components/site17/EditorialPage.tsx").includes('??"/funcionalidades"'),"Missing fallback route");
check(noindex.has("/checkout")&&noindex.has("/privacidade")&&noindex.has("/termos"),"Draft index protection");

console.log(JSON.stringify({referencePages:reference.length,legacyRedirects:aliases.size,publicPageSources:pages.length,articles:editorial.articles.length,materials:editorial.materials.length,podcasts:podcasts.length,verifiedMedia:verified.size,downloads:downloads.length,checkedReferences:count,externalReferencesNotFetched:external,errors:issues.length},null,2));
for(const i of issues)console.error("FAIL",i);
assert.equal(issues.length,0,"SITE19 audit failed");
console.log("SITE19: auditoria estática aprovada. Não equivale à homologação em navegador ou à aprovação comercial/jurídica.");
