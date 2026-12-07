import assert from 'node:assert/strict';
import test from 'node:test';
import { createAudio, pitchFrequency } from '../frontend/audio.mjs';

test('pitch frequency doubles at the octave', () => {
  assert.equal(pitchFrequency(69), 440);
  assert.equal(pitchFrequency(81), 880);
  assert.equal(pitchFrequency(57), 220);
});

test('playing schedules harmonics and stop fades active voices', () => {
  const scheduled = [];
  const parameter = {
    setValueAtTime: (...args) => scheduled.push(['value', ...args]),
    exponentialRampToValueAtTime: (...args) => scheduled.push(['ramp', ...args]),
    cancelScheduledValues: (...args) => scheduled.push(['cancel', ...args]),
    setTargetAtTime: (...args) => scheduled.push(['target', ...args]),
  };
  const node = () => ({
    gain: { ...parameter },
    frequency: {},
    connect: (destination) => destination,
    disconnect() {},
    start: (time) => scheduled.push(['start', time]),
    stop: (time) => scheduled.push(['stop', time]),
  });
  const audio = createAudio(() => ({
    currentTime: 2, destination: {}, resume: async () => {},
    createGain: node, createOscillator: node,
  }));
  audio.play(69, .5);
  audio.stop();
  assert.equal(scheduled.filter(([event]) => event === 'start').length, 3);
  assert.equal(scheduled.filter(([event]) => event === 'stop').length, 3);
  assert.deepEqual(scheduled.at(-1), ['target', 0, 2, .015]);
});
