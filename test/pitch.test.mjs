import assert from 'node:assert/strict';
import test from 'node:test';
import { pitchFrequency } from '../frontend/audio.mjs';
import { createNoteGate, createPitchDetector } from '../shared/pitch.mjs';

const frameSize = 4096;
function noteFrame(pitch, rate) {
  const frequency = pitchFrequency(pitch);
  return Float32Array.from({ length: frameSize }, (_, index) => {
    const phase = 2 * Math.PI * frequency * index / rate;
    const envelope = Math.exp(-index / rate / .19);
    return envelope * (.17 * Math.sin(phase) + .21 * Math.sin(2 * phase) + .08 * Math.sin(3 * phase));
  });
}

test('pitch detection recognizes piano-range fundamentals despite strong upper harmonics', () => {
  for (const rate of [44_100, 48_000]) {
    const detect = createPitchDetector(rate, frameSize);
    for (const pitch of [31, 32, 34, 36, 39, 43, 48, 49, 50, 55, 60, 62, 64, 65, 67, 72, 82]) {
      assert.equal(detect(noteFrame(pitch, rate)).pitch, pitch, `pitch ${pitch} at ${rate} Hz`);
    }
  }
});

test('pitch detection ignores silence, constant offset, noise and high out-of-range tones', () => {
  const rate = 48_000;
  const detect = createPitchDetector(rate, frameSize);
  assert.equal(detect(new Float32Array(frameSize)).pitch, null);
  assert.equal(detect(new Float32Array(frameSize).fill(.1)).pitch, null);
  assert.equal(detect(noteFrame(88, rate)).pitch, null);
  let state = 19;
  const noise = Float32Array.from({ length: frameSize }, () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return (state / 0x100000000 - .5) * .1;
  });
  assert.equal(detect(noise).pitch, null);
});

test('note gate confirms a pitch, ignores held notes, and accepts a new attack or release', () => {
  const gate = createNoteGate();
  const observe = (pitch, rms, time) => gate({ pitch, rms }, time);
  assert.equal(observe(60, .03, 0), null);
  assert.equal(observe(60, .04, 50), 60);
  assert.equal(observe(60, .03, 100), null);
  assert.equal(observe(60, .01, 320), null);
  assert.equal(observe(60, .029, 370), 60);
  for (const time of [420, 470, 520]) assert.equal(observe(null, .001, time), null);
  assert.equal(observe(60, .035, 570), null);
  assert.equal(observe(60, .03, 620), 60);
  assert.equal(observe(62, .025, 670), null);
  assert.equal(observe(62, .02, 720), 62);
});
