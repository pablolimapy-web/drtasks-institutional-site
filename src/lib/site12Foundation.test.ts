import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { normalizeWhatsAppNumber } from "./whatsappContact.ts";

const read = (path: string) => readFileSync(path, "utf8");
const reference = JSON.parse(read("src/lib/site12/reference.json"));
const editorial = JSON.parse(read("src/lib/site12/editorial.json"));
const manifest = JSON.parse(read("scripts/site12-assets.json"));
const assets = manifest.assets;
const pages = reference.pages as Array<{reference:string;route:string|null;state:string;category:string;summaryAudio:string|null;newHeadings:string[]}>;

test("SITE12: complete reference inventory separates 72 implemented, 0 planned and 404", () => {
  assert.equal(pages.length, 73);
  assert.equal(new Set(pages.map(page => page.reference)).size, 73);
  assert.equal(pages.filter(page => page.state === "existing").length, 72);
  assert.equal(pages.filter(page => page.state === "planned").length, 0);
  assert.deepEqual(pages.filter(page => page.state === "not-found").map(page => page.reference), ["404.html"]);
  assert.equal(pages.filter(page => page.category === "functionality").length, 26);
  assert.equal(pages.filter(page => page.category === "segment").length, 7);
  assert.equal(pages.filter(page => page.category === "article").length, 25);
  for (const page of pages) {
    if (page.summaryAudio) assert.ok(Object.hasOwn(assets,page.summaryAudio),page.reference);
    if (page.state !== "existing") continue;
    assert.ok(page.route);
    const path = page.route!;
    if (/^\/blog\/[^/]+$/.test(path)) { assert.ok(existsSync("src/app/blog/[slug]/page.tsx")); continue; }
    const dynamic = /^\/(funcionalidades|segmentos)\/([^/]+)$/.exec(path);
    if (dynamic) {
      assert.ok(existsSync(`src/app/${dynamic[1]}/[slug]/page.tsx`));
      assert.ok(existsSync(`src/lib/v82-pages/${page.reference.replace(".html",".json")}`));
    } else assert.ok(existsSync(`src/app${path === "/" ? "" : path}/page.tsx`),path);
  }
});

test("SITE12: only existing routes get compatibility redirects; preserve original redirects and 404", () => {
  const output = execFileSync(process.execPath,["--input-type=module","-e",
    'import config from "./next.config.mjs"; import { PHASE_PRODUCTION_BUILD } from "next/constants.js"; console.log(JSON.stringify(await config(PHASE_PRODUCTION_BUILD).redirects()));'],{encoding:"utf8"});
  const redirects = JSON.parse(output) as Array<{source:string;destination:string;permanent:boolean}>;
  assert.equal(redirects.length,74);
  assert.equal(new Set(redirects.map(r => r.source)).size,74);
  assert.ok(redirects.some(r => r.source==="/cadastro" && r.destination==="/demo"));
  assert.ok(redirects.some(r => r.source==="/teste-gratis" && r.destination==="/demo"));
  for(const page of pages) {
    const redirect=redirects.find(r=>r.source==="/"+page.reference);
    if(page.state==="existing") {
      assert.equal(redirect?.destination,page.route);
      assert.equal(redirect?.permanent,false);
    } else assert.equal(redirect,undefined,page.reference);
  }
});

test("SITE17 FIX01: preserve dev/build directories and protect downloads in both phases", () => {
  const output = execFileSync(process.execPath,["--input-type=module","-e",
    'import config from "./next.config.mjs"; import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants.js"; const result = await Promise.all([PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD].map(async phase => { const c = config(phase); return { distDir:c.distDir, reactStrictMode:c.reactStrictMode, poweredByHeader:c.poweredByHeader, compress:c.compress, redirects:await c.redirects(), headers:await c.headers() }; })); console.log(JSON.stringify(result));'],{encoding:"utf8"});
  const [dev, build] = JSON.parse(output);
  assert.equal(dev.distDir,".next-dev");
  assert.equal(build.distDir,".next");
  assert.deepEqual(dev.redirects,build.redirects);
  assert.equal(dev.redirects.length,74);
  assert.deepEqual(dev.headers,build.headers);
  for (const c of [dev,build]) {
    assert.equal(c.reactStrictMode,true);
    assert.equal(c.poweredByHeader,false);
    assert.equal(c.compress,true);
    const rule=c.headers.find((r:{source:string})=>r.source==="/site17/downloads/:file");
    assert.ok(rule);
    const headers=Object.fromEntries(rule.headers.map((h:{key:string;value:string})=>[h.key,h.value]));
    assert.equal(headers["Content-Disposition"],"attachment");
    assert.equal(headers["X-Content-Type-Options"],"nosniff");
    assert.equal(headers["X-Robots-Tag"],"noindex, nofollow");
    assert.equal(headers["Content-Security-Policy"],"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; sandbox");
  }
});

