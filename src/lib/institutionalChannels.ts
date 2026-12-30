import {normalizeWhatsAppNumber} from "./whatsappContact.ts";
export type ContactPurpose = "demo"|"contact"|"partner"|"career";
export type ContactChannel = {label:string;href:string;external:boolean};
type PublicContact = {whatsapp?:string;commercialEmail?:string;careersEmail?:string;careersEnabled?:string};
const initialMessages: Record<ContactPurpose,string> = {
  demo:"Olá! Gostaria de solicitar uma demonstração do Dr. Tasks.",
  contact:"Olá! Gostaria de conversar com a equipe do Dr. Tasks.",
  partner:"Olá! Gostaria de consultar a disponibilidade do programa de parceiros do Dr. Tasks.",
  career:"Olá! Gostaria de consultar a disponibilidade de oportunidades no Dr. Tasks.",
};
export const officialInstagram="https://www.instagram.com/drtasksbr/";
export function normalizeContactEmail(raw?:string):string{
  const v=raw?.trim()??"";
  return v.length<=254&&/^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(v)?v:"";
}
export function contactChannels(purpose:ContactPurpose,config:PublicContact):ContactChannel[]{
  const message=initialMessages[purpose];
  const email=normalizeContactEmail(purpose==="career"?config.careersEmail:config.commercialEmail);
  if(purpose==="career")return config.careersEnabled==="true"&&email?[{label:"Consultar pelo e-mail de carreiras",href:"mailto:"+email+"?subject="+encodeURIComponent("Oportunidades — Dr. Tasks"),external:false}]:[];
  const whatsapp=normalizeWhatsAppNumber(config.whatsapp);
  return [
    ...(whatsapp?[{label:"Conversar pelo WhatsApp",href:"https://wa.me/"+whatsapp+"?text="+encodeURIComponent(message),external:true}]:[]),
    ...(email?[{label:"Enviar e-mail",href:"mailto:"+email+"?subject="+encodeURIComponent(message),external:false}]:[]),
    {label:"Instagram oficial",href:officialInstagram,external:true},
  ];
}
export const operationSegments=["Construção civil","Engenharia e manutenção","Serviços técnicos","Operações por projeto","Outro"] as const;
export const operationSizes=["1–10","11–30","31–100","101–300","301+"] as const;
// This is a local, copyable draft, never an automatic submission or URL payload.
export function contactDraft(purpose:"demo"|"contact",segment:string,size:string,context:string){
  return [initialMessages[purpose],operationSegments.some(v=>v===segment)?"Segmento: "+segment:"",
    operationSizes.some(v=>v===size)?"Pessoas na equipe: "+size:"",context.trim()?"O que quero organizar: "+context.trim().slice(0,1000):""].filter(Boolean).join("\n");
}
