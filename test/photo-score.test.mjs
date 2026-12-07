import assert from 'node:assert/strict';
import test from 'node:test';
import { photoScoreFromNotes } from '../shared/photo-score.mjs';

test('photo notes accept optional octaves, flat spellings and simultaneous pitches', () => {
  const score = photoScoreFromNotes('C, Ab4 + C5 E4');
  assert.deepEqual(score.bars, [[[1,60], [1,[68, 72]], [1,64], [1,null]]]);
  assert.equal(score.spellings[68], 'A♭');
  assert.equal(photoScoreFromNotes(' '), null);
});

test('invalid notes and conflicting pitch spellings are rejected with useful feedback', () => {
  assert.throws(() => photoScoreFromNotes('H4'), /cột 1/);
  assert.throws(() => photoScoreFromNotes('Ab4 G#4'), /cùng một cách viết/);
  assert.throws(() => photoScoreFromNotes('B#5'), /C3 đến B5/);
});
