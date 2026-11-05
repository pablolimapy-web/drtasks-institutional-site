import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");

test("V12 uses a small GSAP scrub smoothing without hijacking native scrolling", () => {
  assert.match(src, /scrub: 0\.34/);
  assert.match(src, /scrub: 0\.42/);
  assert.doesNotMatch(src, /scrub: true|new Lenis|addEventListener\([\"']wheel|requestAnimationFrame\(/);
});

test("V12 entry travel has an eased per-tile glide and stagger", () => {
  assert.match(src, /duration: 1\.25/);
  assert.match(src, /stagger: \{ each: 0\.09/);
  assert.match(src, /ease: "power2\.inOut"/);
  assert.match(src, /\.add\(zoom, "-=0\.42"\)/);
  assert.match(css, /backface-visibility: hidden/);
});

test("V12 keeps the original visual reference, sticky structure, and accessibility fallback", () => {
  assert.match(src, /galleryImages/);
  assert.match(src, /\.webp/);
  assert.match(css, /height: 425vh/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(src, /mm\.revert\(\)/);
  assert.match(src, /ctx\.revert\(\)/);
});

test("branded cover glides under scroll without extra scrolling engines", () => {
  assert.match(src, /data-react-bits-topography/);
  assert.match(src, /data-codrops-intro-caption/);
  assert.match(src, /trigger: intro,[\s\S]*?scrub: 0\.2/);
  assert.match(src, /\.to\(introArtwork, \{ scale: 1\.065, xPercent: 0\.65, yPercent: 3\.25/);
  assert.match(src, /\.to\(introCaption, \{ y:/);
  assert.match(css, /\.media \{[\s\S]*?overflow: hidden/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(src, /new Lenis|addEventListener\(["']wheel|requestAnimationFrame\(/);
});
