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
  assert.match(container.querySelector('title').textContent, /Đô 4/);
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
