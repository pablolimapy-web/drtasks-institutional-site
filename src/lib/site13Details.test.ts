import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { locateNarration } from "../components/v82-details/narrationTimeline.ts";

const read = (p:string) => readFileSync(p,"utf8");
const pages = readdirSync("src/lib/v82-pages").filter(file=>file.endsWith(".json")).map(file=>JSON.parse(read("src/lib/v82-pages/"+file)));
const byKey = new Map(pages.map(p=>[p.key,p]));
const markup = (p:any) => p.sections.map((s:any)=>s.html).join("\n");
const narrations = JSON.parse(read("src/lib/site13/narrations.json")) as Record<string,{src:string;label:string;transcript:string}>;
const reference = JSON.parse(read("src/lib/site12/reference.json")).pages;
const oldManifest = JSON.parse(read("scripts/site-v82-assets.json"));
const manifest = JSON.parse(read("scripts/site12-assets.json")).assets;
const embedded = JSON.parse(read("src/lib/site13/embedded-assets.json"));
const imported = new Set<string>([...Object.keys(oldManifest).map(k=>"v82/"+k),...Object.values(manifest).map((v:any)=>v.target),...Object.keys(embedded)]);

test("SITE13: 34 page summaries are local, unique, lazy and match SITE12 reference including every transcript",()=>{
  assert.equal(Object.keys(narrations).length,34);
  assert.equal(new Set(Object.values(narrations).map(n=>n.src)).size,34);
  assert.equal(Object.values(narrations).filter(n=>n.transcript.length>0).length,34);
  for(const [key,n] of Object.entries(narrations)){
    const r=reference.find((page:any)=>page.reference===(key==="home"?"index.html":key+".html"));
    assert.equal(n.src,"/"+manifest[r.summaryAudio].target,key);
    assert.ok(n.label.length>10 && existsSync("public"+n.src),key);
    assert.ok(n.transcript.length>150,key);
  }
  assert.match(read("src/components/PageNarration.tsx"),/preload="none"/);
  assert.doesNotMatch(read("src/components/PageNarration.tsx"),/autoPlay/);
  assert.match(read("src/app/page.tsx"),/pageSummary\("home"\)/);
  assert.match(read("src/components/v82-details/V82DetailPage.tsx"),/pageSummary\(page.key\)/);
});

test("SITE13: every media reference across all 33 pages resolves to a manifest-backed local asset, including seven embedded frames",()=>{
  assert.equal(Object.keys(embedded).length,7);
  for(const [file,v] of Object.entries(embedded) as [string,{sha256:string;bytes:number}][]){
    const bytes=readFileSync("public/"+file);
    assert.equal(bytes.length,v.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),v.sha256);
    assert.equal(bytes.toString("ascii",0,4),"RIFF");
    assert.equal(bytes.toString("ascii",8,12),"WEBP");
  }
  for(const p of pages){
    for(const [,url] of markup(p).matchAll(/\b(?:src|data-src|href)="(\/v82(?:-1222)?\/(?:img|vid|fonts)\/[^"]+)"/g)){
      assert.ok(imported.has(url.slice(1)),p.key+" "+url);
      assert.ok(existsSync("public"+url),p.key+" "+url);
    }
    assert.doesNotMatch(markup(p),/data:image|<script\b|<iframe\b|<form\b|<link\b|\son[a-z]+\s*=|javascript:/i,p.key);
  }
});

test("SITE13: all 27 desktop demonstrations get a narration with positive durations and 3 phone demos get per-step audio",()=>{
  let desktops=0,phones=0;
  for(const p of pages){
    const raw=markup(p);
    if(p.dpData){
      desktops++;
      const match=raw.match(/<audio\b[^>]*data-site13-audio="desktop"[^>]*>/);
      assert.ok(match,p.key);
      const durations=match[0].match(/data-site13-durations="([^"]+)"/);
      assert.ok(durations,p.key);
      const values=JSON.parse(durations[1]);
      assert.equal(values.length,p.dpData.length,p.key);
      assert.ok(values.every((v:number)=>Number.isFinite(v)&&v>0),p.key);
      assert.match(raw,/class="site13-transcript"/);
      for(const scene of p.dpData){
        assert.ok(scene.beats.every((b:any,i:number)=>i===0||b.t>=scene.beats[i-1].t),p.key+" time order");
      }
    }
    if(p.phData){phones++;assert.equal((raw.match(/data-site13-audio="phone"/g)||[]).length,p.phData.length,p.key);}
    assert.equal((raw.match(/class="pnx"/g)||[]).length,1,p.key);
    assert.doesNotMatch(raw,/class="(?:dp-snd|hs-snd|fx2-snd)"/,p.key);
  }
  assert.equal(desktops,27);
  assert.equal(phones,3);
});

