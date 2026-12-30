import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const pageSource = fs.readFileSync("src/app/page.tsx", "utf8");
const narrative = fs.readFileSync("src/lib/homeCommercialNarrative.ts", "utf8");

test("SITE02 mounts the v82 homepage and shared SITE01 shell, not the legacy chapter stack", () => {
  for (const component of ["HomeV82Content", "Footer"]) assert.match(pageSource, new RegExp(`<${component}\\s*\\/>`));
  assert.match(pageSource, /<Header summary=\{pageSummary\("home"\)\}\s*\/>/);
  assert.match(pageSource, /<HomeV82Experience/);
  assert.doesNotMatch(pageSource, /<ProductHero|<HomeModulesOverview|<HomeModuleDetails|<HomeCommercialJourney/);
});

test("home commercial narrative keeps every published product deep link", () => {
  for (const href of ["/produto/fluxos", "/produto/projetos-e-tarefas", "/produto/financeiro", "/produto/equipe", "/produto/recursos"]) {
    assert.match(narrative, new RegExp(href.replaceAll("/", "\\/")));
  }
});

test("home still keeps the company story deep link", () => {
  const origin = fs.readFileSync("src/components/OriginStory.tsx", "utf8");
  assert.match(origin, /\/sobre/);
});
