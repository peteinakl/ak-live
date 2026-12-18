import test from 'node:test';
import assert from 'node:assert/strict';
import { modelScale } from '../js/layers/fleet.js';

test('models remain visible from a distance and converge to metre scale', () => {
  for (const mode of ['bus', 'train', 'ferry', 'aircraft']) {
    assert.ok(modelScale(mode, 10) > modelScale(mode, 15));
    assert.ok(modelScale(mode, 15) > 1);
    assert.equal(modelScale(mode, 19), 1);
  }
});
