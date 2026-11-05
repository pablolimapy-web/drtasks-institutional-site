import assert from "node:assert/strict";
import test from "node:test";
import { getCinematicProgress, getCinematicStep } from "./cinematicScroll.ts";

test("normaliza o scroll de 0 a 1, mesmo nos limites e com seção curta", () => {
  assert.equal(getCinematicProgress(0, 5000, 1000), 0);
  assert.equal(getCinematicProgress(-2000, 5000, 1000), 0.5);
  assert.equal(getCinematicProgress(-6000, 5000, 1000), 1);
  assert.equal(getCinematicProgress(100, 1000, 1000), 0);
  assert.equal(getCinematicProgress(-100, 1000, 1000), 1);
});

test("narrativa tem introdução e cinco passos reversíveis", () => {
  assert.equal(getCinematicStep(0), -1);
  assert.equal(getCinematicStep(0.17), -1);
  assert.equal(getCinematicStep(0.18), 0);
  assert.equal(getCinematicStep(0.35), 1);
  assert.equal(getCinematicStep(0.52), 2);
  assert.equal(getCinematicStep(0.70), 3);
  assert.equal(getCinematicStep(0.88), 4);
  assert.equal(getCinematicStep(1), 4);
  assert.equal(getCinematicStep(-0.5), -1);
  assert.equal(getCinematicStep(2), 4);
});
