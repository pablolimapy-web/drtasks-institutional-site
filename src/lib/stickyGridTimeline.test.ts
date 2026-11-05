import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STICKY_GRID_PHASES, gridColumnDirection, gridRowDirection } from "./stickyGridTimeline.ts";

const component = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");
const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");

test("original V10 animation helpers remain available for future DR.TASKS adaptation", () => {
  const p = STICKY_GRID_PHASES;
  assert.ok(p.openingEnd > 0 && p.openingEnd < p.revealEnd);
  assert.ok(p.revealStart >= 0 && p.expandStart < p.contentStart);
  assert.deepEqual([0, 1, 2].map(gridColumnDirection), [-1, 1, -1]);
  assert.deepEqual([0, 1, 2, 3].map(gridRowDirection), [-1, -1, 1, 1]);
});

test("V19 retains the reference grid choreography with DR.TASKS branding", () => {
  assert.match(page, /<CodropsReferenceHome\s*\/>/);
  assert.match(component, /Gestão que acompanha/);
  assert.match(page, /<Header \/>/);
  assert.match(component, /dr-tasks-wordmark\.svg" alt="DR TASKS"/);
  assert.match(component, /\/home-grid\/dashboard\.webp/);
  assert.match(component, /<GalleryIconTile/);
  assert.match(component, /galleryImages/);
  assert.match(component, /Conhecer o DR\.TASKS/);
  assert.doesNotMatch(component, /product\/overview|drtasks-ribbons-optimized/);
});

test("V11 uses the original sticky dimensions and staggered columns", () => {
  assert.match(css, /height: 425vh/);
  assert.match(css, /position: sticky/);
  assert.match(component, /columns\[0\]/);
  assert.match(component, /columns\[1\]/);
  assert.match(component, /columns\[2\]/);
  assert.match(component, /scale: 2\.05/);
  assert.match(component, /xPercent: -40/);
  assert.match(component, /xPercent: 40/);
  assert.match(component, /yPercent: \(i: number\)/);
  assert.match(component, /stagger: \{ each: 0\.09/);
});

test("V11 has one native-scroll timeline and cleans up each GSAP context", () => {
  assert.match(component, /gsap\.context\(/);
  assert.match(component, /gsap\.matchMedia\(/);
  assert.match(component, /scrub: 0\.(34|42)/);
  assert.match(component, /ctx\.revert\(\)/);
  assert.match(component, /mm\.revert\(\)/);
  assert.doesNotMatch(component, /new Lenis|window\.requestAnimationFrame\(|addEventListener\("wheel"|pin: true/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /max-width: 700px/);
});
