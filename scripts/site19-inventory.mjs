// Repository-owned route/asset inventory shared by the static audit and read-only smoke.
import { readFileSync,readdirSync } from "node:fs";
import { join } from "node:path";
export const json=p=>JSON.parse(readFileSync(p,"utf8"));
export function files(dir){
 return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);
}
export const reference=json("src/lib/site12/reference.json").pages;
export const editorial=json("src/lib/site12/editorial.json");
export const extra=files("src/lib/v82-extra").filter(p=>p.endsWith(".json")).map(json);
export const aliases=new Map(reference.filter(p=>p.state==="existing").map(p=>["/"+p.reference,p.route]));
aliases.set("/teste-gratis","/demo");aliases.set("/cadastro","/demo");
export const redirects=new Map([...aliases,["/app","/login"]]);
const staticPages=files("src/app").filter(p=>p.endsWith("/page.tsx")&&!p.includes("[")).map(p=>p.slice("src/app".length,-"/page.tsx".length)||"/");
export const pages=[...new Set([...staticPages,...reference.filter(p=>p.state==="existing").map(p=>p.route),...editorial.materials.map(m=>m.route)])].filter(p=>!redirects.has(p)).sort();
export const noindex=new Set([...extra.filter(p=>p.draft&&p.path!=="/404").map(p=>p.path),"/login","/app","/checkout/retorno","/cookies"]);
export const downloads=Object.values(json("src/lib/site17/materials.json")).filter(m=>m.download).map(m=>"/site17/downloads/"+m.download);
export const podcasts=editorial.episodes.map(e=>"/site18/podcast/"+e.slug+".mp3");
export const publicApis=["/api/leads","/api/eva/lead"];
