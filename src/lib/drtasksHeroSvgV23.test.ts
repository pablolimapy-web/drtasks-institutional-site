import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const overlay = readFileSync(new URL("../components/home-commercial/OperationalFlowOverlay.tsx", import.meta.url), "utf8");
const vector = readFileSync(new URL("../components/home-commercial/HeroSvgHighlights.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");
const source = readFileSync(new URL("../../public/hero/drtasks-background-fiel.svg", import.meta.url), "utf8");

test("V23 reuses SVG geometry of the original construction artwork", () => {
  assert.match(vector, /data-hero-vector-motion/);
  assert.match(vector, /preserveAspectRatio="xMidYMid slice"/);
  const extractedPaths = [...vector.matchAll(/"(M -?\d+(?:\.\d+)?[^"\n]+)"/g)].map((m) => m[1]);
  assert.ok(extractedPaths.length >= 11, "animated paths must remain editable as vectors");
  for (const path of extractedPaths) {
    assert.ok(source.includes(path), `not found in original SVG: ${path.slice(0, 30)}`);
  }
});

test("V23 creates moving light and waves without another animation loop", () => {
  assert.match(overlay, /<HeroSvgHighlights className=\{className\}/);
  assert.match(overlay, /getContext\("webgl"/);
  assert.match(overlay, /maxPixels = window\.innerWidth/);
  assert.doesNotMatch(vector, /requestAnimationFrame|setInterval|setTimeout|useEffect/);
  assert.match(css, /@keyframes drHeroFanGlide/);
  assert.match(css, /@keyframes drHeroLightTravel/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /data-hero-vector-motion/);
});
