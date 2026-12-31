import {clientIp} from "./clientIp.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmSync,existsSync,statSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {looksAutomated,normalizeLead,normalizeLeadWhatsApp,validateLead} from "./leadCapture.ts";
import {forwardLead,leadsFile,rateLimited} from "./leadStore.ts";
import {classifyClick,consentBootstrap} from "./analytics.ts";

const read=(p:string)=>readFileSync(p,"utf8");
const valid={name:"Ana Souza",email:"ana@obra.com.br",whatsapp:"(43) 99999-1111",consent:true,kind:"demo",page:"/demo",elapsedMs:9000};

test("LEADS: name, e-mail and WhatsApp are required, with consent",()=>{
  assert.deepEqual(validateLead(valid),{});
  const e=validateLead({name:" ",email:"x@y",whatsapp:"1234",consent:false});
  assert.deepEqual(Object.keys(e).sort(),["consent","email","name","whatsapp"]);
  for(const ok of ["(43) 99999-1111","43999991111","+55 43 99999-1111","5543999991111","(11) 3333-4444"])assert.notEqual(normalizeLeadWhatsApp(ok),"",ok);
  assert.equal(normalizeLeadWhatsApp("(43) 99999-1111"),"5543999991111");
  for(const bad of ["","12345","(00) 99999-1111","abc"])assert.equal(normalizeLeadWhatsApp(bad),"",bad);
});

test("LEADS: stored fields are cleaned, bounded and limited to known options",()=>{
  const lead=normalizeLead({...valid,name:"  Ana \n Souza ",email:"ANA@Obra.com.br",segment:"Hacker",size:"11–30",message:"a".repeat(2000),page:"//evil.test",kind:"x"});
  assert.equal(lead.name,"Ana Souza");assert.equal(lead.email,"ana@obra.com.br");assert.equal(lead.whatsapp,"5543999991111");
  assert.equal(lead.segment,"");assert.equal(lead.size,"11–30");assert.equal(lead.message.length,1000);assert.equal(lead.page,"");assert.equal(lead.kind,"demo");
  assert.equal(looksAutomated({website:"http://spam"}),true);assert.equal(looksAutomated({elapsedMs:800}),true);assert.equal(looksAutomated({elapsedMs:6000}),false);
});

test("LEADS: /api/leads registers the lead on disk, same origin only",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"leads-")),file=join(dir,"sub","leads.jsonl");
  process.env.LEADS_FILE=file;delete process.env.LEAD_WEBHOOK_URL;
  const {POST,GET}=await import("../app/api/leads/route.ts");
  const req=(body:unknown,headers:Record<string,string>={})=>new Request("http://localhost:3000/api/leads",{method:"POST",
    headers:{"content-type":"application/json",host:"localhost:3000",origin:"http://localhost:3000","x-forwarded-for":`10.0.0.${Math.floor(Math.random()*250)}`,...headers},body:JSON.stringify(body)});
  try{
    assert.equal((await POST(req(valid,{origin:"https://evil.test"}))).status,403);
    assert.equal(existsSync(file),false);
    const bad=await POST(req({...valid,email:"nope"}));assert.equal(bad.status,422);assert.ok((await bad.json()).errors.email);
    const bot=await POST(req({...valid,website:"x"}));assert.equal(bot.status,200);assert.equal(existsSync(file),false);
    const ok=await POST(req({...valid,company:"Obra & Cia"}));assert.equal(ok.status,201);
    const body=await ok.json();assert.equal(body.accepted,true);assert.match(body.id,/^[0-9a-f-]{36}$/);
    const lines=read(file).trim().split("\n");assert.equal(lines.length,1);
    const saved=JSON.parse(lines[0]);assert.equal(saved.email,"ana@obra.com.br");assert.equal(saved.company,"Obra & Cia");assert.equal(saved.id,body.id);assert.ok(saved.receivedAt);
    assert.equal(statSync(file).mode&0o077,0,"only the site user reads the file");
    assert.equal(GET().status,405);
  }finally{rmSync(dir,{recursive:true,force:true});delete process.env.LEADS_FILE;}
});

