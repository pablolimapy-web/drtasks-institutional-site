// Read-only public UI smoke test against a LOCAL Next server. The retired
// endpoints receive only an empty synthetic payload; no real integration is called.
import {pages,redirects,noindex,downloads,podcasts,publicApis} from "./site19-inventory.mjs";
const base=new URL(process.argv[2]||"http://127.0.0.1:3099");
if(base.protocol!=="http:"||!["127.0.0.1","localhost","[::1]"].includes(base.hostname)||base.username||base.password||base.pathname!=="/"||base.search||base.hash){
 console.error("Use apenas um servidor HTTP local (ex. http://127.0.0.1:3099).");process.exit(2);
}
const jobs=[],errors=[];
function requireThat(ok,msg){if(!ok)throw new Error(msg);}
function add(name,fn){jobs.push({name,fn});}
function request(path,options={}){return fetch(new URL(path,base),{redirect:"manual",signal:AbortSignal.timeout(30000),...options});}
function tags(html,name){return [...html.matchAll(new RegExp("<"+name+"\\b[^>]*>","gi"))].map(x=>x[0]);}
function attr(tag,name){return new RegExp("\\s"+name+"\\s*=\\s*[\"']([^\"']*)[\"']","i").exec(tag)?.[1]||"";}
function hasNoindex(html){return tags(html,"meta").some(t=>attr(t,"name").toLowerCase()==="robots"&&/\bnoindex\b/i.test(attr(t,"content")));}
for(const path of pages)add("page "+path,async()=>{
 const r=await request(path),html=await r.text();
 requireThat(r.status===200,"HTTP "+r.status);
 requireThat(/text\/html/i.test(r.headers.get("content-type")||""),"not HTML");
 requireThat(/<title[^>]*>[^<]+<\/title>/i.test(html),"missing title");
 requireThat(/<h1\b/i.test(html),"missing H1");
 requireThat(r.headers.get("x-content-type-options")==="nosniff","missing nosniff");
 requireThat(r.headers.get("referrer-policy")==="strict-origin-when-cross-origin","missing Referrer-Policy");
 if(noindex.has(path))requireThat(hasNoindex(html),"missing noindex");
});
for(const [path,dest] of redirects)add("redirect "+path,async()=>{
 const r=await request(path);
 const location=r.headers.get("location");
 if(r.status>=300&&r.status<400&&location){
  await r.body?.cancel();
  const next=new URL(location,base);requireThat(next.origin===base.origin&&next.pathname===dest,"unexpected destination "+next.pathname);
 }else if(path==="/app"&&r.status===200){
  // Next static app-router redirect can be represented by a refresh meta tag.
  const html=await r.text();
  requireThat(tags(html,"meta").some(t=>attr(t,"http-equiv").toLowerCase()==="refresh"&&/url=\/login\s*$/i.test(attr(t,"content"))),"missing app redirect");
 }else{await r.body?.cancel();throw new Error("HTTP "+r.status);}
});
for(const path of ["/404.html","/site19-inexistente","/blog/site19-inexistente","/materiais-gratuitos/site19-inexistente","/funcionalidades/site19-inexistente","/segmentos/site19-inexistente"])add("404 "+path,async()=>{
 const r=await request(path);await r.body?.cancel();requireThat(r.status===404,"HTTP "+r.status);
});
add("sitemap",async()=>{
 const r=await request("/sitemap.xml"),xml=await r.text();
 requireThat(r.status===200,"HTTP "+r.status);
 const locs=[...xml.matchAll(/<loc>([^<]+)<\/loc>/gi)].map(m=>new URL(m[1].replace(/&amp;/g,"&")).pathname);
 requireThat(locs.includes("/")&&locs.includes("/podcast")&&locs.includes("/blog")&&locs.includes("/materiais-gratuitos"),"missing indexes");
 requireThat(new Set(locs).size===locs.length,"duplicate URLs");
 for(const path of locs)requireThat(pages.includes(path)&&!noindex.has(path),"incorrect sitemap URL "+path);
 for(const path of pages.filter(p=>!noindex.has(p)))requireThat(locs.includes(path),"canonical page missing from sitemap "+path);
});
add("robots",async()=>{const r=await request("/robots.txt"),body=await r.text();requireThat(r.status===200&&/Sitemap:\s*https?:\/\/[^\s]+\/sitemap\.xml/i.test(body),"robots or sitemap declaration missing");});
for(const path of downloads)add("download "+path,async()=>{
 const r=await request(path,{method:"HEAD"});
 requireThat(r.status===200,"HTTP "+r.status);
 requireThat(/attachment/i.test(r.headers.get("content-disposition")||""),"not attachment");
 requireThat(/noindex/i.test(r.headers.get("x-robots-tag")||""),"missing noindex header");
 requireThat(/\bsandbox\b/i.test(r.headers.get("content-security-policy")||""),"missing sandbox");
 requireThat(r.headers.get("x-content-type-options")==="nosniff","missing nosniff");
});
for(const path of podcasts)add("audio "+path,async()=>{
 const r=await request(path,{headers:{Range:"bytes=0-31"}});
 try{
  requireThat(r.status===206,"range playback needs HTTP 206; got "+r.status);
  requireThat(/^bytes 0-31\/\d+$/i.test(r.headers.get("content-range")||""),"invalid Content-Range");
  requireThat(/audio\//i.test(r.headers.get("content-type")||""),"invalid audio MIME");
 }finally{await r.body?.cancel();}
});
for(const path of publicApis)add("retired POST "+path,async()=>{
 const r=await request(path,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
 const body=await r.json();requireThat(r.status===410&&body.accepted===false,"retired API accepted input");
});
add("retired GET /api/leads",async()=>{const r=await request("/api/leads");await r.body?.cancel();requireThat(r.status===410,"HTTP "+r.status);});
let cursor=0,passed=0;
async function worker(){while(cursor<jobs.length){const job=jobs[cursor++];try{await job.fn();passed++;}catch(e){errors.push(job.name+": "+e.message);}}}
await Promise.all(Array.from({length:5},worker));
for(const error of errors)console.error("FAIL",error);
console.log(JSON.stringify({total:jobs.length,passed,failed:errors.length,pages:pages.length,redirects:redirects.size,downloads:downloads.length,podcasts:podcasts.length},null,2));
if(errors.length)process.exitCode=1;
