import assert from 'node:assert/strict';
import test from 'node:test';
import { keyboardFor } from '../shared/lessons.mjs';
import { createRound, playPitch, remainingPitches } from '../shared/practice.mjs';
import {
  availableHands, beatsPerMeasure, eventAttacks, eventPitches, eventSounds, handNotation, handPitches, scoreForHand,
} from '../shared/score.mjs';
import { songs } from '../shared/songs.mjs';

test('all arrangements have playable pitches, complete measures and sources', () => {
  assert.equal(new Set(songs.map(({ id }) => id)).size, songs.length);
  assert.deepEqual(new Set(songs.map(({ level }) => level)), new Set(['Cơ bản', 'Trung cấp']));
  for (const song of songs) {
    assert.ok(song.source.name);
    if (song.source.url) assert.equal(new URL(song.source.url).protocol, 'https:');
    for (const bar of song.bars) {
      assert.equal(bar.reduce((beats, [duration]) => beats + duration, 0), beatsPerMeasure(song), song.id);
      const playable = song.keyboardPerMeasure
        ? [0, 1].flatMap((hand) => {
            const pitches = bar.flatMap((event) => handPitches(event[hand + 1]));
            return keyboardFor(hand, [Math.min(...pitches) - 2, Math.max(...pitches) + 2]).map(({ pitch }) => pitch);
          })
        : keyboardFor(song.stage, song.keyboardRange).map(({ pitch }) => pitch);
      for (const event of bar) {
        assert.ok(event[0] >= .25 && event[0] <= 4);
        for (const pitch of eventPitches(event)) assert.ok(playable.includes(pitch), `${song.id}: ${pitch}`);
      }
    }
  }
});

test('the song library accurately distinguishes right-hand arrangements and two-hand pieces', () => {
  const classifications = Object.fromEntries(songs.map((song) => [song.id, availableHands(song)]));
  assert.deepEqual(classifications, {
    'another-day-of-sun': [true, true, true],
    twinkle: [true, false, false],
    'ode-to-joy': [true, false, false],
    'petzold-minuet': [true, false, false],
    'bach-prelude': [true, true, true],
  });
});

test('Another Day of Sun has independent right and left timing through all 16 measures', () => {
  const score = songs.find(({ id }) => id === 'another-day-of-sun');
  assert.equal(score.bars.length, 16);
  assert.deepEqual(score.bars[0][0].slice(1, 3), [[68, 72], [56, 63]]);
  assert.equal(score.spellings[68], 'A♭');
  const opening = score.bars[0];
  assert.equal(handNotation(opening[4], 0).tie, true);
  assert.deepEqual(eventAttacks(opening[4]), [56, 63]);
  assert.deepEqual(eventSounds(opening, 3), [
    { pitch: 70, beats: .75, staccato: undefined }, { pitch: 74, beats: .75, staccato: undefined },
  ]);
  const left = scoreForHand(score, 1);
  const right = scoreForHand(score, 0);
  assert.equal(createRound(left).playable.length, 71);
  assert.equal(createRound(right).playable.length, 112);
  assert.deepEqual(left.bars[4].map((event) => event[2]), [44, 51, 56, 51, 44, 51, 56, 51]);
  assert.deepEqual(left.bars[11].map((event) => event.slice(0, 3)), [[.5, null, [31,43]], [3.5, null, null]]);
  const round = createRound(score);
  for (const event of opening.slice(0, 4)) {
    for (const pitch of eventAttacks(event)) playPitch(round, pitch);
  }
  assert.deepEqual(remainingPitches(round), [56, 63]);
});