test("SITE12: 488 verified assets, no old asset replacement, no executable or HTML target", () => {
  const entries = Object.values(assets) as Array<{target:string;bytes:number;sha256:string;change:string}>;
  assert.equal(entries.length,488);
  assert.equal(entries.filter(x=>x.change==="same").length,216);
  assert.equal(entries.filter(x=>x.change==="new").length,210);
  assert.equal(entries.filter(x=>x.change==="changed").length,12);
  assert.equal(entries.filter(x=>x.change==="embedded").length,50);
  assert.match(manifest.archive.sha256,/^[a-f0-9]{64}$/);
  for(const entry of entries) {
    assert.match(entry.target,/^v82(?:-1222)?\/(?:img|vid)\/[\w./-]+\.(?:webp|jpg|png|svg|mp3|mp4)$/i);
    assert.doesNotMatch(entry.target,/\.\.\//);
    assert.match(entry.sha256,/^[a-f0-9]{64}$/);
    assert.ok(entry.bytes > 0);
    if(entry.change!=="same")assert.ok(entry.target.startsWith("v82-1222/"));
    assert.ok(existsSync("public/"+entry.target), "Execute a importação SITE12: "+entry.target);
  }
});

test("SITE12: editorial metadata is structured, blog, materials and podcast released", () => {
  assert.equal(editorial.publication,"blog-materials-and-podcast");
  assert.equal(editorial.articles.length,25);assert.equal(editorial.materials.length,40);assert.equal(editorial.episodes.length,10);
  const articleCounts = new Map<string,number>();
  for(const item of editorial.articles) {
    articleCounts.set(item.category,(articleCounts.get(item.category) ?? 0)+1);
    assert.ok(Object.hasOwn(assets,item.poster) && Object.hasOwn(assets,item.previewVideo));
    assert.ok(pages.some(page=>page.state==="existing" && page.reference===item.reference && page.route===item.route));
  }
  assert.deepEqual(Object.fromEntries(articleCounts),{comparativos:12,engenheiros:5,arquitetos:4,estudantes:4});
  assert.equal(new Set(editorial.materials.map((m:{slug:string})=>m.slug)).size,40);
  for(const item of editorial.materials) {
    assert.ok(Object.hasOwn(assets,item.cover));
    for(const related of item.related)assert.ok(editorial.materials.some((m:{slug:string})=>m.slug===related),related);
  }
  let last=0;
  for(const episode of editorial.episodes) {
    assert.ok(Object.hasOwn(assets,episode.cover) && Object.hasOwn(assets,episode.audio));
    assert.ok(episode.startSeconds>=last && episode.endSeconds>episode.startSeconds && episode.endSeconds<=3887.448);
    last=episode.endSeconds;
  }
  const sitemap=read("src/app/sitemap.ts");
  assert.match(sitemap,/site17Routes/);
  assert.match(sitemap,/\/podcast/);
  assert.doesNotMatch(read("src/lib/site12/editorial.json"),/<script\b|<iframe\b|data:image\//i);
});

test("SITE12: new headline and all eleven module previews use the versioned reference", () => {
  const home=read("src/components/home-v82/HomeV82Content.tsx");
  for(const text of ["Controle suas obras.","Proteja sua margem.","Acelere seus recebimentos.","Conhecer o sistema"]) assert.ok(home.includes(text),text);
  const modules=read("src/components/home-v82/module-data.tsx");
  const images=[...modules.matchAll(/image: "\/(v82-1222\/img\/[^"]+)"/g)].map(match=>match[1]);
  assert.equal(images.length,11);
  for(const path of images) {
    const asset=assets[path.replace("v82-1222/","")];
    assert.equal(asset.target,path);
    assert.equal(asset.change,"changed");
  }
  const ui=read("src/components/home-v82/HomeV82Interactions.tsx");
  assert.match(ui,/height=\{1400\} loading="lazy" src=\{item.image\} width=\{2240\}/);
  assert.match(ui,/attachHomeMotion/);
  assert.match(ui,/<DemoForm\s*\/>/);
});

test("SITE12: malformed or recipient-less WhatsApp cannot be activated",()=>{
  for(const value of [undefined,"","0","00123456789","abc5511999999999","+55+11 99999-9999","https://wa.me/5511999999999","1234567","1234567890123456"]) {
    assert.equal(normalizeWhatsAppNumber(value),"",String(value));
  }
  assert.equal(normalizeWhatsAppNumber("+55 (11) 99999-9999"),"5511999999999");
  assert.equal(normalizeWhatsAppNumber("5511999999999"),"5511999999999");
  for(const path of ["src/components/Header.tsx","src/components/home-v82/HomeV82Interactions.tsx","src/components/eva/EvaCallWidget.tsx"]) {
    assert.match(read(path),/normalizeWhatsAppNumber\(process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER\)/);
  }
});
