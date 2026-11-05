import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const illustration = readFileSync(new URL("../components/home-commercial/OperationalIllustrations.tsx", import.meta.url), "utf8");
const motionCss = readFileSync(new URL("../components/home-commercial/OperationalIllustrations.module.css", import.meta.url), "utf8");
const film = readFileSync(new URL("../components/home-commercial/OperationalScrollFilm.tsx", import.meta.url), "utf8");
const filmCss = readFileSync(new URL("../components/home-commercial/OperationalScrollFilm.module.css", import.meta.url), "utf8");

test("every journey station uses a bespoke illustrated animation, not a simulated white application card", () => {
  assert.match(film, /<OperationalIllustration kind=\{station\.glyph\}\s*\/>/);
  assert.doesNotMatch(film, /<StationUI\s/);
  assert.doesNotMatch(film, /styles\.visualBody|styles\.sheetTop|styles\.visualTop/);
  for (const kind of ["document", "layers", "person", "receipt", "bank"]) {
    assert.match(illustration, new RegExp(`case "${kind}"`));
  }
});

test("illustrated details draw, float and assemble from the scroll progress", () => {
  assert.match(film, /getFilmStationFrame\(motion\.routePosition, index\)/);
  assert.match(film, /--station-enter/);
  assert.match(film, /--station-draw/);
  assert.match(motionCss, /stroke-dashoffset:\s*calc\(1 - var\(--station-draw/);
  assert.match(motionCss, /\.approvalSignature|\.coinOne|\.streamLeft/);
  assert.match(motionCss, /prefers-reduced-motion:\s*reduce/);
});

test("the site maintains the flowing scroll corridor and loses the boxed journey UI", () => {
  assert.match(filmCss, /\.flowField/);
  assert.match(filmCss, /\.routeWorld/);
  assert.match(filmCss, /\.stationVisual\s*\{[^}]*background:\s*transparent/s);
  assert.doesNotMatch(filmCss, /\.orderUi|\.visualBody\s*\{/);
  assert.match(film, /data-kind=\{tile\.kind\}/);
  assert.match(filmCss, /\.gridTile:not\(\[data-kind="screen"\]\)/);
});
