import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const component = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.tsx", import.meta.url), "utf8");
const stylesheet = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");
const overview = readFileSync(new URL("../components/home-commercial/HomeModulesOverview.tsx", import.meta.url), "utf8");

test("SITE12 opens with the 22/12 product-led hero, its FluxOS screen drawn in HTML", () => {
  const content = readFileSync(new URL("../components/home-v82/HomeV82Content.tsx", import.meta.url), "utf8");
  assert.match(page, /<HomeV82Content/);
  assert.match(content, /Controle suas obras/);
  assert.match(content, /Proteja sua margem/);
  assert.match(content, /Acelere seus recebimentos/);
  // The hero window is HTML (sharp at any size), not a screenshot.
  assert.match(content, /<HeroFluxScreen \/>/);
  assert.doesNotMatch(content, /flx-resumo-3x\.webp/);
  assert.match(content, /<PhoneShowcase/);
  assert.doesNotMatch(page, /<CodropsReferenceHome|<OperationalScrollFilm|<HomeCinematicJourney/);
});

test("one GSAP timeline maps native scrolling to entry, zoom, dispersion and reveal", () => {
  assert.match(component, /gsap\.context\(/);
  assert.match(component, /scrub: 0\.(34|42)/);
  assert.match(component, /xPercent: -40/);
  assert.match(component, /xPercent: 40/);
  assert.match(component, /scale: 2\.05/);
  assert.match(component, /ctx\.revert\(\)/);
  assert.match(stylesheet, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(component, /setInterval\(|setTimeout\(|window\.requestAnimationFrame\(/);
});

test("reference preserves original imagery and article action while product sections remain intact", () => {
  assert.match(component, /\/home-grid\/dashboard\.webp/);
  assert.match(component, /<GalleryIconTile/);
  assert.match(component, /12/);
  assert.match(component, /Conhecer o DR\.TASKS/);
  assert.match(stylesheet, /height: 425vh/);
  assert.match(overview, /href=\{`#\$\{module\.anchor\}`\}/);
});
