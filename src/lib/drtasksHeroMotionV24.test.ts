import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const overlay = readFileSync(new URL("../components/home-commercial/OperationalFlowOverlay.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");

test("V24 runs a continuous pixel scan across the masked moving ribbons", () => {
  assert.match(overlay, /float sweep = mod\(u_t/);
  assert.match(overlay, /float hash21\(vec2 p\)/);
  assert.match(overlay, /float sparkle = glint \* core \* luminous \* mask/);
  assert.match(overlay, /float wave =/);
  assert.match(overlay, /gl_FragColor = vec4\(c, clamp\(mask \* \.92/);
});

test("V24 preserves a sharp static background and caps full-screen GPU pixel cost", () => {
  assert.match(overlay, /alpha: true/);
  assert.match(overlay, /maxPixels = window\.innerWidth <= 720/);
  assert.match(overlay, /const scale = Math\.min\(1, Math\.sqrt\(maxPixels \/ \(w \* h\)\)\)/);
  assert.match(overlay, /document\.hidden/);
  assert.match(overlay, /gsap\.ticker\.add\(tick\)/);
  assert.doesNotMatch(overlay, /requestAnimationFrame\(/);
});

test("V24 waves and highlights keep moving without the wheel and support reduced motion", () => {
  assert.match(css, /@keyframes drHeroFanFlow/);
  assert.match(css, /@keyframes drHeroSurfaceFlow/);
  assert.match(css, /data-hero-light-sweep/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /body\[data-drtasks-menu-open="true"\]/);
});
