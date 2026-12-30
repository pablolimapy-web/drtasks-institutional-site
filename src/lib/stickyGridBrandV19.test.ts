import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const home = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.tsx", import.meta.url), "utf8");
const topography = readFileSync(new URL("../components/motion/Topography.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");

test("original DR.TASKS header replaces Codrops menu and promotional label", () => {
  assert.match(page, /import \{ Header \}/);
  assert.match(page, /<Header summary=\{pageSummary\("home"\)\} \/>/);
  assert.doesNotMatch(home, /styles\.sponsor|styles\.infos|styles\.frameContainer|With Readymag/);
  assert.match(home, /<img src="\/brand\/dr-tasks-wordmark\.svg" alt="DR TASKS"/);
});

test("React Bits contours replace the old ribbons without an extra page scroll loop", () => {
  assert.match(topography, /IntersectionObserver/);
  assert.match(css, /topographyHost/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(home, /<Topography/);
  assert.doesNotMatch(home, /<OperationalFlowOverlay/);
  assert.match(home, /gsap\.context/);
  assert.doesNotMatch(home, /requestAnimationFrame\(|addEventListener\(["']wheel/);
});

test("main grid remains original sticky Codrops choreography", () => {
  assert.match(home, /galleryImages\.map/);
  assert.match(home, /scale: 2\.05/);
  assert.match(home, /xPercent: -40/);
  assert.match(home, /xPercent: 40/);
  assert.match(css, /height: 425vh/);
});
