import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const film = readFileSync(new URL("../components/home-commercial/OperationalScrollFilm.tsx", import.meta.url), "utf8");
const layout = readFileSync(new URL("../components/home-commercial/OperationalScrollFilm.module.css", import.meta.url), "utf8");
const vectors = readFileSync(new URL("../components/home-commercial/OperationalIllustrations.module.css", import.meta.url), "utf8");

test("the scroll camera triggers independent continuous animations instead of driving every movement", () => {
  assert.match(film, /setLive\("sceneLive"/);
  assert.match(film, /setLive\("gridLive"/);
  assert.match(film, /setLive\("endLive"/);
  assert.match(layout, /\[data-active="true"\] \.illustrationBackdrop/);
  assert.match(layout, /\[data-grid-live="true"\] \.gridTileContent/);
  assert.match(vectors, /\.approvalSignature \{ animation: approvalBeat/);
  assert.match(vectors, /\.coinOne \{ animation: coinOrbit/);
  assert.match(vectors, /\.streamLeft \{ animation: bankStream/);
  assert.match(vectors, /\.frontPaper \{ animation: gentleFloat/);
});

test("the entrance gives the five scroll stations more space and individual detail choreography", () => {
  assert.match(layout, /height:\s*1225svh/);
  assert.match(film, /Math\.max\(690, Math\.min\(1020, viewportHeight \* \.98\)\)/);
  assert.match(layout, /\.stationNarrative h2\s*\{\s*transform: translate3d/);
  assert.match(film, /className=\{styles\.illustrationBackdrop\}/);
  assert.doesNotMatch(film, /className=\{styles\.illustrationOrbit\}/);
});

test("the Sticky Grid reveals a centered DR.TASKS signature with a tagline beneath", () => {
  assert.match(film, /className=\{styles\.gridBrand\}>DR<span>\.<\/span>TASKS/);
  assert.match(film, /className=\{styles\.finaleBrand\}/);
  assert.match(film, /className=\{styles\.finaleTagline\}>Tudo muda de etapa\./);
  assert.doesNotMatch(film, /className=\{styles\.finaleDevice\}/);
  assert.match(layout, /\.finale\s*\{\s*justify-content:\s*center/);
  assert.match(layout, /@media \(prefers-reduced-motion: reduce\)/);
});


test("V9 uses the optimized ribbon background with a scroll-only opening", () => {
  assert.match(film, /className=\{styles\.openingArt\}/);
  assert.doesNotMatch(film, /<HeroLightRibbons/);
  assert.match(film, /ROLE PARA EXPLORAR/);
  assert.match(film, /opening\.style\.opacity/);
  assert.doesNotMatch(film, /className=\{styles\.heroCopy\}/);
  assert.doesNotMatch(film, /className=\{styles\.routeTrack\}/);
  assert.doesNotMatch(film, /className=\{styles\.routeSignal\}/);
  assert.doesNotMatch(film, /className=\{styles\.stationAnchor\}/);
  assert.match(layout, /\.ambient::after \{ content: none; \}/);
});

test("V9 schedules one frame per scroll and keeps vector microanimations independent", () => {
  assert.match(film, /window\.addEventListener\("scroll", schedule/);
  assert.doesNotMatch(film, /smoothProgress/);
  assert.match(film, /--station-shift-x/);
  assert.match(layout, /\.stationVisual \{[\s\S]*?opacity: calc\(\.25/);
  assert.match(layout, /\.station\[data-active="true"\] \.stationVisual,[\s\S]*?animation: none !important/);
  assert.match(vectors, /\.approvalSignature \{ animation: approvalBeat/);
  assert.match(vectors, /\.coinOne \{ animation: coinOrbit/);
});
