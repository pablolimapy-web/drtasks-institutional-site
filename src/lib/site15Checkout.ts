// SITE15: server-side commercial authority and payment handoff.
// Never import runtime exports into a Client Component. Only PublicCheckout is passed to the browser.
import {createHash} from "node:crypto";

export const OFFER_VERSION="essencial-v82-2026-12-22";
export const TERMS_VERSION="site15-2026-12-28";
export const catalog={
  includedUsers:12,maxExtraUsers:99,monthlyCents:49900,annualEquivalentCents:39900,userCents:2900,
  extras:[
    {id:"financeiro",name:"Financeiro",description:"Contas a pagar e a receber, fluxo de caixa e conciliação bancária.",cents:10900},
    {id:"compras",name:"Compras e cotações",description:"Solicitações, cotações com fornecedores e ordens de compra.",cents:10900},
    {id:"estoque",name:"Estoque",description:"Entradas, saídas e saldo de material por obra.",cents:6900},
    {id:"tempo",name:"Gestão de tempo",description:"Cronômetro e horas apontadas por tarefa e por pessoa.",cents:4900},
    {id:"prancheta",name:"Prancheta",description:"Croqui da obra em página infinita, para desenhar e anotar.",cents:4900},
    {id:"email",name:"E-mail",description:"A caixa de e-mail da empresa dentro do sistema.",cents:6900},
    {id:"central",name:"Help Desk",description:"Portal do cliente, chamados e prazos de atendimento.",cents:12900},
    {id:"ia",name:"Conector de IA",description:"Liga o Dr. Tasks ao assistente de IA da sua empresa.",cents:14900},
  ],
} as const;

