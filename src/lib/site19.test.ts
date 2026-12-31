import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {execFileSync,spawnSync} from "node:child_process";
import {noticeAcknowledged,acknowledgeNotice,resetNotice,COOKIE_NOTICE_KEY} from "./site19Cookies.ts";
import {resolveV82} from "./siteV82.ts";

const read=(p:string)=>readFileSync(p,"utf8");
test("SITE19 remembers only notice dismissal and permits revocation",()=>{
  const map=new Map<string,string>(),storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
  assert.equal(noticeAcknowledged(storage),false);
  assert.equal(acknowledgeNotice(storage),true);
  assert.deepEqual([...map],[[COOKIE_NOTICE_KEY,"acknowledged"]]);
  assert.equal(noticeAcknowledged(storage),true);
  assert.equal(resetNotice(storage),true);
  assert.equal(noticeAcknowledged(storage),false);
  storage.setItem(COOKIE_NOTICE_KEY,"other");assert.equal(noticeAcknowledged(storage),false);
});
test("SITE19 storage blocked by browser never crashes or claims persistence",()=>{
  const fail=()=>{throw new Error("storage denied");};
  const storage={getItem:fail,setItem:fail,removeItem:fail};
  for(const s of [storage,null]){
    assert.equal(noticeAcknowledged(s),false);assert.equal(acknowledgeNotice(s),false);assert.equal(resetNotice(s),false);
  }
});
test("SITE19 consent: measurement only after the visitor accepts, no advertising",()=>{
  const component=read("src/components/site19/CookieNotice.tsx");
  assert.match(component,/Medição de audiência/);assert.match(component,/Publicidade/);assert.match(component,/Não usada/);
  assert.match(component,/Aceitar medição/);assert.match(component,/Só o essencial/);assert.match(component,/updateConsent\(choice==="granted"\)/);
  assert.doesNotMatch(component,/fetch\(|document\.cookie|fbq\(|<script\b/);
  assert.match(read("src/app/layout.tsx"),/<CookieNotice\s*\/>/);
  assert.doesNotMatch(read("src/app/layout.tsx"),/InstitutionalAttribution/);
  assert.match(read("src/app/cookies/page.tsx"),/index:false/);
});
test("SITE19 all 25 editorial articles have working internal contact CTA, no recipient-less WhatsApp",()=>{
  const raw=read("src/lib/site17/articles.json");
  assert.equal(Object.keys(JSON.parse(raw)).length,25);
  assert.doesNotMatch(raw,/wa\.me\/\?text/);
  assert.equal((raw.match(/Avise nossa equipe/g)||[]).length,25);
  assert.doesNotMatch(read("src/components/site17/EditorialPage.tsx"),/\?\?"\/funcionalidades"/);
});
test("SITE19 global security headers retain scoped download sandbox and both distDirs",()=>{
  const result=JSON.parse(execFileSync(process.execPath,["--input-type=module","-e",'import c from "./next.config.mjs";const out=[];for(const phase of ["phase-development-server","phase-production-build"]){const v=c(phase);out.push({distDir:v.distDir,headers:await v.headers(),redirects:await v.redirects()});}console.log(JSON.stringify(out));'],{encoding:"utf8"}));
  assert.equal(result[0].distDir,".next-dev");assert.equal(result[1].distDir,".next");
  for(const v of result){
   const rule=v.headers.find((x:{source:string})=>x.source==="/:path*");
   const headers=Object.fromEntries(rule.headers.map((x:{key:string;value:string})=>[x.key,x.value]));
   assert.equal(headers["X-Content-Type-Options"],"nosniff");assert.equal(headers["Referrer-Policy"],"strict-origin-when-cross-origin");
   const download=v.headers.find((x:{source:string})=>x.source==="/site17/downloads/:file");
   assert.ok(download.headers.some((x:{key:string;value:string})=>x.key==="Content-Security-Policy"&&x.value.includes("sandbox")));
   assert.equal(v.redirects.length,74);
  }
});
test("SITE19 legacy route resolver rejects inherited property names and preserves real aliases",()=>{
  for(const name of ["__proto__","constructor","toString","hasOwnProperty","unknown.html"])assert.equal(resolveV82(name),undefined);
  assert.equal(resolveV82("sobre.html"),"/sobre");
});
test("SITE19 HTTP smoke refuses external or credentialed URLs",()=>{
  for(const url of ["https://drtasks.com.br","http://example.org","http://user:secret@localhost:3099","http://localhost:3099/other"]){
    const out=spawnSync(process.execPath,["scripts/site19-smoke.mjs",url],{encoding:"utf8"});assert.equal(out.status,2);
  }
});
