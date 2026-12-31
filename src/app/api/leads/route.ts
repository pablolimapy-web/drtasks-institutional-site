import {clientIp} from "../../../lib/clientIp.ts";
import {looksAutomated,normalizeLead,validateLead,type LeadInput} from "../../../lib/leadCapture.ts";
import {buildStoredLead,forwardLead,rateLimited,saveLead} from "../../../lib/leadStore.ts";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
const reply=(status:number,body:Record<string,unknown>)=>Response.json(body,{status,headers});

// Same-origin only: the form on this site is the one client of this endpoint.
function sameOrigin(request:Request):boolean{
  const origin=request.headers.get("origin");
  if(!origin)return false;
  const host=request.headers.get("x-forwarded-host")??request.headers.get("host");
  try{return new URL(origin).host===host;}catch{return false;}
}

export async function POST(request:Request){
  if(!sameOrigin(request))return reply(403,{accepted:false,error:"Origem não permitida."});
  if(!(request.headers.get("content-type")??"").includes("application/json"))return reply(415,{accepted:false,error:"Formato inválido."});
  const raw=await request.text();
  if(raw.length>8_000)return reply(413,{accepted:false,error:"Dados grandes demais."});
  let input:LeadInput;
  try{input=JSON.parse(raw);}catch{return reply(400,{accepted:false,error:"Formato inválido."});}
  if(!input||typeof input!=="object")return reply(400,{accepted:false,error:"Formato inválido."});

  if(rateLimited(clientIp(request.headers)))return reply(429,{accepted:false,error:"Muitos envios seguidos. Tente de novo em alguns minutos."});
  // Bots get the same answer as people, so they do not learn to bypass the check; nothing is stored.
  if(looksAutomated(input))return reply(200,{accepted:true});

  const errors=validateLead(input);
  if(Object.keys(errors).length)return reply(422,{accepted:false,errors});

  const record=buildStoredLead(normalizeLead(input),{userAgent:request.headers.get("user-agent"),referrer:request.headers.get("referer")});
  try{await saveLead(record);}
  catch(error){
    console.error("[leads] não foi possível gravar o lead",error instanceof Error?error.message:error);
    return reply(500,{accepted:false,error:"Não conseguimos registrar agora. Tente de novo ou fale pelo WhatsApp."});
  }
  const forwarded=await forwardLead(record);
  if(forwarded==="failed")console.error("[leads] lead gravado, mas o webhook falhou",record.id);
  return reply(201,{accepted:true,id:record.id});
}

export function GET(){return reply(405,{accepted:false,error:"Use o formulário do site."});}
