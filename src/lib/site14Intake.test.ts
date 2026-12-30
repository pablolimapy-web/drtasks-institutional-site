import test from "node:test";
import assert from "node:assert/strict";
import {existsSync,readFileSync} from "node:fs";
import {retiredIntakeResponse} from "./retiredIntake.ts";
import {GET,POST} from "../app/api/leads/route.ts";
import {POST as EVA_POST} from "../app/api/eva/lead/route.ts";
import {contactChannels,contactDraft,normalizeContactEmail} from "./institutionalChannels.ts";

const read=(p:string)=>readFileSync(p,"utf8");
test("SITE19 replaces SITE14: legacy intake is permanently closed independent of environment",async()=>{
  for(const handler of [GET,POST,EVA_POST,retiredIntakeResponse]){
    const result=handler();assert.equal(result.status,410);assert.equal(result.headers.get("Cache-Control"),"no-store");assert.equal((await result.json()).accepted,false);
  }
  assert.doesNotMatch(read("src/lib/retiredIntake.ts"),/fetch\(|process\.env|\.json\(\).*request/);
  assert.equal(existsSync("src/lib/institutionalGateway.ts"),false);
  assert.equal(existsSync("src/components/useInstitutionalIntake.ts"),false);
});
test("SITE19 direct contact allows validated WhatsApp/email only and official fallback",()=>{
  const empty=contactChannels("demo",{});assert.equal(empty.length,1);assert.equal(empty[0].href,"https://www.instagram.com/drtasksbr/");
  for(const value of ["", "https://evil.test", "+00 123456789", "12345"])assert.equal(contactChannels("contact",{whatsapp:value}).length,1);
  const channels=contactChannels("partner",{whatsapp:"+55 (43) 99999-9999",commercialEmail:"contato@example.org"});
  assert.equal(channels.length,3);assert.match(channels[0].href,/^https:\/\/wa\.me\/5543999999999\?text=/);assert.match(channels[1].href,/^mailto:contato@example.org\?subject=/);
  for(const bad of ["x@y","x@y.com?bcc=bad","x@y.com\nBcc:x@y.com","javascript:alert(1)"])assert.equal(normalizeContactEmail(bad),"");
});
test("SITE19 career contact stays unavailable unless a dedicated approved channel is configured",()=>{
  for(const c of [{},{commercialEmail:"commercial@example.org",whatsapp:"5543999999999"},{careersEmail:"jobs@example.org"},{careersEnabled:"true",careersEmail:"bad"}])assert.deepEqual(contactChannels("career",c),[]);
  const c=contactChannels("career",{careersEnabled:"true",careersEmail:"jobs@example.org"});
  assert.equal(c.length,1);assert.match(c[0].href,/^mailto:jobs@example.org\?/);
});
test("SITE19 prepares an optional local draft without copying answers to a channel URL",()=>{
  const draft=contactDraft("demo","Construção civil","1–10","Detalhe local");
  assert.match(draft,/Detalhe local/);assert.match(draft,/Segmento: Construção civil/);
  assert.ok(!contactChannels("demo",{whatsapp:"5543999999999"}).some(c=>c.href.includes("Detalhe")));
  assert.match(read("src/components/DemoForm.tsx"),/navigator\.clipboard\.writeText\(draft\)/);
  assert.doesNotMatch(read("src/components/DemoForm.tsx"),/fetch\(|sessionStorage|localStorage|transport\.submit/);
});
test("SITE19 partners and careers are preview-only, no uploaded applicant data or receipt",()=>{
  const mount=read("src/components/v82-extra/InstitutionalIntakeMount.tsx");
  assert.match(mount,/createPortal/);assert.doesNotMatch(mount,/type="file"|fetch\(|transport\.submit|FormData/);
  for(const page of ["parceiros","carreiras"]){const d=JSON.parse(read("src/lib/v82-extra/"+page+".json"));assert.match(d.html,/data-site14-intake/);assert.equal(d.draft,true);}
});