test("LEADS: rate limit, webhook is best effort and default file stays out of git",async()=>{
  const key="test-"+Math.random();for(let i=0;i<5;i++)assert.equal(rateLimited(key,1000),false);assert.equal(rateLimited(key,1000),true);assert.equal(rateLimited(key,1000+11*60_000),false);
  const record={id:"1",receivedAt:"",userAgent:"",referrer:"",...normalizeLead(valid)};
  assert.equal(await forwardLead(record,{}),"skipped");assert.equal(await forwardLead(record,{LEAD_WEBHOOK_URL:"http://insecure"}),"skipped");
  let sent:RequestInit|undefined;
  assert.equal(await forwardLead(record,{LEAD_WEBHOOK_URL:"https://hook.example",LEAD_WEBHOOK_TOKEN:"t"},(async(_u:string,init:RequestInit)=>{sent=init;return new Response("{}");}) as unknown as typeof fetch),"sent");
  assert.equal((sent?.headers as Record<string,string>).Authorization,"Bearer t");
  assert.equal(await forwardLead(record,{LEAD_WEBHOOK_URL:"https://hook.example"},(async()=>{throw new Error("down");}) as unknown as typeof fetch),"failed");
  assert.match(leadsFile({}),/\.data\/leads\.jsonl$/);assert.match(read(".gitignore"),/^\.data\/$/m);
});

test("LEADS: every lead form posts to /api/leads; there is no screen that lists leads (no CRM in the site)",()=>{
  for(const f of ["src/components/DemoForm.tsx","src/components/v82-extra/PricingDialogs.tsx"]){const s=read(f);assert.match(s,/fetch\("\/api\/leads"/,f);assert.match(s,/generate_lead/,f);}
  assert.match(read("src/components/DemoForm.tsx"),/name="website"/);
  const route=read("src/app/api/leads/route.ts");assert.doesNotMatch(route,/readFile|createReadStream/);
});

test("MEASUREMENT: GTM and GA4 on every page, consent first, clicks classified",()=>{
  const layout=read("src/app/layout.tsx");
  assert.match(layout,/consentBootstrap\(ga\)/);assert.match(layout,/googletagmanager\.com\/gtm\.js\?id=/);assert.match(layout,/googletagmanager\.com\/ns\.html\?id=/);assert.match(layout,/gtag\/js\?id=/);
  assert.ok(layout.indexOf("consentBootstrap")<layout.indexOf("gtm.js"),"consent defaults run before the tags");
  const boot=consentBootstrap("G-Y100707JE8");
  assert.match(boot,/analytics_storage:c==='granted'\?'granted':'denied'/);assert.match(boot,/ad_storage:'denied'/);assert.match(boot,/gtag\('config',"G-Y100707JE8"\)/);
  assert.match(read("src/lib/analytics.ts"),/GTM-M86RFWPC/);assert.match(read("src/lib/analytics.ts"),/G-Y100707JE8/);
  const o="https://drtasks.com.br";
  assert.equal(classifyClick("https://wa.me/5543999999999?text=oi",o),"whatsapp_click");assert.equal(classifyClick("/demo",o),"demo_click");
  assert.equal(classifyClick("/checkout#a",o),"plan_click");assert.equal(classifyClick("/blog",o),null);assert.equal(classifyClick("https://example.org",o),null);
});
test("o limite de envios conta por visitante, também atrás da Cloudflare, e não aceita endereço forjado",()=>{
  const ip=(h:Record<string,string>)=>clientIp(new Headers(h));
  assert.equal(ip({"x-forwarded-for":"203.0.113.7, 172.69.138.136","cf-connecting-ip":"203.0.113.7"}),"203.0.113.7");
  assert.equal(ip({"x-forwarded-for":"1.1.1.1, 198.51.100.9","cf-connecting-ip":"1.1.1.1"}),"198.51.100.9");
  assert.equal(ip({"x-forwarded-for":"2606:4700::1","cf-connecting-ip":"2001:db8::5"}),"2001:db8::5");
  assert.equal(ip({}),"local");
});