test("SITE13: reference changes in Chat, Tempo, Help Desk, FluxOs and Public Works",()=>{
  const chat=byKey.get("func-chat")!;
  assert.equal(chat.phData.length,4);
  assert.equal(chat.dpData.length,6);
  for(const content of ["A conversa da obra fica com a empresa","No computador de quem gerencia","O prestador entra por um link","O combinado com aceite por código","A prova na hora em que você precisa","O pagamento aprovado na conversa","A mensagem vira tarefa"])assert.ok(markup(chat).includes(content),content);
  assert.match(markup(byKey.get("func-gestao-de-tempo")!),/Saiba quanto tempo cada colaborador/);
  assert.match(markup(byKey.get("func-help-desk")!),/O seu cliente abre o chamado/);
  const flux=markup(byKey.get("func-fluxos")!);
  assert.match(flux,/data-site13-flow="true"/);
  assert.match(flux,/data-site13-collection="true"/);
  assert.match(flux,/aspect-ratio:1700\/900/);
  const publicWorks=markup(byKey.get("seg-obras-publicas-e-licitacoes")!);
  for(const content of ["Do orçamento ao dinheiro na conta","Saiba exatamente onde seu dinheiro está parado","As ferramentas que esse tipo de empresa mais usa","Desenvolvido por quem conhece as obras públicas","Menos improviso. Mais controle.","Quanto custa organizar sua operação?","Exemplo ilustrativo"])assert.ok(publicWorks.includes(content),content);
  assert.match(publicWorks,/href="\/planos"/);
  assert.doesNotMatch(publicWorks,/R\$ 399|R\$ 499|R\$ 799/);
  const pricingPage=JSON.parse(read("src/lib/v82-extra/precos.json"));
  assert.match(pricingPage.html,/id="separado"/);
});

test("SITE13: audio mapping respects seek, scaled duration, boundaries and invalid metadata",()=>{
  assert.deepEqual(locateNarration(0,20,[5,5]),{index:0,progress:0});
  assert.deepEqual(locateNarration(5,20,[5,5]),{index:0,progress:.5});
  assert.deepEqual(locateNarration(10,20,[5,5]),{index:1,progress:0});
  assert.deepEqual(locateNarration(15,20,[5,5]),{index:1,progress:.5});
  assert.deepEqual(locateNarration(99,20,[5,5]),{index:1,progress:1});
  assert.deepEqual(locateNarration(-1,20,[5,5]),{index:0,progress:0});
  assert.deepEqual(locateNarration(3,NaN,[4,2]),{index:0,progress:.75});
  assert.deepEqual(locateNarration(1,10,[0,2]),{index:0,progress:0});
});

test("SITE13: original real lead form, January campaign and EVA flows stay wired; audio cleanup is scoped",()=>{
  const detail=read("src/components/v82-details/V82DetailPage.tsx");
  assert.match(detail,/<DemoForm variant="v82"/);
  assert.match(detail,/NEXT_PUBLIC_V82_LAUNCH_OFFER/);
  assert.match(read("src/components/Header.tsx"),/januaryCampaignLink/);
  assert.match(read("src/components/home-v82/HomeV82Content.tsx"),/januaryCampaignLink/);
  const motion=read("src/components/v82-details/detailMotion.ts");
  for(const item of ["attachSite13Flow","attachSite13Collection","attachSite13Narrations","locateNarration","aspectRatio","seeked","pause()","prefers-reduced-motion"])assert.ok(motion.includes(item),item);
  const coordinator=read("src/components/Site13MediaCoordinator.tsx");
  assert.match(coordinator,/removeEventListener\("play"/);
  assert.match(coordinator,/visibilitychange/);
  assert.match(coordinator,/site13:pause-narration/);
  assert.match(read("src/components/eva/EvaCallWidget.tsx"),/site13:pause-narration/);
  assert.equal((read("src/app/layout.tsx").match(/<Site13MediaCoordinator\s*\/>/g)||[]).length,1);
  assert.doesNotMatch(motion,/eval\(|new Function\(|fetch\(/);
});


test("SITE13 FIX01: the header reproduces the reference order, blue speaker and double pulse without changing audio behavior",()=>{
  const header=read("src/components/Header.tsx");
  const right=header.slice(header.indexOf('className="v82-right"'),header.indexOf('ref={burger}'));
  const login=right.indexOf('className="v82-login"');
  const wa=right.indexOf('className="v82-wa"');
  const speaker=right.indexOf("<PageNarration");
  const cta=right.indexOf('className="v82-cta"');
  assert.ok(login>=0&&login<wa&&wa<speaker&&speaker<cta);
  assert.match(right,/href="\/demo"[^>]*>Solicite uma demonstração/);
  const component=read("src/components/PageNarration.tsx");
  assert.match(component,/aria-pressed=\{playing\}/);
  assert.match(component,/className="site13-speaker-stop"/);
  assert.match(component,/className="site13-sound-wave-one"/);
  assert.match(component,/audio.current\?\.play\(\)/);
  assert.match(component,/audio.current\?\.pause\(\)/);
  assert.match(component,/Ler a transcrição do áudio/);
  assert.match(component,/className="site13-transcript-toggle"[^>]*/);
  assert.doesNotMatch(component,/<audio[^>]*controls/);
  const css=read("src/app/site-v82.css");
  assert.match(css,/\.site13-summary-trigger\{[^}]*background:#2563EB;color:#fff/);
  assert.match(css,/site13-header-audio-ring 1\.4s ease-out infinite/);
  assert.match(css,/animation-delay:\.7s/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)\{\.site13-summary-trigger[^}]*animation:none!important/);
});

test("Áudio do topo: blog e todos os artigos com áudio têm transcrição revisada",()=>{
  const transcripts=JSON.parse(read("src/lib/site17/transcripts.json")) as Record<string,string>;
  assert.equal(Object.keys(transcripts).length,26);
  for(const [key,text] of Object.entries(transcripts)){
    assert.ok(reference.find((p:any)=>p.reference===key)?.summaryAudio,key);
    assert.ok(text.length>150,key);assert.equal(text.split("Dr. Tasks. Feito por quem constrói").length,2,key);
  }
});
