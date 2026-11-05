import test from "node:test";
import assert from "node:assert/strict";
import { FILM_MARKERS, getFilmChapter, getFilmGridTileFrame, getFilmStationFrame, getOperationalFilmFrame } from "./operationalFilm.ts";

test("the film begins with the ambient field and ends with a distinct reveal", () => {
  const start = getOperationalFilmFrame(0);
  const end = getOperationalFilmFrame(1);
  assert.equal(start.introOpacity, 1);
  assert.equal(start.dockOpacity, 1);
  assert.equal(start.journeyOpacity, 0);
  assert.equal(end.finaleOpacity, 1);
  assert.equal(end.journeyOpacity, 0);
  assert.equal(end.gridOpacity, 0);
});

test("the virtual camera crosses all five stations in order", () => {
  assert.equal(getOperationalFilmFrame(.215).routePosition, 0);
  assert.ok(getOperationalFilmFrame(.51).routePosition > 1.5);
  assert.equal(getOperationalFilmFrame(.705).routePosition, 4);
  assert.ok(FILM_MARKERS.every((marker, i) => i === 0 || marker > FILM_MARKERS[i - 1]));
});

test("the timeline is stateless, reversible and clamps invalid progress", () => {
  const before = getOperationalFilmFrame(.32);
  getOperationalFilmFrame(.91);
  assert.deepEqual(getOperationalFilmFrame(.32), before);
  assert.equal(getFilmChapter(-20), 0);
  assert.equal(getFilmChapter(Number.NaN), 0);
  assert.equal(getFilmChapter(5), FILM_MARKERS.length - 1);
});

test("grid cards enter from alternating directions and spread outward", () => {
  const left = getFilmGridTileFrame(.72, 0, 900);
  const middle = getFilmGridTileFrame(.72, 1, 900);
  assert.ok(left.y < 0 && middle.y > 0);
  const openLeft = getFilmGridTileFrame(.9, 0, 900);
  const openRight = getFilmGridTileFrame(.9, 2, 900);
  assert.ok(openLeft.x < 0 && openRight.x > 0);
  assert.ok(getFilmGridTileFrame(.99, 5, 900).opacity < .05);
});

test("nonsensical scroll/viewport values never create nonfinite transforms", () => {
  for (const progress of [Number.NaN, -1, 0, .5, 1, 2]) {
    for (const index of [0, 5, 11]) {
      const tile = getFilmGridTileFrame(progress, index, 0);
      assert.ok(Object.values(tile).every(Number.isFinite));
    }
  }
});

test("every station independently draws its vector strokes while being traversed", () => {
  for (let index = 0; index < 5; index++) {
    const unseen = getFilmStationFrame(index === 0 ? 0 : index - 1, index);
    const arrived = getFilmStationFrame(index, index);
    assert.ok(arrived.enter >= unseen.enter);
    assert.ok(arrived.draw >= unseen.draw);
    assert.ok(arrived.opacity > .8);
    assert.equal(arrived.active, true);
    assert.deepEqual(getFilmStationFrame(index, index), arrived);
  }
});

test("vector camera frames stay finite on invalid input", () => {
  for (const position of [Number.NaN, Number.POSITIVE_INFINITY, -20, 0, 2.3, 4, 999]) {
    const frame = getFilmStationFrame(position, 3);
    assert.ok(Object.entries(frame).every(([key, value]) => key === "active" || Number.isFinite(value)));
  }
});
