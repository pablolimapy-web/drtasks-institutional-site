import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getOperationalFilmFrame, getFilmGridTileFrame } from "./operationalFilm.ts";

const film = readFileSync(new URL("../components/home-commercial/OperationalScrollFilm.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../components/home-commercial/OperationalScrollFilm.module.css", import.meta.url), "utf8");
const background = readFileSync(new URL("../../public/hero/drtasks-ribbons-optimized.svg", import.meta.url), "utf8");

test("V9 keeps the ribbon appearance without the heavyweight animated HeroLightRibbons tree", () => {
  assert.doesNotMatch(film, /<HeroLightRibbons/);
  assert.match(film, /data-film-opening/);
  assert.match(film, /className=\{styles\.openingArt\}/);
  assert.match(styles, /url\("\/hero\/drtasks-ribbons-optimized\.svg"\)/);
  assert.match(background, /<svg/);
  assert.doesNotMatch(background, /<filter|<animate|<script/);
});

test("the opening is background-only and its single layer moves with the scroll", () => {
  assert.doesNotMatch(film, /className=\{styles\.heroDock\}/);
  assert.doesNotMatch(film, /className=\{styles\.heroCopy\}/);
  assert.match(film, /ROLE PARA EXPLORAR/);
  assert.match(film, /opening\.style\.transform = `translate3d/);
  assert.match(film, /opening\.style\.opacity/);
});

test("the render loop schedules only from native scroll or resize instead of running forever", () => {
  assert.match(film, /window\.addEventListener\("scroll", schedule, \{ passive: true \}\)/);
  assert.match(film, /rafRef\.current = window\.requestAnimationFrame\(render\)/);
  assert.doesNotMatch(film, /Math\.exp\(-elapsed/);
  assert.doesNotMatch(film, /smoothProgress/);
  assert.match(film, /station\.dataset\.visible = "false"/);
  assert.match(film, /if \(showGrid\) \{/);
});

test("the editorial grid reveals three-column stagger and opens for the centered DR.TASKS", () => {
  const enter = getFilmGridTileFrame(.74, 0, 900);
  const otherColumn = getFilmGridTileFrame(.74, 1, 900);
  assert.ok(enter.y < 0 && otherColumn.y > 0);
  const leftOpen = getFilmGridTileFrame(.91, 0, 900);
  const rightOpen = getFilmGridTileFrame(.91, 2, 900);
  assert.ok(leftOpen.x < 0 && rightOpen.x > 0);
  assert.match(film, /className=\{styles\.gridBrand\}>DR/);
  assert.match(film, /className=\{styles\.finaleBrand\}/);
});

test("the five construction process stations remain reversible", () => {
  assert.equal(getOperationalFilmFrame(0).journeyOpacity, 0);
  assert.ok(getOperationalFilmFrame(.33).routePosition > 0);
  assert.equal(getOperationalFilmFrame(.705).routePosition, 4);
  assert.equal(getOperationalFilmFrame(1).finaleOpacity, 1);
  assert.deepEqual(getOperationalFilmFrame(.32), getOperationalFilmFrame(.32));
});
