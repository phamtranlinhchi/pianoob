import assert from 'node:assert/strict';
import test from 'node:test';
import { keyboardFor, naturalPitches } from '../shared/lessons.mjs';
import { beatsPerMeasure } from '../shared/score.mjs';
import { songs } from '../shared/songs.mjs';

test('all arrangements have playable pitches, complete measures and sources', () => {
  assert.equal(new Set(songs.map(({ id }) => id)).size, songs.length);
  assert.deepEqual(new Set(songs.map(({ level }) => level)), new Set(['Cơ bản', 'Trung cấp']));
  for (const song of songs) {
    assert.equal(new URL(song.source.url).protocol, 'https:');
    const playable = keyboardFor(song.stage).map(({ pitch }) => pitch);
    for (const bar of song.bars) {
      assert.equal(bar.reduce((beats, [duration]) => beats + duration, 0), beatsPerMeasure(song), song.id);
      for (const [duration, right, left] of bar) {
        assert.ok([.5, 1, 1.5, 2, 3, 4].includes(duration));
        assert.ok(right != null || left != null);
        assert.ok(right !== left);
        for (const pitch of [right, left].filter((value) => value != null)) {
          assert.ok(playable.includes(pitch) && naturalPitches.includes(pitch));
        }
      }
    }
  }
});