export type Period="m"|"a";
export type Cart={plan:"essential";period:Period;extras:string[];extraUsers:number};
type Billing="yearly"|"monthly-commitment";
type Mode="off"|"sandbox"|"backend";
type Env=Record<string,string|undefined>;
type Company={company:string;cnpj:string;contact:string;email:string;whatsapp:string};
export type PublicCheckout={
  mode:Mode;environment:"sandbox"|"production"|null;annualBilling:Billing|null;
  version:string;termsVersion:string;catalog:typeof catalog;
};
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x);
const keys=(x:Record<string,unknown>,allowed:string[])=>Object.keys(x).every(k=>allowed.includes(k));
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");
const uuid=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const checkoutId=(v:unknown):v is string=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
function clean(x:unknown,min:number,max:number){
  if(typeof x!=="string"||/[\u0000-\u001f\u007f]/.test(x))return null;
  const value=x.trim();return value.length>=min&&value.length<=max?value:null;
}
export function normalizeCnpj(input:unknown){
  if(typeof input!=="string"||input.length>18||!/^[A-Za-z0-9./-]+$/.test(input))return null;
  const value=input.toUpperCase().replace(/[./-]/g,"");
  if(!/^[A-Z0-9]{12}[0-9]{2}$/.test(value)||/^([0-9])\1{13}$/.test(value))return null;
  const dv=(base:string,weights:number[])=>{
    const remainder=Array.from(base).reduce((sum,c,i)=>sum+(c.charCodeAt(0)-48)*weights[i],0)%11;
    return remainder<2?0:11-remainder;
  };
  const base=value.slice(0,12),first=dv(base,[5,4,3,2,9,8,7,6,5,4,3,2]);
  return value===base+first+dv(base+first,[6,5,4,3,2,9,8,7,6,5,4,3,2])?value:null;
}
export function validateCompany(input:unknown):Company|null{
  if(!object(input)||!keys(input,["company","cnpj","contact","email","whatsapp"]))return null;
  const company=clean(input.company,2,180),cnpj=normalizeCnpj(input.cnpj),contact=clean(input.contact,2,150);
  const email=clean(input.email,3,254)?.toLowerCase(),phone=clean(input.whatsapp,10,30);
  if(!company||!cnpj||!contact||!email||!/^([^\s@]+)@[^\s@]+\.[^\s@]+$/.test(email)||!phone||!/^[+() .0-9-]+$/.test(phone))return null;
  const digits=phone.replace(/\D/g,"");
  const whatsapp=digits.length===10||digits.length===11?"55"+digits:digits;
  if(!/^55[1-9][0-9]{9,10}$/.test(whatsapp))return null;
  return {company,cnpj,contact,email,whatsapp};
}
export function validateCart(input:unknown):Cart|null{
  if(!object(input)||!keys(input,["plan","period","extras","extraUsers"])||input.plan!=="essential"||
    (input.period!=="m"&&input.period!=="a")||!Array.isArray(input.extras)||input.extras.length>catalog.extras.length||
    typeof input.extraUsers!=="number"||!Number.isInteger(input.extraUsers)||input.extraUsers<0||input.extraUsers>catalog.maxExtraUsers)return null;
  const extras=input.extras;
  if(new Set(extras).size!==extras.length||!extras.every(id=>typeof id==="string"&&catalog.extras.some(e=>e.id===id)))return null;
  return {plan:"essential",period:input.period,extras:catalog.extras.filter(e=>extras.includes(e.id)).map(e=>e.id),extraUsers:input.extraUsers};
}
export function calculateQuote(cart:Cart,annualBilling:Billing){
  // Defense in depth: public quote accepts only a canonical valid cart.
  if(!validateCart(cart)||!["yearly","monthly-commitment"].includes(annualBilling))throw new Error("invalid cart");
  const baseCents=cart.period==="m"?catalog.monthlyCents:catalog.annualEquivalentCents;
  const extraCents=catalog.extras.filter(e=>cart.extras.includes(e.id)).reduce((sum,e)=>sum+e.cents,0);
  const userCents=catalog.userCents*cart.extraUsers;
  const monthlyCents=baseCents+extraCents+userCents;
  const yearly=cart.period==="a"&&annualBilling==="yearly";
  return {version:OFFER_VERSION,currency:"BRL",monthlyCents,chargeCents:monthlyCents*(yearly?12:1),cycle:yearly?"YEARLY" as const:"MONTHLY" as const,
    termMonths:cart.period==="a"?12:1,termCents:monthlyCents*(cart.period==="a"?12:1),includedUsers:catalog.includedUsers,baseCents,extraCents,userCents};
}
function secureUrl(raw:string|undefined,dev:boolean){
  try{
    const u=new URL(raw||"");if(u.username||u.password||u.hash||u.search)return null;
    if(u.protocol==="https:"||(dev&&u.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(u.hostname)))return u;
  }catch{/* invalid configuration */}
  return null;
}
const goodSecret=(x:string|undefined)=>!!x&&x.length>=24&&!/\s/.test(x);
export function checkoutConfig(env:Env=process.env){
  const dev=env.NODE_ENV!=="production",origin=secureUrl(env.SITE15_PUBLIC_ORIGIN,dev);
  const endpoint=secureUrl(env.SITE15_BACKEND_ENDPOINT,dev);
  const validOrigin=!!origin&&origin.pathname==="/";
  const requested=env.SITE15_CHECKOUT_MODE;
  const billing:Billing|null=env.SITE15_ANNUAL_BILLING==="yearly"||env.SITE15_ANNUAL_BILLING==="monthly-commitment"?env.SITE15_ANNUAL_BILLING:null;
  let mode:Mode="off",environment:PublicCheckout["environment"]=null;
  if(validOrigin&&env.SITE15_CHECKOUT_ENABLED==="true"){
    // Sandbox can only create non-financial test sessions in development, never with production API.
    if(requested==="sandbox"&&dev&&billing==="yearly"&&goodSecret(env.SITE15_SANDBOX_API_KEY)){mode="sandbox";environment="sandbox";}
    // Going live delegates order persistence, idempotency, settlement and provisioning to the actual ERP/payment backend.
    if(requested==="backend"&&endpoint&&endpoint.pathname!=="/"&&billing&&goodSecret(env.SITE15_BACKEND_TOKEN)&&(env.SITE15_BACKEND_TOKEN?.length??0)>=32&&
      env.SITE15_PRICE_APPROVED==="true"&&env.SITE15_APPROVED_OFFER_VERSION===OFFER_VERSION&&env.SITE15_LEGAL_APPROVED==="true"&&env.SITE15_APPROVED_TERMS_VERSION===TERMS_VERSION&&env.SITE15_BACKEND_WEBHOOK_READY==="true"&&
      (env.SITE15_BACKEND_ENVIRONMENT==="sandbox"||(env.SITE15_BACKEND_ENVIRONMENT==="production"&&origin?.protocol==="https:"&&endpoint.protocol==="https:"))){
      mode="backend";environment=env.SITE15_BACKEND_ENVIRONMENT;
    }
  }
  return {mode,environment,billing,origin,endpoint,token:env.SITE15_BACKEND_TOKEN||"",sandboxKey:env.SITE15_SANDBOX_API_KEY||""};
}
export function publicCheckout(env:Env=process.env):PublicCheckout{
  const c=checkoutConfig(env);
  return {mode:c.mode,environment:c.environment,annualBilling:c.mode==="off"?null:c.billing,version:OFFER_VERSION,termsVersion:TERMS_VERSION,catalog};
}
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const reply=(status:number,body:object,extra:Record<string,string>={})=>Response.json(body,{status,headers:{...headers,...extra}});
async function readJson(input:Request|Response,max=16000):Promise<unknown>{
  const size=input.headers.get("content-length");
  if(size!==null&&(!/^\d+$/.test(size)||Number(size)>max))throw new RangeError("limit");
  if(!input.body)throw new Error("body");
  const reader=input.body.getReader(),chunks:Uint8Array[]=[];let length=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>max){void reader.cancel().catch(()=>{});throw new RangeError("limit");}chunks.push(value);}}
  finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
}
export function checkoutLink(link:unknown,id:string,environment:"sandbox"|"production"):string|null{
  if(typeof link!=="string"||!checkoutId(id)||link.length>500)return null;
  try{
    const u=new URL(link),host=environment==="sandbox"?"sandbox.asaas.com":"asaas.com";
    if(u.protocol!=="https:"||u.hostname!==host||u.port||u.username||u.password||u.hash)return null;
    // Provider has used both URL shapes. Only accept the ID returned by the server.
    if(u.pathname==="/checkoutSession/show"&&u.searchParams.get("id")===id&&[...u.searchParams.keys()].length===1)return u.href;
    if(u.pathname==="/checkoutSession/show/"+id&&!u.search)return u.href;
  }catch{/* not a valid payment page */}
  return null;
}
const limiter=(now:()=>number)=>{
  const map=new Map<string,{count:number;expires:number}>();
  return (key:string,max:number)=>{
    const t=now();for(const [k,v] of map)if(v.expires<=t)map.delete(k);
    let v=map.get(key);if(!v){if(map.size>=2048)return false;v={count:0,expires:t+600000};map.set(key,v);}
    return ++v.count<=max;
  };
};
type SessionResult={eventId:string;status:"awaiting_payment";checkoutId:string;url:string;environment:"sandbox"|"production";chargeCents:number;version:string};
type Options={env?:Env;fetchImpl?:typeof fetch;now?:()=>number};
export function createCheckoutHandler({env=process.env,fetchImpl=fetch,now=Date.now}:Options={}){
  const limit=limiter(now);
  // Sandbox only, no financial transaction. Production MUST be idempotent in the persistent backend.
  const sandboxEvents=new Map<string,{digest:string;expires:number;result?:SessionResult}>();
  return async(request:Request)=>{
    const c=checkoutConfig(env);
    if(c.mode==="off"||!c.billing||!c.origin||!c.environment)return reply(503,{error:"Pagamento ainda indisponível."});
    if(request.headers.get("origin")!==c.origin.origin||["cross-site","same-site"].includes(request.headers.get("sec-fetch-site")||""))return reply(403,{error:"Origem não autorizada."});
    if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return reply(415,{error:"Formato inválido."});
    if(!limit("global",60))return reply(429,{error:"Muitas tentativas. Aguarde alguns minutos."},{"Retry-After":"600"});
    let data:unknown;try{data=await readJson(request,12000);}catch(e){return reply(e instanceof RangeError?413:400,{error:"Dados inválidos."});}
    if(!object(data)||!keys(data,["cart","eventId","version","termsVersion","consent","acceptedChargeCents","acceptedCycle","company","website","environment"])||
       !uuid(data.eventId)||data.consent!==true||data.website!==""||data.environment!==c.environment)return reply(400,{error:"Confira os dados e o aceite."});
    const cart=validateCart(data.cart);
    if(!cart)return reply(400,{error:"Seleção de plano inválida."});
    const quote=calculateQuote(cart,c.billing);
    if(data.version!==OFFER_VERSION||data.termsVersion!==TERMS_VERSION||data.acceptedChargeCents!==quote.chargeCents||data.acceptedCycle!==quote.cycle)return reply(409,{error:"A cotação ou as condições mudaram. Recarregue a página antes de continuar."});
    const company=c.mode==="backend"?validateCompany(data.company):null;
    if(c.mode==="backend"&&!company||c.mode==="sandbox"&&data.company!==null)return reply(400,{error:"Confira os dados da empresa."});
    if(company&&!limit("company:"+hash(company.cnpj),8))return reply(429,{error:"Muitas tentativas. Aguarde."},{"Retry-After":"600"});
    const eventId=data.eventId.toLowerCase();
    const makeResult=(id:string,url:string):SessionResult=>({eventId,status:"awaiting_payment",checkoutId:id,url,environment:c.environment!,chargeCents:quote.chargeCents,version:OFFER_VERSION});
    try{
      if(c.mode==="sandbox"){
        for(const [id,v] of sandboxEvents)if(v.expires<=now())sandboxEvents.delete(id);
        const digest=hash(JSON.stringify({cart,quote,environment:c.environment}));
        const existing=sandboxEvents.get(eventId);
        if(existing){
          if(existing.digest!==digest)return reply(409,{error:"Protocolo já utilizado com outra seleção."});
          if(existing.result)return reply(200,existing.result);
          return reply(409,{error:"O checkout de teste está pendente de confirmação. Consulte o Sandbox antes de repetir."});
        }
        if(sandboxEvents.size>=500)return reply(429,{error:"Aguarde para criar outro checkout de teste."});
        const record:{digest:string;expires:number;result?:SessionResult}={digest,expires:now()+60*60000};sandboxEvents.set(eventId,record);
        const callback=(state:string)=>new URL("/checkout/retorno?estado="+state,c.origin!).href;
        const response=await fetchImpl("https://api-sandbox.asaas.com/v3/checkouts",{method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(20000),
          headers:{"Content-Type":"application/json","access_token":c.sandboxKey,"User-Agent":"DrTasks-Institutional-Sandbox"},
          body:JSON.stringify({billingTypes:["CREDIT_CARD"],chargeTypes:["RECURRENT"],minutesToExpire:60,externalReference:"site15-test-"+eventId,
            callback:{successUrl:callback("retorno"),cancelUrl:callback("cancelado"),expiredUrl:callback("expirado")},
            items:[{name:"Dr. Tasks Essencial (TESTE)",description:"Checkout de homologação sem cobrança real",quantity:1,value:quote.chargeCents/100}],
            subscription:{cycle:quote.cycle,nextDueDate:new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).format(new Date(now()))}})});
        if(!response.ok)throw new Error("provider");
        const result=await readJson(response,48000);
        if(!object(result)||!checkoutId(result.id))throw new Error("missing id");
        const link=checkoutLink(result.link??"https://sandbox.asaas.com/checkoutSession/show?id="+result.id,result.id,"sandbox");
        if(!link)throw new Error("bad link");
        record.result=makeResult(result.id,link);
        return reply(200,record.result);
      }
      const response=await fetchImpl(c.endpoint!.href,{method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(22000),
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+c.token,"Idempotency-Key":eventId},
        body:JSON.stringify({eventId,cart,quote,company,consent:true,termsVersion:TERMS_VERSION,environment:c.environment,source:"institucional"})});
      if(response.status===409)return reply(409,{error:"Conflito no protocolo ou condições comerciais. Revise a contratação."});
      if(!response.ok)throw new Error("backend");
      const result=await readJson(response,16000);
      if(!object(result)||result.persisted!==true||result.eventId!==eventId||result.status!=="awaiting_payment"||result.provider!=="asaas"||
        result.environment!==c.environment||result.version!==OFFER_VERSION||result.chargeCents!==quote.chargeCents||result.cycle!==quote.cycle||!checkoutId(result.checkoutId))throw new Error("receipt");
      const link=checkoutLink(result.url,result.checkoutId,c.environment);
      if(!link)throw new Error("bad link");
      return reply(200,makeResult(result.checkoutId,link));
    }catch{return reply(503,{error:"Não foi possível confirmar a preparação do checkout. Tente novamente sem alterar os dados."});}
  };
}
