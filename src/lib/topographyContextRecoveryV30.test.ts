import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const renderer = read("../components/motion/TopographyStrictMode.jsx");
const runtimeCss = read("../components/motion/TopographyRuntime.css");
const intro = read("../components/home-commercial/CodropsReferenceHome.tsx");

test("Topography V30 stops GPU rendering after context loss and waits for browser restoration", () => {
  assert.match(renderer, /webglcontextlost/);
  assert.match(renderer, /event\.preventDefault\(\)/);
  assert.match(renderer, /cancelAnimationFrame\(raf\)/);
  assert.match(renderer, /contextLost \|\| gl\.isContextLost\(\)/);
  assert.match(renderer, /webglcontextrestored/);
  assert.match(renderer, /setGeneration\(value => value \+ 1\)/);
  assert.doesNotMatch(renderer, /setTimeout\(\(\) => setGeneration/);
});

test("Topography V30 bounds GPU work without changing supplied visual configuration", () => {
  assert.match(renderer, /MAX_RENDER_PIXELS = 900000/);
  assert.match(renderer, /MAX_CELLS = 90000/);
  assert.match(renderer, /MAX_RENDER_FPS = 60/);
  assert.match(renderer, /Math\.sqrt\(MAX_RENDER_PIXELS \/ \(view\.width \* view\.height\)\)/);
  assert.match(renderer, /antialias: false/);
  assert.match(renderer, /powerPreference: 'default'/);
  assert.match(intro, /glow=\{0\.6\}/);
  assert.match(intro, /lineCount=\{22\}/);
});

test("When WebGL is blocked the site hides invalid canvas instead of painting white", () => {
  assert.match(renderer, /canvas\.style\.visibility = 'hidden'/);
  assert.match(renderer, /container\.dataset\.webglState = 'lost'/);
  assert.match(runtimeCss, /data-webgl-state="lost"/);
  assert.match(renderer, /Tentar novamente/);
});
