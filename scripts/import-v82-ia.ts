// Regenerates the /ia page from the v82 prototype (referencias/animacoes-v82/ia.html):
// static markup -> src/lib/v82-extra/ia.json, page CSS scoped to the route -> public/v82-pages/ia.css,
// demo scenes and selection boxes -> src/lib/v82IaData.json. The prototype scripts are NOT copied;
// their behaviour is ported in src/components/v82-extra/iaMotion.ts.
// Uso: node --experimental-strip-types scripts/import-v82-ia.ts [caminho/ia.html]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolveV82 } from "../src/lib/siteV82.ts";
import { scopeCss } from "./v82ScopeCss.ts";

const source = process.argv[2] ?? "referencias/animacoes-v82/ia.html";
const proto = readFileSync(source, "utf8");
const SCOPE = '.v82-extra[data-page="ia"]';
const fail = (msg: string): never => { console.error(msg); process.exit(1); };

// Screens that only exist in the 12/22 media set.
const IMG_1222 = new Set(["nfse", "contrato", "emails"]);
const image = (key: string) => `/v82${IMG_1222.has(key) ? "-1222" : ""}/img/ia-${key}.webp`;
const route = (href: string) => {
  if (href === "index.html#demo") return "/demo";
  if (href === "index.html#modulos") return "/#modulos";
  return resolveV82(href) ?? fail(`Link sem rota no site: ${href}`);
};

/* ---------- markup ---------- */
let html = (proto.match(/<main>([\s\S]*?)<\/main>/) ?? fail("<main> não encontrado"))[1];
html = html.replace(/src="data:image\/webp;base64,[^"]+"/, `src="${image("bancos")}"`);
html = html.replace(/href="([\w-]+\.html(?:#[\w-]+)?)"/g, (_, h) => `href="${route(h)}"`);
// The prototype hides this note in its final stylesheet (#pbmc); drop it instead of shipping hidden text.
html = html.replace(/\s*<p class="ix-n">[\s\S]*?<\/p>/, "");
// The pitch button and its transcript live in the header (PageNarration), as in the prototype.
const pitch = proto.match(/<button class="hs-snd" data-src="([^"]+)"[^>]*title="([^"]+)"[\s\S]*?<\/button><details class="tx">[\s\S]*?<p>([^<]+)<\/p>/) ?? fail("botão de áudio do topo não encontrado");
const narration = { src: `/v82-1222/${pitch[1]}`, label: pitch[2], transcript: pitch[3] };
if (!existsSync(`public${narration.src}`)) fail(`Áudio ausente: ${narration.src}`);
const json = JSON.parse(readFileSync("src/lib/v82-extra/ia.json", "utf8"));
const title = (proto.match(/<title>([^<]+)<\/title>/) ?? fail("title"))[1].replace(/\s*\|\s*Dr\. Tasks$/, "");
const description = (proto.match(/<meta name="description" content="([^"]+)"/) ?? fail("description"))[1];
// FAQ structured data of the prototype (questions and answers only; URLs come from the site config).
const faqLd = JSON.parse((proto.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema.org","@type":"FAQPage"[\s\S]*?)<\/script>/) ?? fail("FAQPage"))[1]);
const faq = faqLd.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => ({ q: q.name, a: q.acceptedAnswer.text }));
writeFileSync("src/lib/v82-extra/ia.json", JSON.stringify({ ...json, title, description, html: html.trim() + "\n", draft: false, narration, faq }, null, 2) + "\n");

/* ---------- scenes ---------- */
const script = (proto.match(/<script>\s*\/\* v69:[\s\S]*?<\/script>/) ?? fail("script v69"))[0];
const D = JSON.parse((script.match(/var D=(\[\[[\s\S]*?\]\]),BX=/) ?? fail("D"))[1]) as string[][];
const BX = JSON.parse((script.match(/BX=(\{[\s\S]*?\}),C=\[/) ?? fail("BX"))[1]) as Record<string, number[][]>;
const VS = JSON.parse((script.match(/VS=(\{[\s\S]*?\});/) ?? fail("VS"))[1]) as { t: string[]; fim: string };
const scenes = D.map(([key, name, href, question, file, answer]) => ({ key, name, href: route(href), image: image(key), question, file, answer }));
const voice = { scenes: VS.t.map(v => `/v82-1222/${v}`), end: `/v82-1222/${VS.fim}` };
for (const s of scenes) if (!existsSync(`public${s.image}`)) fail(`Tela ausente: ${s.image}`);
for (const v of [...voice.scenes, voice.end]) if (!existsSync(`public${v}`)) fail(`Áudio ausente: ${v}`);
writeFileSync("src/lib/v82IaData.json", JSON.stringify({ scenes, boxes: scenes.map(s => BX[s.key] ?? []), voice }, null, 1) + "\n");

/* ---------- css ---------- */
const styles = [...proto.matchAll(/<style(?: id="(\w+)")?>([\s\S]*?)<\/style>/g)];
// Site-owned pieces (header, Eva, footer map, cookies) are left to the site; #pbmc only for its .ix-n rule.
const keep = (id: string | undefined) => id === undefined || ["iamc", "hsh", "fxn"].includes(id);
const { css, frames } = scopeCss(styles.filter(m => keep(m[1])).map(m => m[2]).join("\n"), SCOPE, "v82ia-");
const site = `
/* Site adaptation (not in the prototype). */
${SCOPE}{padding-top:var(--v82-header-height);overflow-x:clip;min-width:0}
${SCOPE} :is(a,button,input,summary):focus-visible{outline:3px solid #60a5fa;outline-offset:3px}
${SCOPE} [hidden]{display:none!important}
${SCOPE} [id]{scroll-margin-top:calc(var(--v82-header-height) + 20px)}
/* The transcript toggle sits inside the window bar, beside the sound button, so the window top lines up with the chat card. */
${SCOPE} .ix-g>div:last-child{position:relative;min-width:0}
${SCOPE} .ia-txl{position:absolute;top:7px;right:48px;z-index:6;margin:0}
${SCOPE} .ix-bar span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:62px}
/* Where the seven tabs fit on one row, the row fills the demo width, so its right edge meets the window's. */
@media (min-width:1220px){${SCOPE} .ix-tabs button{flex:1 1 auto}}
/* Side by side, the window card grows with the chat card (the screen keeps its 16:10 ratio, so the swarm boxes stay on target), so both columns end on the same line. */
@media (min-width:901px){${SCOPE} .ix-g>div:last-child{display:flex;flex-direction:column}${SCOPE} .ix-win{flex:1}}
`;
const cssText = `/* v82 prototype ia.html, scoped to this route by scripts/import-v82-ia.ts. */\n${css}${site}`;
writeFileSync("public/v82-pages/ia.css", cssText);
// The stylesheet is a static file: its content hash goes in the page's link, so browsers never keep an old copy.
const page = JSON.parse(readFileSync("src/lib/v82-extra/ia.json", "utf8"));
page.cssVersion = createHash("sha256").update(cssText).digest("hex").slice(0, 10);
writeFileSync("src/lib/v82-extra/ia.json", JSON.stringify(page, null, 2) + "\n");
console.log(`ia: ${scenes.length} cenas, ${frames.size} keyframes, ${css.length} bytes de CSS`);
