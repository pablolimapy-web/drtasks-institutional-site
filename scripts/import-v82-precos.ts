// Regenerates /planos from the v82 prototype (referencias/animacoes-v82/precos.html):
// static markup -> src/lib/v82-extra/precos.json, page CSS scoped to the route -> public/v82-pages/precos.css.
// The prototype scripts are NOT copied; their behaviour is ported in src/components/v82-extra/precosMotion.ts and
// the two dialogs (demonstration and exit offer) in src/components/v82-extra/PricingDialogs.tsx.
// Uso: node --experimental-strip-types scripts/import-v82-precos.ts [caminho/precos.html]
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolveV82 } from "../src/lib/siteV82.ts";
import { scopeCss } from "./v82ScopeCss.ts";

const source = process.argv[2] ?? "referencias/animacoes-v82/precos.html";
const proto = readFileSync(source, "utf8");
const SCOPE = '.v82-extra[data-page="precos"]';
const fail = (msg: string): never => { console.error(msg); process.exit(1); };
const pick = (re: RegExp, what: string) => proto.match(re) ?? fail(`${what} não encontrado`);

/* ---------- markup ---------- */
let html = pick(/<main>([\s\S]*?)<\/main>/, "<main>")[1].trim() + "\n" + pick(/<div class="mbar"[\s\S]*?<\/div>/, "barra do celular")[0];
html = html.replace(/href="([^"]+)"/g, (_, h: string) => {
  if (h === "#demo") return 'href="/demo"'; // real page without JavaScript; the dialog opens over it otherwise
  if (h.startsWith("https://wa.me/")) return 'href="#whatsapp"'; // number filled in by the route
  if (h.startsWith("#")) return `href="${h}"`;
  return `href="${resolveV82(h) ?? (h.startsWith("contratar.html") ? "/checkout" + h.slice("contratar.html".length) : fail(`Link sem rota no site: ${h}`))}"`;
}).replace(/ data-pendente="[^"]*"/g, "").replace(/rel="noopener"/g, 'rel="noopener noreferrer"');

const pitch = pick(/<button class="hs-snd" data-src="([^"]+)"[^>]*title="([^"]+)"[\s\S]*?<\/button><details class="tx">[\s\S]*?<p>([^<]+)<\/p>/, "botão de áudio do topo");
const narration = { src: `/v82-1222/${pitch[1]}`, label: pitch[2], transcript: pitch[3] };
for (const f of [narration.src, "/v82-1222/vid/precos-soma.mp3"]) if (!existsSync(`public${f}`)) fail(`Áudio ausente: ${f}`);
const offer = pick(/<a class="ofb"[^>]*><span class="l"><b>([^<]+)<\/b>([^<]+)<\/span><span class="c"><b>([^<]+)<\/b>([^<]+)<\/span>/, "faixa da oferta").slice(1).map(s => s.trim());
const ld = JSON.parse(pick(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, "FAQPage")[1]);
const faqLd = ld["@graph"].find((x: { "@type": string }) => x["@type"] === "FAQPage");
const faq = faqLd.mainEntity.map((q: { name: string; acceptedAnswer: { text: string } }) => ({ q: q.name, a: q.acceptedAnswer.text }));
// Site addition: the one-time implementation fee, shown on the plan card, also answered in the FAQ.
const setup = { q: "Tem taxa de implantação?", a: "Sim. A implantação custa R$ 799, em pagamento único, e inclui a configuração do sistema, a integração e o treinamento da sua equipe. Na oferta de lançamento, a implantação sai grátis." };
const setupAfter = "<details class=\"rv\"><summary>Quem ajuda a colocar o sistema para funcionar?</summary>";
if (!html.includes(setupAfter)) fail("pergunta sobre implantação não encontrada no FAQ");
html = html.replace(setupAfter, `<details class="rv"><summary>${setup.q}</summary><p>${setup.a}</p></details>${setupAfter}`);
faq.splice(faq.findIndex((f: { q: string }) => f.q.startsWith("Quem ajuda")), 0, setup);
writeFileSync("src/lib/v82-extra/precos.json", JSON.stringify({
  key: "precos", path: "/planos", title: pick(/<title>([^<]+)<\/title>/, "title")[1],
  description: pick(/<meta name="description" content="([^"]+)"/, "description")[1],
  html: html + "\n", draft: false, narration, offer: { long: offer.slice(0, 2), short: offer.slice(2) }, faq,
}, null, 2) + "\n");

/* ---------- css ---------- */
const styles = [...proto.matchAll(/<style(?: id="(\w+)")?>([\s\S]*?)<\/style>/g)];
const keep = (id: string | undefined) => id === undefined || ["fxn", "sxac", "sxmc", "pzimpl", "hsh", "pbmc"].includes(id);
const { css, frames } = scopeCss(styles.filter(m => keep(m[1])).map(m => m[2]).join("\n"), SCOPE, "v82pz-");
const site = `
/* Site adaptation (not in the prototype). */
${SCOPE}{padding-top:var(--v82-header-height);overflow-x:clip;min-width:0}
${SCOPE} .rv{opacity:1;transform:none}
/* Undo the site-wide element styles the prototype does not have; any prototype rule still wins. */
main:where(${SCOPE}) :is(h1,h2,h3,p){margin:0}
main:where(${SCOPE}) p{color:inherit;line-height:inherit}
main:where(${SCOPE}) svg{display:inline}
main:where(${SCOPE}) h2.vh{font-size:1.5em;letter-spacing:-.035em;line-height:1.02}
${SCOPE} .eyebrow{line-height:inherit}
${SCOPE} :is(a,button,input,summary):focus-visible{outline:3px solid #60a5fa;outline-offset:3px}
${SCOPE} [hidden]{display:none!important}
${SCOPE} [id]{scroll-margin-top:calc(var(--v82-header-height) + 20px)}
${SCOPE} .pz-page{padding-top:74px}
@media(max-width:640px){${SCOPE} .pz-page{padding-top:46px}}
/* The dialogs cover the header and the Eva launcher, as in the prototype. */
${SCOPE} .dm{z-index:130}
${SCOPE} .xi{z-index:131}
${SCOPE} .dm-x:focus:not(:focus-visible){outline:0}
${SCOPE} button.btn{border:0}
/* 320 px screens: the plan cards were wider than the page. */
@media(max-width:360px){${SCOPE} .pz-plans{grid-template-columns:minmax(0,1fr)}${SCOPE} .pz-pl{min-width:0;padding-inline:20px}${SCOPE} .mbar .btn{min-width:0;padding:0 10px;font-size:14px}}
`;
writeFileSync("public/v82-pages/precos.css", `/* v82 prototype precos.html, scoped to this route by scripts/import-v82-precos.ts. */\n${css}${site}`);
console.log(`precos: ${faq.length} perguntas, ${frames.size} keyframes, ${css.length} bytes de CSS`);
