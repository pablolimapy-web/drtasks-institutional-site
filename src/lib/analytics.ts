// Google Tag Manager + Google Analytics 4 with Google Consent Mode v2.
// Measurement storage starts denied; it is granted only when the visitor accepts it in the cookie notice
// (stored by site19Cookies). Ads storage stays denied: the site runs no advertising.
export const GTM_ID=(process.env.NEXT_PUBLIC_GTM_ID||"GTM-M86RFWPC").trim();
export const GA_ID=(process.env.NEXT_PUBLIC_GA_ID||"G-Y100707JE8").trim();
export const CONSENT_KEY="drtasks-consent-v1";

const safeId=(id:string,re:RegExp)=>re.test(id)?id:"";
export const gtmId=()=>safeId(GTM_ID,/^GTM-[A-Z0-9]{4,12}$/);
export const gaId=()=>safeId(GA_ID,/^G-[A-Z0-9]{6,14}$/);

/** Inline <head> script: consent defaults first, then the GA config, before any tag loads. */
export function consentBootstrap(ga=gaId()):string{
  return [
    "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;",
    `var c=null;try{c=localStorage.getItem(${JSON.stringify(CONSENT_KEY)});}catch(e){}`,
    "gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',functionality_storage:'granted',security_storage:'granted',analytics_storage:c==='granted'?'granted':'denied',wait_for_update:500});",
    ga?`gtag('js',new Date());gtag('config',${JSON.stringify(ga)});`:"",
  ].join("");
}

type DataLayerWindow = Window & {dataLayer?:unknown[];gtag?:(...args:unknown[])=>void};

export function updateConsent(granted:boolean){
  if(typeof window==="undefined")return;
  const w=window as DataLayerWindow;
  w.gtag?.("consent","update",{analytics_storage:granted?"granted":"denied"});
  w.dataLayer?.push({event:"consent_update",analytics_consent:granted?"granted":"denied"});
}

/** One event for both: a dataLayer event for GTM triggers and a gtag event for GA4. Never send personal data here. */
export function trackEvent(name:string,params:Record<string,string|number|undefined>={}){
  if(typeof window==="undefined")return;
  const w=window as DataLayerWindow;
  w.dataLayer=w.dataLayer??[];
  w.dataLayer.push({event:name,...params});
  w.gtag?.("event",name,params);
}

/** Which clicks count as conversions-on-the-way: WhatsApp, demonstration, plans and checkout, login. */
export function classifyClick(href:string,origin:string):string|null{
  let url:URL;
  try{url=new URL(href,origin);}catch{return null;}
  if(/(^|\.)wa\.me$|whatsapp\.com$/.test(url.hostname))return "whatsapp_click";
  if(url.protocol==="mailto:")return "email_click";
  if(url.protocol==="tel:")return "phone_click";
  if(url.origin!==origin)return null;
  if(url.pathname==="/demo"||url.pathname==="/contato")return "demo_click";
  if(url.pathname==="/planos"||url.pathname.startsWith("/checkout"))return "plan_click";
  if(url.pathname==="/login")return "login_click";
  return null;
}
