import assert from 'node:assert/strict';
import test from 'node:test';
import { getCinematicMorph } from './cinematicMorph.ts';

test('abertura mostra a captura real e esconde o motion gráfico', () => {
  const opening = getCinematicMorph(0);
  assert.equal(opening.heroOpacity, 1);
  assert.equal(opening.productOpacity, 1);
  assert.equal(opening.graphicOpacity, 0);
  assert.equal(opening.closingOpacity, 0);
  assert.equal(opening.closing, false);
});

test('cinco ícones se transformam por interpolação contínua e reversível', () => {
  for (const progress of [0.22, 0.35, 0.46, 0.59, 0.72, 0.83, 0.91]) {
    const frame = getCinematicMorph(progress);
    const reverseFrame = getCinematicMorph(progress);
    assert.deepEqual(frame, reverseFrame);
    assert.ok(frame.weights.every(value => value >= 0 && value <= 1));
    assert.ok(Math.abs(frame.weights.reduce((a,b)=>a+b,0) - 1) < 1e-9);
  }
  const crossing = getCinematicMorph(0.344);
  assert.ok(crossing.weights[0] > 0 && crossing.weights[1] > 0);
});

test('o fluxo se completa no banco e retorna ao produto real', () => {
  const end = getCinematicMorph(1);
  assert.equal(end.productOpacity, 1);
  assert.equal(end.graphicOpacity, 0);
  assert.equal(end.closingOpacity, 1);
  assert.equal(end.railProgress, 1);
  assert.equal(end.closing, true);
});

test('valores inválidos e extremos são seguros', () => {
  assert.deepEqual(getCinematicMorph(Number.NaN), getCinematicMorph(0));
  assert.deepEqual(getCinematicMorph(-8), getCinematicMorph(0));
  assert.deepEqual(getCinematicMorph(7), getCinematicMorph(1));
});
