import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const component = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.tsx", import.meta.url), "utf8");
const stylesheet = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");
const overview = readFileSync(new URL("../components/home-commercial/HomeModulesOverview.tsx", import.meta.url), "utf8");

test("Home opens with the product-led hero (real app window, no 3D landscape)", () => {
  const hero = readFileSync(new URL("../components/home-commercial/ProductHero.tsx", import.meta.url), "utf8");
  assert.match(page, /<ProductHero\s*\/>/);
  assert.doesNotMatch(page, /<CodropsReferenceHome\s*\/>|<OperationalScrollFilm\s*\/>|<HomeCinematicJourney\s*\/>/);
  for (const chapter of ["FluxOS", "Financeiro", "Solicitações", "Chat"]) assert.match(hero, new RegExp(`label: "${chapter}"`));
  assert.match(hero, /useReducedMotion/);
  assert.match(hero, /primaryCta\.href/);
  assert.doesNotMatch(hero, /Demonstração com dados fictícios/);
  assert.doesNotMatch(hero, /<Topography/);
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
