import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";

const component = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.tsx", import.meta.url), "utf8");
const topography = readFileSync(new URL("../components/motion/Topography.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");

test("V22 displays the faithful artwork from the latest layered SVG", () => {
  assert.ok(statSync(new URL("../../public/hero/drtasks-background-fiel.svg", import.meta.url)).size > 1_000_000);
  const file = new URL("../../public/hero/drtasks-hero-fiel.webp", import.meta.url);
  assert.ok(statSync(file).size > 200_000);
  assert.equal(readFileSync(file).subarray(0, 4).toString(), "RIFF");
  assert.ok(statSync(new URL("../../public/hero/drtasks-hero-wave-mask.png", import.meta.url)).size > 1_000);
  const layers = readFileSync(new URL("../components/home-commercial/heroArtworkLayers.ts", import.meta.url), "utf8");
  assert.match(layers, /drtasks-hero-fiel\.webp/);
  assert.match(layers, /drtasks-hero-wave-mask\.png/);
  assert.doesNotMatch(layers, /inkscape:/);
  assert.doesNotMatch(component, /<img src=\{HERO_ARTWORK\.image\}/);
  assert.match(component, /data-react-bits-topography/);
  assert.doesNotMatch(component, /cover(Left|Right|Center)Type/);
});

test("V25 uses one Topography animation canvas rather than the old WebGL overlay", () => {
  assert.match(component, /<Topography[\s\S]*lineCount=\{22\}[\s\S]*dpr=\{1\}/);
  assert.doesNotMatch(component, /<OperationalFlowOverlay/);
  assert.match(topography, /canvasRef/);
  assert.match(topography, /IntersectionObserver/);
  assert.match(css, /data-drtasks-menu-open/); // Menu pause is controlled by the host, not the original renderer.
  assert.match(css, /topographyHost/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("V20 uses GSAP scroll without a second requestAnimationFrame and pauses offscreen FX", () => {
  assert.match(component, /introTimeline\s*\.to\(introArtwork/);
  assert.doesNotMatch(component, /waveLayer|beamLayer/);
  assert.match(component, /scrub: 0\.2/);
  assert.match(topography, /IntersectionObserver/);
  assert.doesNotMatch(component, /requestAnimationFrame\(|addEventListener\(["']wheel|new Lenis/);
  assert.match(component, /galleryImages\.map/);
  assert.match(component, /scale: 2\.05/);
});
