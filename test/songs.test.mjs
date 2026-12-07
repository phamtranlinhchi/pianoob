import assert from 'node:assert/strict';
import test from 'node:test';
import { keyboardFor } from '../shared/lessons.mjs';
import { beatsPerMeasure, eventPitches } from '../shared/score.mjs';
import { songs } from '../shared/songs.mjs';

test('all arrangements have playable pitches, complete measures and sources', () => {
  assert.equal(new Set(songs.map(({ id }) => id)).size, songs.length);
  assert.deepEqual(new Set(songs.map(({ level }) => level)), new Set(['Cơ bản', 'Trung cấp']));
  for (const song of songs) {
    assert.ok(song.source.name);
    if (song.source.url) assert.equal(new URL(song.source.url).protocol, 'https:');
    const playable = keyboardFor(song.stage, song.keyboardRange).map(({ pitch }) => pitch);
    for (const bar of song.bars) {
      assert.equal(bar.reduce((beats, [duration]) => beats + duration, 0), beatsPerMeasure(song), song.id);
      for (const [index, event] of bar.entries()) {
        assert.ok([.25, .5, .75, 1, 1.5, 2, 3, 4].includes(event[0]));
        const pitches = eventPitches(event);
        if (event[3]?.tie) assert.deepEqual(pitches, eventPitches(bar[index - 1]));
        for (const pitch of pitches) assert.ok(playable.includes(pitch));
      }
    }
  }
});

test('Another Day of Sun contains 16 bars and starts with A flat and C together', () => {
  const score = songs.find(({ id }) => id === 'another-day-of-sun');
  assert.equal(score.bars.length, 16);
  assert.deepEqual(score.bars[0][0][1], [68, 72]);
  assert.equal(score.spellings[68], 'A♭');
  assert.ok(score.bars[0][4][3].tie);
});
