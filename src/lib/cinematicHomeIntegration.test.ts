import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
const component = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.tsx", import.meta.url), "utf8");
const stylesheet = readFileSync(new URL("../components/home-commercial/CodropsReferenceHome.module.css", import.meta.url), "utf8");
const overview = readFileSync(new URL("../components/home-commercial/HomeModulesOverview.tsx", import.meta.url), "utf8");

test("Home presents one Codrops-style sticky image grid before the modules", () => {
  assert.match(page, /<CodropsReferenceHome\s*\/>/);
  assert.doesNotMatch(page, /<OperationalScrollFilm\s*\/>|<HomeCinematicJourney\s*\/>/);
  assert.match(component, /styles\.topographyHost/);
  assert.match(component, /data-codrops-tile/);
  assert.match(component, /<Topography/);
  assert.match(component, /Gestão que acompanha/);
  assert.doesNotMatch(component, /className=\{styles\.heroCopy\}|<HeroLightRibbons/);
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
  assert.match(overview, /href=\{module\.href\} id=\{module\.anchor\}/);
});
