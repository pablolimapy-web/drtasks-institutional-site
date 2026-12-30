import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const home = fs.readFileSync("src/app/page.tsx", "utf8");

test("SITE02 places the presentation video and FluxOS before IA and modules", () => {
  assert.match(home, /<HomeV82Content/);
  const content = fs.readFileSync("src/components/home-v82/HomeV82Content.tsx", "utf8");
  assert.match(content, /h82-hero[\s\S]*<PresentationVideo[\s\S]*id="dinheiro"[\s\S]*id="ia"[\s\S]*id="modulos"[\s\S]*id="origem"/);
});
