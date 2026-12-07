import assert from 'node:assert/strict';
import test from 'node:test';
import { accuracy, createRound, playPitch, remainingPitches } from '../shared/practice.mjs';

test('a wrong note keeps the current column and resets the streak', () => {
  const round = createRound({ bars: [[[1, 60], [1, 62], [2, 64]]] });
  assert.equal(accuracy(round), null);
  assert.equal(playPitch(round, 60), 'correct');
  assert.equal(playPitch(round, 64), 'wrong');
  assert.deepEqual(remainingPitches(round), [62]);
  assert.equal(round.streak, 0);
  assert.equal(playPitch(round, 62), 'correct');
  assert.equal(accuracy(round), 50);
  assert.equal(playPitch(round, 64), 'finished');
  assert.equal(accuracy(round), 67);
  assert.equal(round.bestStreak, 1);
  assert.equal(playPitch(round, 60), 'ignored');
  assert.equal(round.index, 3);
});

test('two notes in the same column can be entered in either order', () => {
  const round = createRound({ bars: [[[2, 60, 48], [2, 62, 50]]] });
  assert.equal(playPitch(round, 48), 'partial');
  assert.deepEqual(remainingPitches(round), [60]);
  assert.equal(playPitch(round, 48), 'ignored');
  assert.equal(playPitch(round, 60), 'correct');
  assert.equal(playPitch(round, 62), 'partial');
  assert.equal(playPitch(round, 60), 'wrong');
  assert.equal(playPitch(round, 50), 'finished');
  assert.equal(accuracy(round), 50);
});

test('same-hand chords, ties and silent beats advance one playable column at a time', () => {
  const round = createRound({ bars: [[[1,[68,72]],[1,[68,72],null,{ tie: true }],[1,null],[1,74]]] });
  assert.deepEqual(round.playable, [0, 3]);
  assert.equal(playPitch(round, 68), 'partial');
  assert.equal(playPitch(round, 72), 'correct');
  assert.deepEqual(remainingPitches(round), [74]);
  assert.equal(playPitch(round, 74), 'finished');
  assert.equal(accuracy(round), 100);
});

test('starting at a later measure grades only notes from that measure onward', () => {
  const round = createRound({ bars: [[[4, 60]], [[1, null], [1, 64], [2, 67]]] }, 1);
  assert.deepEqual(round.playable, [2, 3]);
  assert.equal(playPitch(round, 64), 'correct');
  assert.equal(playPitch(round, 67), 'finished');
  assert.equal(accuracy(round), 100);
});
