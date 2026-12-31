// Server-only lead registry. Every accepted lead is appended to a JSON Lines file (one lead per line),
// readable only by the site's own user. Optionally it is also forwarded to a webhook (CRM, automation, e-mail relay).
// The site never shows these records: it only writes them. Reading and follow-up happen outside the site.
import {appendFile,mkdir} from "node:fs/promises";
import {dirname,isAbsolute,join} from "node:path";
import {randomUUID} from "node:crypto";
import type {Lead} from "./leadCapture.ts";

export type StoredLead = Lead & {id:string; receivedAt:string; userAgent:string; referrer:string};

export function leadsFile(env:Record<string,string|undefined>=process.env):string{
  const configured=env.LEADS_FILE?.trim();
  if(configured)return isAbsolute(configured)?configured:join(process.cwd(),configured);
  return join(process.cwd(),".data","leads.jsonl");
}

export function buildStoredLead(lead:Lead,meta:{userAgent?:string|null;referrer?:string|null},now=new Date()):StoredLead{
  return {id:randomUUID(),receivedAt:now.toISOString(),...lead,
    userAgent:(meta.userAgent??"").slice(0,300),referrer:(meta.referrer??"").slice(0,300)};
}

export async function saveLead(record:StoredLead,env:Record<string,string|undefined>=process.env):Promise<void>{
  const file=leadsFile(env);
  await mkdir(dirname(file),{recursive:true,mode:0o700});
  await appendFile(file,JSON.stringify(record)+"\n",{encoding:"utf8",mode:0o600});
}

/** Best effort: the lead is already on disk, so a webhook failure never loses it. */
export async function forwardLead(record:StoredLead,env:Record<string,string|undefined>=process.env,fetcher:typeof fetch=fetch):Promise<"skipped"|"sent"|"failed">{
  const url=env.LEAD_WEBHOOK_URL?.trim();
  if(!url||!/^https:\/\//.test(url))return "skipped";
  try{
    const response=await fetcher(url,{method:"POST",signal:AbortSignal.timeout(5000),
      headers:{"Content-Type":"application/json",...(env.LEAD_WEBHOOK_TOKEN?{Authorization:`Bearer ${env.LEAD_WEBHOOK_TOKEN}`}:{})},
      body:JSON.stringify({source:"drtasks-site",lead:record})});
    return response.ok?"sent":"failed";
  }catch{return "failed";}
}

// Small in-memory limit per address: enough against a script hammering the form, harmless for people.
const hits=new Map<string,number[]>();
export function rateLimited(key:string,now=Date.now(),max=5,windowMs=10*60_000):boolean{
  const recent=(hits.get(key)??[]).filter(t=>now-t<windowMs);
  if(recent.length>=max){hits.set(key,recent);return true;}
  recent.push(now);hits.set(key,recent);
  if(hits.size>5000)for(const [k,v] of hits)if(!v.some(t=>now-t<windowMs))hits.delete(k);
  return false;
}
