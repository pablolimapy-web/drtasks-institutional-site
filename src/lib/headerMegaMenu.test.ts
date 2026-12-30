import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import test from "node:test";
import { featureColumns, segmentCards, partnerCards, footerGroups, resolveV82, v82Targets } from "./siteV82.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const header = read("../components/Header.tsx");
const css = read("../app/site-v82.css");
const footer = read("../components/Footer.tsx");

test("SITE01 uses the v82 brand, three menus and existing commercial CTA", () => {
  assert.match(read("../components/V82Brand.tsx"), /<b>Dr\.<\/b><span>Tasks<\/span>/);
  for (const label of ["Funcionalidades", "Segmentos", "Parceiros", "Solicite uma demonstração"]) assert.ok(header.includes(label));
  assert.match(header, /href="\/demo"/);
  assert.match(header, /navLogin\.href/);
  assert.match(header, /NEXT_PUBLIC_EVA_WHATSAPP_NUMBER/);
  assert.match(header, /href="\/contato"/);
});
test("SITE01 preserves five feature columns, seven segments, three partners and six footer groups", () => {
  assert.equal(featureColumns.length, 5);
  assert.deepEqual(featureColumns.flat().map(g => g.title), ["Gestão de obras", "Financeiro", "Suprimentos", "Gestão e documentos", "Inteligência artificial", "Atendimento"]);
  assert.equal(segmentCards.length, 7);
  assert.equal(partnerCards.length, 3);
  assert.equal(footerGroups.length, 6);
  assert.match(footer, /footerGroups\.map/);
  assert.match(footer, /noopener noreferrer/);
});
test("SITE01 activates only existing routes and never links a future page to a fabricated route", () => {
  for (const target of Object.values(v82Targets)) {
    const route = target.split("#")[0];
    const dynamic = /^\/(funcionalidades|segmentos)\/([^/]+)$/.exec(route);
    assert.ok(existsSync(new URL(`../app${route === "/" ? "" : route}/page.tsx`, import.meta.url)) || (dynamic && existsSync(new URL(`../app/${dynamic[1]}/[slug]/page.tsx`, import.meta.url)) && existsSync(new URL(`./v82-pages/${dynamic[1] === "funcionalidades" ? "func" : "seg"}-${dynamic[2]}.json`, import.meta.url))), target);
  }
  assert.equal(resolveV82("parceiros.html#indique"), "/parceiros#indique");
  assert.equal(resolveV82("func-orcamento.html"), "/funcionalidades/orcamento");
  assert.equal(resolveV82("func-fluxos.html"), "/funcionalidades/fluxos");
  assert.match(read("../components/V82Link.tsx"), /aria-disabled="true"/);
});
test("SITE01 keeps keyboard controls, responsive drawer and motion opt-out", () => {
  assert.match(header, /aria-expanded=\{open === menu.id\}/);
  assert.match(header, /aria-controls="v82-drawer"/);
  assert.match(header, /e.key === "Escape"/);
  assert.match(header, /e.key === "Tab"/);
  assert.match(header, /removeEventListener\("keydown", key\)/);
  assert.match(css, /@media\(max-width:1180px\)/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /\[hidden\]/);
});
test("SITE01 loads isolated foundation and retains EVA", () => {
  const layout = read("../app/layout.tsx");
  assert.match(layout, /import "\.\/site-v82\.css"/);
  assert.match(layout, /<EvaCallWidget\s*\/>/);
  assert.match(css, /\/v82\/fonts\/inter\.woff2/);
  assert.match(css, /\/v82\/fonts\/intertight\.woff2/);
});
