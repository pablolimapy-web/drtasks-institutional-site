// Regenerates the /ia page from the v82 prototype (referencias/animacoes-v82/ia.html):
// static markup -> src/lib/v82-extra/ia.json, page CSS scoped to the route -> public/v82-pages/ia.css,
// demo scenes and selection boxes -> src/lib/v82IaData.json. The prototype scripts are NOT copied;
// their behaviour is ported in src/components/v82-extra/iaMotion.ts.
// Uso: node --experimental-strip-types scripts/import-v82-ia.ts [caminho/ia.html]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolveV82 } from "../src/lib/siteV82.ts";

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
// The pitch button and its transcript live in the prototype header; the site header is shared,
// so they move to the breadcrumb (the prototype already styles `.crumb .hs-snd` / `.crumb .tx-g`).
const head = proto.match(/<button class="hs-snd"[\s\S]*?<\/button><details class="tx">[\s\S]*?<\/details>/) ?? fail("botão de áudio do topo não encontrado");
const pitch = head[0].replace('data-src="vid/ia-pitch.mp3"', 'data-src="/v82-1222/vid/ia-pitch.mp3"');
html = html.replace(/<p class="crumb">([\s\S]*?)<\/p>/, (_, inner) => `<div class="crumb">${inner}<span class="tx-g">${pitch}</span></div>`);
const json = JSON.parse(readFileSync("src/lib/v82-extra/ia.json", "utf8"));
const title = (proto.match(/<title>([^<]+)<\/title>/) ?? fail("title"))[1].replace(/\s*\|\s*Dr\. Tasks$/, "");
const description = (proto.match(/<meta name="description" content="([^"]+)"/) ?? fail("description"))[1];
// FAQ structured data of the prototype (questions and answers only; URLs come from the site config).
const faqLd = JSON.parse((proto.match(/<script type="application\/ld\+json">(\{"@context":"https:\/\/schema.org","@type":"FAQPage"[\s\S]*?)<\/script>/) ?? fail("FAQPage"))[1]);
const faq = faqLd.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => ({ q: q.name, a: q.acceptedAnswer.text }));
writeFileSync("src/lib/v82-extra/ia.json", JSON.stringify({ ...json, title, description, html: html.trim() + "\n", draft: false, faq }, null, 2) + "\n");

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
let css = styles.filter(m => keep(m[1])).map(m => m[2]).join("\n").replace(/\/\*[\s\S]*?\*\//g, "");
type Node = { sel: string; body: string | Node[] };
function parse(text: string): Node[] {
  const out: Node[] = []; let i = 0;
  while (i < text.length) {
    const open = text.indexOf("{", i); if (open < 0) break;
    const sel = text.slice(i, open).trim();
    let depth = 1, j = open + 1;
    for (; j < text.length && depth; j++) { if (text[j] === "{") depth++; else if (text[j] === "}") depth--; }
    const body = text.slice(open + 1, j - 1);
    out.push({ sel, body: /^@(media|supports)/.test(sel) ? parse(body) : body.trim() });
    i = j;
  }
  return out;
}
const SITE = /^(\.top|\.drawer|\.mega|header|footer|\.eva|body\.noite|body footer|\.ofb|\.ck-)/;
const scopeSel = (s: string) => {
  s = s.trim();
  if (SITE.test(s)) return null;
  if (s === "*") return `:where(${SCOPE}) *`;
  if (s === "body" || s === ":root") return SCOPE;
  return `${SCOPE} ${s}`;
};
const frames = new Set<string>();
function emit(nodes: Node[]): string {
  return nodes.map(n => {
    if (Array.isArray(n.body)) { const inner = emit(n.body); return inner.trim() ? `${n.sel}{\n${inner}}\n` : ""; }
    if (n.sel.startsWith("@keyframes")) { if (/^@keyframes\s+eva/.test(n.sel)) return ""; frames.add(n.sel.split(/\s+/)[1]); return `${n.sel}{${n.body}}\n`; }
    const sels = n.sel.split(",").map(scopeSel).filter(Boolean);
    return sels.length ? `${sels.join(",")}{${n.body}}\n` : "";
  }).join("");
}
css = emit(parse(css));
// Keyframes are global: prefix them so they never collide with another route's stylesheet.
for (const f of frames) css = css.replace(new RegExp(`(@keyframes |animation(?:-name)?:[^;}]*?)\\b${f}\\b`, "g"), `$1v82ia-${f}`);
const site = `
/* Site adaptation (not in the prototype). */
${SCOPE}{padding-top:var(--v82-header-height);overflow-x:clip;min-width:0}
${SCOPE} :is(a,button,input,summary):focus-visible{outline:3px solid #60a5fa;outline-offset:3px}
${SCOPE} [hidden]{display:none!important}
${SCOPE} [id]{scroll-margin-top:calc(var(--v82-header-height) + 20px)}
${SCOPE} .crumb{position:relative}
${SCOPE} .crumb .tx-g{display:inline-flex;vertical-align:middle;margin-left:10px}
${SCOPE} .crumb .tx-g .hs-snd{margin:0}
${SCOPE} .crumb .tx-p{top:calc(100% + 10px)}
`;
writeFileSync("public/v82-pages/ia.css", `/* v82 prototype ia.html, scoped to this route by scripts/import-v82-ia.ts. */\n${css}${site}`);
console.log(`ia: ${scenes.length} cenas, ${frames.size} keyframes, ${css.length} bytes de CSS`);
