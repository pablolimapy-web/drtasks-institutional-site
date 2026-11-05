import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const home = fs.readFileSync("src/app/page.tsx", "utf8");

test("Home places a single cinematic story before the eight-module overview", () => {
  assert.match(home, /<CodropsReferenceHome \/>[\s\S]*?<HomeModulesOverview \/>[\s\S]*?<OperationalEfficiencyStory \/>[\s\S]*?<OriginStory \/>/);
  assert.doesNotMatch(home, /<HomeModuleJourney|<HowItWorks/);
});
