import assert from 'node:assert/strict';
import test from 'node:test';
import { keyboardFor, lessons, pitchName, stages } from '../shared/lessons.mjs';

test('all stages have playable four-beat measures and unique shortcuts', () => {
  assert.equal(lessons.length, 12);
  for (const stage of stages.keys()) {
    const keys = keyboardFor(stage);
    const pitches = keys.map(({ pitch }) => pitch);
    const shortcuts = keys.flatMap(({ shortcut }) => shortcut ? [shortcut] : []);
    assert.equal(shortcuts.length, new Set(shortcuts).size);
    const entries = lessons.filter((lesson) => lesson.stage === stage);
    assert.equal(entries.length, 4);
    for (const lesson of entries) {
      for (const bar of lesson.bars) {
        assert.equal(bar.reduce((sum, [duration]) => sum + duration, 0), 4);
        for (const [duration, right, left] of bar) {
          assert.ok([1, 2].includes(duration));
          assert.ok(right != null || left != null);
          if (right != null) assert.ok(stage !== 1 && right >= 60 && pitches.includes(right));
          if (left != null) assert.ok(stage !== 0 && left < 60 && pitches.includes(left));
        }
      }
    }
  }
});

test('pitch names use the correct octave and name the black keys', () => {
  assert.equal(pitchName(48), 'Đô 3');
  assert.equal(pitchName(60), 'Đô 4');
  assert.equal(pitchName(61), 'Đô thăng 4');
});
