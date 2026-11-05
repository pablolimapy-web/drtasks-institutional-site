import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
const home = read("../components/home-commercial/CodropsReferenceHome.tsx");
const css = read("../components/home-commercial/CodropsReferenceHome.module.css");
const installer = read("../../scripts/install-reactbits-topography.mjs");

test("Topography replaces the old WebGL overlay instead of running a second context", () => {
  assert.match(home, /dynamic\(\(\) => import\("@\/components\/motion\/TopographyStrictMode"\), \{ ssr: false \}\)/);
  assert.doesNotMatch(home, /<OperationalFlowOverlay/);
  assert.match(home, /<Topography[\s\S]*lineCount=\{22\}[\s\S]*hoverEffect="lift"[\s\S]*clickEffect="pulse"[\s\S]*dpr=\{1\}/);
});

test("The official Topography canvas is the sole hero background", () => {
  assert.doesNotMatch(home, /src=\{HERO_ARTWORK\.image\}/);
  assert.match(home, /data-react-bits-topography/);
  assert.match(css, /\.topographyHost/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("Official React Bits JS-CSS install uses registry contents, with no guessed dependencies", () => {
  assert.match(installer, /https:\/\/reactbits\.dev\/r\/Topography-JS-CSS\.json/);
  assert.match(installer, /registry\.files\.find\(file => file\.path === filename\)/);
  assert.match(installer, /registry\.dependencies/);
  assert.match(installer, /--check/);
});

test("Topography is the only visible hero effect, with no fake SVG beneath it", () => {
  assert.doesNotMatch(home, /data-topography-fallback/);
  assert.doesNotMatch(home, /topologyPaths/);
  assert.doesNotMatch(css, /\.topographyBackdrop/);
  assert.match(css, /\.topographyHost/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
