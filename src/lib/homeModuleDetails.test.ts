import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { homeCommercialModules } from "./homeCommercialNarrative.ts";
import { homeModuleDetails } from "./homeModuleDetails.ts";

const home = fs.readFileSync("src/app/page.tsx", "utf8");
const details = fs.readFileSync("src/components/home-commercial/HomeModuleDetails.tsx", "utf8");

test("module cards jump to a detail section on the home, which leads to the module page", () => {
  assert.match(home, /<HomeModulesOverview \/>\s*<OperationalEfficiencyStory \/>\s*<HomeModuleDetails \/>/);
  assert.match(details, /id=\{module\.anchor\}/);
  assert.match(details, /href=\{module\.href\}/);
  assert.match(details, /href="#modulos"/);
});

test("every module has a precise explanation", () => {
  for (const module of homeCommercialModules) {
    const detail = homeModuleDetails[module.id];
    assert.ok(detail.what.length > 40, module.id);
    assert.equal(detail.features.length, 4, module.id);
    assert.ok(detail.connects.length >= 2, module.id);
  }
});
