import assert from 'node:assert/strict';
import test from 'node:test';
import { readProgress, saveProgress } from '../shared/progress.mjs';

test('progress round-trips and filters values outside the curriculum', () => {
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  assert.deepEqual(readProgress(storage, 12), { lesson: 0, completed: {}, songScores: {}, sound: true, showNoteNames: false, showKeyLabels: null, demoTempo: 55 });
  assert.equal(saveProgress(storage, {
    lesson: 4, completed: { 0: 100, 1: 0, 12: 100, bad: 100, 3: -1 },
    songScores: { 'ode-to-joy': 87, 'Bad Id': 23, twinkle: -1 }, sound: false, showNoteNames: true, showKeyLabels: false, demoTempo: 40,
  }), true);
  assert.deepEqual(readProgress(storage, 12), { lesson: 4, completed: { 0: 100, 1: 0 }, songScores: { 'ode-to-joy': 87 }, sound: false, showNoteNames: true, showKeyLabels: false, demoTempo: 40 });
});

test('sessions remain usable if storage is blocked or corrupt', () => {
  const blocked = { getItem() { throw new Error('Blocked'); }, setItem() { throw new Error('Blocked'); } };
  assert.deepEqual(readProgress(blocked, 12), { lesson: 0, completed: {}, songScores: {}, sound: true, showNoteNames: false, showKeyLabels: null, demoTempo: 55 });
  assert.equal(saveProgress(blocked, { lesson: 0 }), false);
  assert.equal(readProgress({ getItem: () => '{' }, 12).lesson, 0);
  assert.equal(readProgress({ getItem: () => '{"lesson":13}' }, 12).lesson, 0);
});
