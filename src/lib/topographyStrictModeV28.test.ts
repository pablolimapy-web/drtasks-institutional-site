import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const source = (name: string) => readFileSync(new URL(name, import.meta.url), "utf8");
const official = source("../components/motion/Topography.jsx");
const stable = source("../components/motion/TopographyStrictMode.jsx");
const home = source("../components/home-commercial/CodropsReferenceHome.tsx");

// The installed official source is kept unchanged by this patch. Locally we
// use its exact implementation minus one unsafe teardown step.
test("Official React Bits source is preserved, while the integration reports WebGL failures", () => {
  const digest = createHash("sha256").update(official).digest("hex");
  assert.ok(digest.startsWith("c974208bbeff"), "Run npm run setup:topography to install the official registry source");
  assert.match(official, /WEBGL_lose_context/);
  assert.doesNotMatch(stable, /gl\.getExtension\('WEBGL_lose_context'\)\?\.loseContext\(\)/);
  assert.match(stable, /webglcontextcreationerror/);
  assert.match(stable, /Falha na compilação do shader/);
  assert.match(stable, /WebGL2 indisponível/);
  assert.match(stable, /key=\{generation\}/);
});

test("Home mounts real React Bits Topography and keeps exact requested settings", () => {
  assert.match(home, /TopographyStrictMode/);
  for (const prop of [
    'color="#4f7cff"', 'lineCount={22}', 'lineWidth={1.2}', 'elevation={1}',
    'foreground={0.2}', 'tilt={32}', 'speed={0.25}', 'direction="forward"',
    'glow={0.6}', 'depthOfField={0.4}', 'fog={0.35}',
    'hoverEffect="lift"', 'clickEffect="pulse"',
  ]) assert.ok(home.includes(prop), prop);
  assert.match(stable, /canvas\.getContext\('webgl2'/);
});
