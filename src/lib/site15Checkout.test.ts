import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {calculateQuote,catalog,checkoutConfig,checkoutLink,createCheckoutHandler,normalizeCnpj,OFFER_VERSION,publicCheckout,TERMS_VERSION,validateCart,validateCompany} from "./site15Checkout.ts";
import {appAccessLinks,configuredAppAccess} from "./appAccess.ts";
import {checkoutExtras} from "./v82ExtraData.ts";
import {basePrice,checkoutMonthly} from "../components/v82-extra/extraMath.ts";
const origin="https://drtasks.example",endpoint="https://app.example/api/site15/checkout",id="f4b5b6b1-e4f9-4a71-982e-66279d779ebd",providerId="c7b1c696-b27b-4d3d-80b9-d1c018e387f8";
const token="token".repeat(8),sandboxKey="sandbox-key".repeat(4);
const active={NODE_ENV:"production",SITE15_PUBLIC_ORIGIN:origin,SITE15_CHECKOUT_ENABLED:"true",SITE15_CHECKOUT_MODE:"backend",SITE15_ANNUAL_BILLING:"yearly",
 SITE15_BACKEND_ENDPOINT:endpoint,SITE15_BACKEND_TOKEN:token,SITE15_PRICE_APPROVED:"true",SITE15_APPROVED_OFFER_VERSION:OFFER_VERSION,SITE15_LEGAL_APPROVED:"true",SITE15_APPROVED_TERMS_VERSION:TERMS_VERSION,SITE15_BACKEND_WEBHOOK_READY:"true",SITE15_BACKEND_ENVIRONMENT:"production"};
const sandbox={NODE_ENV:"development",SITE15_PUBLIC_ORIGIN:origin,SITE15_CHECKOUT_ENABLED:"true",SITE15_CHECKOUT_MODE:"sandbox",SITE15_ANNUAL_BILLING:"yearly",SITE15_SANDBOX_API_KEY:sandboxKey};
const company={company:"Empresa teste",cnpj:"12.ABC.345/01DE-35",contact:"Pessoa Teste",email:"pessoa@example.com",whatsapp:"(43) 99999-9999"};
const cart={plan:"essential",period:"a",extras:["compras","estoque"],extraUsers:2};
const body={cart,eventId:id,version:OFFER_VERSION,termsVersion:TERMS_VERSION,acceptedChargeCents:635*1200,acceptedCycle:"YEARLY",consent:true,company,website:"",environment:"production"};
const request=(payload:unknown=body,from=origin,headers:Record<string,string>={})=>new Request(origin+"/api/checkout",{method:"POST",headers:{"content-type":"application/json",origin:from,...headers},body:JSON.stringify(payload)});
const goodReceipt={persisted:true,eventId:id,status:"awaiting_payment",provider:"asaas",environment:"production",version:OFFER_VERSION,chargeCents:762000,cycle:"YEARLY",checkoutId:providerId,url:"https://asaas.com/checkoutSession/show?id="+providerId};

