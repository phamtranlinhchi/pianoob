import assert from 'node:assert/strict';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import { lessons } from '../shared/lessons.mjs';
import { songs } from '../shared/songs.mjs';
import { renderScore, scoreWindow } from '../frontend/notation.mjs';

test('score windows keep measure boundaries and the active event visible', () => {
  const lesson = lessons[3];
  assert.deepEqual(scoreWindow(lesson, 7, 2), { bars: lesson.bars.slice(2), offset: 7, first: 2 });
  assert.equal(scoreWindow(lesson, lesson.bars.flat().length, 2).first, 2);
});

test('grand staff draws rests, notes on both staves, and the current marker', (t) => {
  const { document } = parseHTML('<div id="score"></div>');
  globalThis.document = document;
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const container = document.getElementById('score');
  Object.defineProperty(container, 'clientWidth', { value: 360 });
  renderScore(container, lessons[10], 0);
  assert.equal(container.querySelectorAll('.note.current').length, 2);
  assert.equal(container.querySelectorAll('.note.current ellipse').length, 1);
  assert.equal(container.querySelectorAll('.note.current path').length, 1);
  assert.match(container.querySelector('title').textContent, /C4/);
});

test('the minuet displays 3/4 and flags its eighth notes', (t) => {
  const { document } = parseHTML('<div id="score"></div>');
  globalThis.document = document;
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const container = document.getElementById('score');
  Object.defineProperty(container, 'clientWidth', { value: 310 });
  renderScore(container, songs.find(({ id }) => id === 'petzold-minuet'), 1);
  assert.deepEqual([...container.querySelectorAll('text')].map((digit) => digit.textContent), ['3', '4']);
  assert.equal(container.querySelectorAll('.note.current path').length, 1);
});

test('the photo transcription draws both clefs, each opening chord and the treble tie', (t) => {
  const { document } = parseHTML('<div id="score"></div>');
  globalThis.document = document;
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const container = document.getElementById('score');
  Object.defineProperty(container, 'clientWidth', { value: 375 });
  renderScore(container, songs.find(({ id }) => id === 'another-day-of-sun'), 0, -1, true);
  assert.equal(container.querySelectorAll('.score-accidental').length, 6);
  assert.equal(container.querySelectorAll('.note.current ellipse').length, 4);
  assert.equal(container.querySelectorAll('.score-tie').length, 1);
  assert.deepEqual([...container.querySelectorAll('.score-note-name.current')].map((note) => note.textContent), ['A♭ + C', 'A♭ + E♭']);
});

test('manual browsing preserves the active event and overview includes every measure', (t) => {
  const { document } = parseHTML('<div id="score"></div>');
  globalThis.document = document;
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const container = document.getElementById('score');
  Object.defineProperty(container, 'clientWidth', { value: 375 });
  const score = songs.find(({ id }) => id === 'another-day-of-sun');
  assert.equal(renderScore(container, score, 0, -1, false, { browseMeasure: 3 }).first, 3);
  assert.equal(container.querySelectorAll('.note.current').length, 0);
  renderScore(container, score, 0, -1, false, { overview: true });
  assert.equal(container.querySelectorAll('svg').length, 6);
  assert.match(container.querySelector('svg:last-child title').textContent, /16/);
  assert.equal(container.querySelectorAll('.note.current').length, 2);
});
