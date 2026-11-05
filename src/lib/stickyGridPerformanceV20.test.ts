import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
const menu = read("../components/StaggeredMegaMenu.tsx");
const menuCss = read("../components/StaggeredMegaMenu.module.css");
const intro = read("../components/home-commercial/CodropsReferenceHome.tsx");
const introCss = read("../components/home-commercial/CodropsReferenceHome.module.css");

test("V20 reuses one GSAP menu timeline instead of rebuilding it on each click", () => {
  assert.match(menu, /useLayoutEffect\(\(\) => \{/);
  assert.match(menu, /const tl = gsap\.timeline\(\{ paused: true/);
  assert.match(menu, /tl\.timeScale\(1\.25\)\.play\(\)/);
  assert.match(menu, /tl\.timeScale\(1\.4\)\.reverse\(\)/);
  assert.doesNotMatch(menu, /import \{ useReducedMotion \} from "motion\/react"/);
});

test("V20 preserves old navigation but avoids fullscreen blur and pauses hero while menu is open", () => {
  assert.match(menu, /data-mega-backdrop/);
  assert.match(menu, /aria-expanded=\{open\}/);
  assert.match(menu, /event\.key === "Escape"/);
  assert.match(menu, /drtasksMenuOpen/);
  assert.match(menuCss, /backdrop-filter: none/);
  assert.match(introCss, /body\[data-drtasks-menu-open="true"\]/);
});

test("V20 retains Codrops gallery choreography and reduced-motion fallback", () => {
  assert.match(intro, /galleryImages\.map/);
  assert.match(intro, /scale: 2\.05/);
  assert.match(intro, /xPercent: -40/);
  assert.match(intro, /xPercent: 40/);
  assert.match(introCss, /prefers-reduced-motion: reduce/);
  assert.match(introCss, /height: 425vh/);
});