test("SITE15 preço em centavos coincide com referência, extras e usuários, periodicidade explícita",()=>{
 assert.deepEqual(catalog.extras.map(e=>[e.id,e.cents]),checkoutExtras.map(e=>[e.id,e.valor*100]));
 assert.equal(catalog.monthlyCents,basePrice("m")*100);
 assert.equal(catalog.annualEquivalentCents,basePrice("a")*100);
 const annual=calculateQuote(validateCart(cart)!,"yearly");
 assert.equal(annual.monthlyCents,63500);assert.equal(annual.chargeCents,762000);assert.equal(annual.termMonths,12);
 assert.equal(annual.monthlyCents,checkoutMonthly("a",[109,69],2)*100);
 const monthly=calculateQuote(validateCart({...cart,period:"m"})!,"yearly");
 assert.equal(monthly.cycle,"MONTHLY");assert.equal(monthly.chargeCents,73500);
 const commitment=calculateQuote(validateCart(cart)!,"monthly-commitment");
 assert.equal(commitment.chargeCents,63500);assert.equal(commitment.termCents,762000);assert.equal(commitment.cycle,"MONTHLY");
});
test("SITE15 inválidos: extras duplicados/desconhecidos, oferta externa e limites",()=>{
 for(const bad of [{...cart,extraUsers:-1},{...cart,extraUsers:1.5},{...cart,extraUsers:100},{...cart,extraUsers:"2"},{...cart,extras:["compras","compras"]},{...cart,extras:["inventado"]},{...cart,plan:"premium"},{...cart,price:1},{...cart,period:"x"}])assert.equal(validateCart(bad),null);
 assert.deepEqual(validateCart({...cart,extras:["estoque","compras"]})?.extras,["compras","estoque"]);
 assert.throws(()=>calculateQuote({...cart,extraUsers:-1} as any,"yearly"));
});
test("SITE15 CNPJ numérico e alfanumérico, dados do responsável, sem campos extras",()=>{
 assert.equal(normalizeCnpj("12.ABC.345/01DE-35"),"12ABC34501DE35");assert.equal(normalizeCnpj("11.222.333/0001-81"),"11222333000181");
 for(const v of ["00.000.000/0000-00","12.ABC.345/01DE-36","<script>123456","11111111111111"])assert.equal(normalizeCnpj(v),null);
 assert.equal(validateCompany(company)?.whatsapp,"5543999999999");
 assert.equal(validateCompany({...company,card:"1234"}),null);assert.equal(validateCompany({...company,email:"invalid"}),null);
});
test("SITE15 pagamento desativado por padrão; produção exige aprovações; sandbox só dev",()=>{
 assert.equal(checkoutConfig({}).mode,"off");assert.equal(checkoutConfig(active).mode,"backend");assert.equal(checkoutConfig(sandbox).mode,"sandbox");
 for(const k of ["SITE15_PRICE_APPROVED","SITE15_APPROVED_OFFER_VERSION","SITE15_LEGAL_APPROVED","SITE15_APPROVED_TERMS_VERSION","SITE15_BACKEND_WEBHOOK_READY","SITE15_BACKEND_TOKEN","SITE15_ANNUAL_BILLING"])assert.equal(checkoutConfig({...active,[k]:""}).mode,"off");
 assert.equal(checkoutConfig({...sandbox,NODE_ENV:"production"}).mode,"off");
 assert.equal(checkoutConfig({...active,NODE_ENV:"development",SITE15_PUBLIC_ORIGIN:"http://localhost:3000"}).mode,"off");
 const serialized=JSON.stringify(publicCheckout(active));assert.ok(!serialized.includes(token)&&!serialized.includes(endpoint));
});
test("SITE15 rejeita links externos, credenciais e IDs divergentes",()=>{
 assert.ok(checkoutLink(goodReceipt.url,providerId,"production"));
 assert.ok(checkoutLink("https://sandbox.asaas.com/checkoutSession/show/"+providerId,providerId,"sandbox"));
 for(const url of ["https://asaas.com.evil.test/checkoutSession/show?id="+providerId,"https://asaas.com:9999/checkoutSession/show?id="+providerId,"https://a@asaas.com/checkoutSession/show?id="+providerId,"https://asaas.com/checkoutSession/show?id=wrong","https://asaas.com/checkoutSession/show?id="+providerId+"&return=evil","https://asaas.com/other?id="+providerId,"http://asaas.com/checkoutSession/show?id="+providerId])assert.equal(checkoutLink(url,providerId,"production"),null,url);
 assert.equal(checkoutLink(goodReceipt.url,providerId,"sandbox"),null);
});
test("SITE15 request fail closed, consentimento, preço alterado, origem e tamanho",async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;return Response.json(goodReceipt);};
 const h=createCheckoutHandler({env:active,fetchImpl});
 assert.equal((await createCheckoutHandler({env:{},fetchImpl})(request())).status,503);
 assert.equal((await h(request(body,"https://evil.example"))).status,403);
 assert.equal((await h(request(body,origin,{"sec-fetch-site":"cross-site"}))).status,403);
 assert.equal((await h(request({...body,consent:false}))).status,400);
 assert.equal((await h(request({...body,website:"bot"}))).status,400);
 assert.equal((await h(request({...body,acceptedChargeCents:1}))).status,409);
 assert.equal((await h(request({...body,acceptedCycle:"MONTHLY"}))).status,409);
 assert.equal((await h(request({...body,version:"old"}))).status,409);
 assert.equal((await h(request(body,origin,{"content-length":"100000"}))).status,413);
 assert.equal(calls,0);
});
test("SITE15 backend recebe cotação canônica, chave idempotente, token e retorna apenas encaminhamento",async()=>{
 const h=createCheckoutHandler({env:active,fetchImpl:async(url,options)=>{
   assert.equal(url,endpoint);assert.equal(options?.redirect,"error");
   const headers=new Headers(options?.headers);assert.equal(headers.get("authorization"),"Bearer "+token);assert.equal(headers.get("idempotency-key"),id);
   const payload=JSON.parse(String(options?.body));assert.equal(payload.quote.chargeCents,762000);assert.equal(payload.quote.monthlyCents,63500);assert.equal(payload.company.cnpj,"12ABC34501DE35");
   assert.equal(payload.source,"institucional");return Response.json(goodReceipt);
 }});
 const response=await h(request());assert.equal(response.status,200);const result=await response.json();assert.equal(result.status,"awaiting_payment");assert.equal(result.url,goodReceipt.url);assert.equal(result.chargeCents,762000);assert.ok(!("paid" in result));
});
test("SITE15 não confunde resposta 2xx, confirmação forjada, preço ou ambiente incorreto com checkout válido",async()=>{
 for(const result of [{ok:true},{...goodReceipt,persisted:false},{...goodReceipt,chargeCents:100},{...goodReceipt,status:"paid"},{...goodReceipt,environment:"sandbox"},{...goodReceipt,eventId:"other"},{...goodReceipt,url:"https://evil.test/"},{...goodReceipt,cycle:"MONTHLY"}]){
  const h=createCheckoutHandler({env:active,fetchImpl:async()=>Response.json(result)});
  assert.equal((await h(request())).status,503);
 }
 const broken=createCheckoutHandler({env:active,fetchImpl:async()=>{throw Error("offline");}});assert.equal((await broken(request())).status,503);
 const conflict=createCheckoutHandler({env:active,fetchImpl:async()=>new Response("",{status:409})});assert.equal((await conflict(request())).status,409);
});
test("SITE15 sandbox usa exclusivamente endpoint fixo, dados fictícios, idempotência local e link de teste",async()=>{
 let calls=0;
 const h=createCheckoutHandler({env:sandbox,now:()=>Date.parse("2026-12-28T12:00:00Z"),fetchImpl:async(url,options)=>{
  calls++;assert.equal(url,"https://api-sandbox.asaas.com/v3/checkouts");assert.equal(new Headers(options?.headers).get("access_token"),sandboxKey);
  const payload=JSON.parse(String(options?.body));assert.equal(payload.items[0].value,7620);assert.equal(payload.subscription.cycle,"YEARLY");assert.equal(payload.externalReference,"site15-test-"+id);
  assert.ok(!("customerData" in payload));assert.ok(payload.callback.successUrl.includes("/checkout/retorno"));
  return Response.json({id:providerId,link:"https://sandbox.asaas.com/checkoutSession/show?id="+providerId});
 }});
 const data={...body,environment:"sandbox",company:null};assert.equal((await h(request({...data,company}))).status,400);
 assert.equal((await h(request(data))).status,200);assert.equal((await h(request(data))).status,200);
 assert.equal((await h(request({...data,cart:{...cart,extraUsers:0},acceptedChargeCents:577*1200}))).status,409);
 assert.equal(calls,1);
});
test("SITE15 sandbox falha incerta não gera novas sessões para o mesmo UUID",async()=>{
 let calls=0;const h=createCheckoutHandler({env:sandbox,fetchImpl:async()=>{calls++;throw Error("offline");}});
 const data={...body,environment:"sandbox",company:null};assert.equal((await h(request(data))).status,503);assert.equal((await h(request(data))).status,409);assert.equal(calls,1);
});
test("SITE15 limita repetição por CNPJ antes de contatar o backend",async()=>{
 let calls=0;const handler=createCheckoutHandler({env:active,fetchImpl:async()=>{calls++;return Response.json(goodReceipt);}});
 for(let i=0;i<8;i++)assert.equal((await handler(request())).status,200);
 const blocked=await handler(request());assert.equal(blocked.status,429);assert.equal(blocked.headers.get("retry-after"),"600");assert.equal(calls,8);
});
test("SITE15 login mantém destino real e recuperação configurável, rejeita caminhos externos",()=>{
 assert.deepEqual(configuredAppAccess({DRTASKS_APP_AUTH_URL:"https://portal.drtasks.com.br/produto",DRTASKS_APP_LOGIN_PATH:"entrar",DRTASKS_APP_RECOVERY_PATH:"senha/recuperar"},"https://app.drtasks.com.br"),{login:"https://portal.drtasks.com.br/produto/entrar",recovery:"https://portal.drtasks.com.br/produto/senha/recuperar"});
 for(const path of ["//outside.test","https://outside.test","../admin","%2e%2e/admin","login?next=evil","/absolute","foo\\bar"])assert.equal(appAccessLinks("https://app.drtasks.com.br",{login:path}),null,path);
 assert.equal(configuredAppAccess({DRTASKS_APP_AUTH_URL:""},"https://app.drtasks.com.br"),null);
 const ui=readFileSync("src/components/login-v82/LoginAccess.tsx","utf8");assert.doesNotMatch(ui,/<(?:input|form)\b|sessionStorage/);
});
test("SITE15 checkout native, no sensitive pre-hydration submit, callback neutral",()=>{
 const ui=readFileSync("src/components/commercial/CheckoutForm.tsx","utf8");
 assert.match(ui,/active=hydrated&&offer.mode/);assert.match(ui,/method="post"/);assert.match(ui,/acceptedChargeCents:charge/);
 assert.match(ui,/status!=="awaiting_payment"/);assert.match(ui,/disabled=\{!active\|\|busy/);
 assert.doesNotMatch(ui,/site15Checkout["'];\s*\n.*import \{/);
 const page=readFileSync("src/app/checkout/retorno/page.tsx","utf8");assert.match(page,/não confirma um pagamento/);assert.doesNotMatch(page,/searchParams|sessionStorage|localStorage/);
});
