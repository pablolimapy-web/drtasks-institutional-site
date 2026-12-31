// Lead form contract shared by the browser form (DemoForm) and the /api/leads route.
// Pure functions only: no I/O, so the same rules run in the browser, on the server and in tests.
import {operationSegments,operationSizes} from "./institutionalChannels.ts";

export type LeadKind = "demo"|"contact";
export type LeadInput = {
  name:string; email:string; whatsapp:string;
  company?:string; segment?:string; size?:string; message?:string;
  consent:boolean; kind?:string; page?:string;
  website?:string; // honeypot: people never see it, bots fill it in
  elapsedMs?:number; // time between showing the form and sending it
};
export type Lead = {
  name:string; email:string; whatsapp:string; company:string; segment:string; size:string; message:string;
  kind:LeadKind; page:string;
};
export type LeadErrors = Partial<Record<"name"|"email"|"whatsapp"|"consent"|"message",string>>;

const emailPattern=/^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const text=(v:unknown,max:number)=>typeof v==="string"?v.replace(/[\u0000-\u001F\u007F]+/g," ").replace(/\s+/g," ").trim().slice(0,max):"";
const multiline=(v:unknown,max:number)=>typeof v==="string"?v.replace(/\r\n?/g,"\n").replace(/[\u0000-\u0009\u000B-\u001F\u007F]+/g," ").trim().slice(0,max):"";

/** Brazilian numbers come in many shapes: (11) 98888-7777, 11 988887777, +55 11 98888-7777. Returns E.164 digits or "". */
export function normalizeLeadWhatsApp(raw:string):string{
  let d=raw.replace(/\D/g,"");
  if(raw.trim().startsWith("+"))return /^[1-9]\d{9,14}$/.test(d)?d:"";
  d=d.replace(/^0+/,"");
  if(/^[1-9]{2}9?\d{8}$/.test(d))return "55"+d; // DDD + number
  if(/^55[1-9]{2}9?\d{8}$/.test(d))return d;
  return "";
}

export function validateLead(input:LeadInput):LeadErrors{
  const errors:LeadErrors={};
  const name=text(input.name,120);
  if(name.length<2)errors.name="Informe seu nome.";
  const email=text(input.email,254);
  if(!emailPattern.test(email))errors.email="Informe um e-mail válido.";
  if(!normalizeLeadWhatsApp(input.whatsapp??""))errors.whatsapp="Informe um WhatsApp com DDD.";
  if((input.message??"").trim().length>1000)errors.message="Escreva no máximo 1000 caracteres.";
  if(input.consent!==true)errors.consent="Marque a caixa para podermos entrar em contato.";
  return errors;
}

/** Bots: hidden field filled, or the form sent faster than a person can type. */
export function looksAutomated(input:Pick<LeadInput,"website"|"elapsedMs">):boolean{
  return Boolean(text(input.website,200))||(typeof input.elapsedMs==="number"&&input.elapsedMs<2500);
}

export function normalizeLead(input:LeadInput):Lead{
  const segment=text(input.segment,80),size=text(input.size,20),page=text(input.page,200);
  return {
    name:text(input.name,120), email:text(input.email,254).toLowerCase(), whatsapp:normalizeLeadWhatsApp(input.whatsapp),
    company:text(input.company,160),
    segment:operationSegments.some(v=>v===segment)?segment:"",
    size:operationSizes.some(v=>v===size)?size:"",
    message:multiline(input.message,1000),
    kind:input.kind==="contact"?"contact":"demo",
    page:page.startsWith("/")&&!page.startsWith("//")?page:"",
  };
}
