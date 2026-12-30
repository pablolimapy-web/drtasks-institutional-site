import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { homeCommercialModules } from "./homeCommercialNarrative.ts";
import { homeModuleDetails } from "./homeModuleDetails.ts";

const home = fs.readFileSync("src/app/page.tsx", "utf8");
const details = fs.readFileSync("src/components/home-commercial/HomeModuleDetails.tsx", "utf8");

test("SITE02 mounts the interactive module showcase and preserves legacy deep links", () => {
  assert.match(home, /<HomeV82Content/);
  const content = fs.readFileSync("src/components/home-v82/HomeV82Content.tsx", "utf8");
  assert.match(content, /id="modulos"/);
  assert.match(content, /<ModulesShowcase/);
  for (const id of ["modulo-cotacoes", "modulo-solicitacoes", "modulo-chat"]) assert.ok(content.includes(`id="${id}"`));
});

test("every module has a precise explanation", () => {
  for (const module of homeCommercialModules) {
    const detail = homeModuleDetails[module.id];
    assert.ok(detail.what.length > 40, module.id);
    assert.equal(detail.features.length, 4, module.id);
    assert.ok(detail.connects.length >= 2, module.id);
  }
});
