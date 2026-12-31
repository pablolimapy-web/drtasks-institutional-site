import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { episodeCategories, episodeFromHash, episodeHash, episodeReference, filterEpisodes, formatEpisodeDuration, normalizePodcastText, podcastChannels, type Episode } from "./site18Podcast.ts";
const read = (path: string) => readFileSync(path,"utf8");
const json = (path: string) => JSON.parse(read(path));
const editorial = json("src/lib/site12/editorial.json");
const reference = json("src/lib/site12/reference.json");
const assets = json("scripts/site12-assets.json").assets;
const details = json("src/lib/site18/episode-details.json");
const clips = json("src/lib/site18/clips.json");
const episodes: Episode[] = editorial.episodes.map((e:any) => ({
  ...e,...details[e.slug],coverUrl:"/"+assets[e.cover].target,
  audioUrl:"/site18/podcast/"+e.slug+".mp3",durationSeconds:clips[e.slug].durationSeconds,
  relatedUrl:reference.pages.find((r:any)=>r.reference===e.relatedReference&&r.state==="existing")?.route??null
}));
const digest = (path:string) => createHash("sha256").update(readFileSync(path)).digest("hex");

test("SITE18: all ten supplied episodes, exact ordering, one partial RDO and special finale",()=>{
  assert.equal(episodes.length,10);
  assert.equal(new Set(episodes.map(e=>e.slug)).size,10);
  assert.deepEqual(episodes.map(e=>e.number),[1,2,3,4,5,6,7,8,9,10]);
  assert.ok(episodes.every(e=>e.season===1 && e.title && e.description && e.guest && e.role));
  assert.deepEqual(episodes.filter(e=>e.partial).map(e=>e.slug),["rdo"]);
  assert.deepEqual(episodes.filter(e=>e.special).map(e=>e.slug),["especial"]);
  assert.deepEqual(Object.keys(details),episodes.map(e=>e.slug));
  assert.deepEqual(Object.keys(clips),episodes.map(e=>e.slug));
});
test("SITE18: preserve source audio, supply separate verified MP3s of expected durations",()=>{
  const source=assets["vid/podcast-temporada-1.mp3"];
  assert.equal(digest("public/"+source.target),source.sha256);
  assert.equal(readFileSync("public/"+source.target).length,source.bytes);
  assert.equal(new Set(episodes.map(e=>e.audioUrl)).size,10);
  const hashes=new Set<string>();
  for(const e of editorial.episodes) {
    const path="public/site18/podcast/"+e.slug+".mp3";
    const bytes=readFileSync(path), meta=clips[e.slug];
    assert.ok(meta.bytes>100000);
    assert.equal(bytes.length,meta.bytes);
    assert.equal(digest(path),meta.sha256);
    assert.ok(!hashes.has(meta.sha256));hashes.add(meta.sha256);
    assert.equal(bytes[0],0xff);
    assert.equal(bytes[1]&0xe0,0xe0);
    assert.ok(Math.abs(meta.durationSeconds-(e.endSeconds-e.startSeconds))<.12,e.slug);
  }
  assert.equal(hashes.size,10);
});
test("SITE18: original covers and topic lists, safe internal related routes",()=>{
  for(const e of episodes) {
    assert.ok(existsSync("public"+e.coverUrl),e.slug);
    assert.ok(e.topics.length>=4,e.slug);
    assert.ok(e.openingQuestion.length>25);
    if(e.slug!=="especial")assert.ok(e.relatedUrl?.startsWith("/"),e.slug);
    else assert.equal(e.relatedUrl,null);
  }
});
test("SITE18: search normalizes accents, matches multiple terms and combines category",()=>{
  assert.equal(normalizePodcastText("  ORÇAMENTO  "),"orcamento");
  assert.equal(filterEpisodes(episodes,1,"","").length,10);
  assert.deepEqual(filterEpisodes(episodes,1,"Finanças","renata margem").map(e=>e.slug),["lucro"]);
  assert.deepEqual(filterEpisodes(episodes,1,"Compras","diego preco").map(e=>e.slug),["compras"]);
  assert.deepEqual(filterEpisodes(episodes,1,"","rdo previa").map(e=>e.slug),["rdo"]);
  assert.equal(filterEpisodes(episodes,1,"Licitações","renata").length,0);
  assert.equal(filterEpisodes(episodes,1,"","impossível-termo").length,0);
  assert.equal(episodeCategories.reduce((sum,c)=>sum+filterEpisodes(episodes,1,c,"").length,0),10);
});
test("SITE18: future seasons do not expose or fabricate episodes",()=>{
  for(const season of [2,3,4])assert.equal(filterEpisodes(episodes,season,"","").length,0);
  const code=read("src/components/site18/PodcastCatalog.tsx");
  assert.match(code,/Em breve/);assert.match(code,/Ver temporada 1/);
});
test("SITE18: internal episode permalink is allow-listed, share identifies preview and fictional guest",()=>{
  for(const e of episodes)assert.equal(episodeFromHash(episodes,episodeHash(e.slug)),e);
  for(const hash of ["#temporadas","#episodio=","#episodio=unknown","#episodio=https://evil.example","#episodio=lucro&redirect=bad","#episodio=../lucro"])assert.equal(episodeFromHash(episodes,hash),null);
  const ref=episodeReference(episodes[1],"https://drtasks.com.br/podcast#episodio=rdo");
  assert.match(ref,/Prévia em áudio/);assert.match(ref,/personagem fictício de IA/);assert.match(ref,/#episodio=rdo$/);
  assert.match(episodeReference(episodes[0],"https://drtasks.com.br/podcast#episodio=lucro"),/Episódio em áudio/);
});
test("SITE18: time display and official platform destinations",()=>{
  assert.equal(formatEpisodeDuration(452.32),"7:32");
  assert.equal(formatEpisodeDuration(8),"0:08");
  assert.equal(formatEpisodeDuration(NaN),"0:00");
  assert.equal(formatEpisodeDuration(-1),"0:00");
  assert.deepEqual(podcastChannels.map(c=>c.href),["https://www.youtube.com/@DrTasksBr","https://www.instagram.com/drtasksbr/","https://www.tiktok.com/@DrTasksBr"]);
});
test("SITE18: actual route, legacy link, sitemap, navigation and metadata",()=>{
  assert.equal(reference.pages.find((r:any)=>r.reference==="podcast.html").state,"existing");
  assert.equal(editorial.publication,"blog-materials-and-podcast");
  const page=read("src/app/podcast/page.tsx");
  assert.match(page,/createPageMetadata\(title, description, "\/podcast"\)/);
  assert.match(page,/<Header dark \/>/);assert.match(page,/<Footer\/>/);assert.match(page,/Personagens e cenários fictícios criados com IA/);
  assert.match(read("src/lib/siteV82.ts"),/"podcast.html": "\/podcast"/);
  assert.match(read("src/lib/siteV82.ts"),/"label":"Podcast","reference":"podcast.html"/);
  assert.match(read("src/app/sitemap.ts"),/"\/podcast"/);
  assert.match(read("src/components/Header.tsx"),/reference="podcast.html"/);
  for(const path of ["src/app/blog/page.tsx","src/app/materiais-gratuitos/page.tsx"])assert.match(read(path),/href="\/podcast"/);
});
test("SITE18: native bounded media, no autoplay, modal focus and shared EVA arbitration",()=>{
  const code=read("src/components/site18/PodcastCatalog.tsx");
  assert.match(code,/audio ref=\{audio\} src=\{episode.audioUrl\} data-site13-audio="podcast" controls preload="none"/);
  assert.doesNotMatch(code,/autoPlay|dangerouslySetInnerHTML|<iframe|<video|podcast-temporada-1\.mp3/);
  assert.match(code,/showModal\(\)/);assert.match(code,/onClose=\{finishClose\}/);assert.match(code,/restore\.current\.focus\(\)/);
  assert.match(code,/ArrowRight/);assert.match(code,/ArrowLeft/);assert.match(code,/aria-selected/);
  const coordinator=read("src/components/Site13MediaCoordinator.tsx");
  assert.match(coordinator,/audio\[data-site13-audio\]/);assert.match(coordinator,/site16:eva-voice/);assert.match(coordinator,/volumechange/);assert.match(coordinator,/visibilitychange/);
});
test("SITE18: no CRM or external media player, flex warning removed",()=>{
  const content=["src/app/podcast/page.tsx","src/components/site18/PodcastCatalog.tsx","src/lib/site18Podcast.ts","src/lib/site18Data.ts"].map(read).join("\n");
  assert.doesNotMatch(content,/\/api\/|\bfetch\(|iframe|crm/i);
  assert.doesNotMatch(read("src/components/site17/editorial.css"),/align-items:end;/);
  assert.match(read("src/components/site17/editorial.css"),/align-items:flex-end;/);
  const css=read("src/components/site18/podcast.css");
  assert.match(css,/max-width:700px/);assert.match(css,/prefers-reduced-motion:reduce/);
});
