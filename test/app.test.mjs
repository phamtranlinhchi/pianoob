import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { parseHTML } from 'linkedom';
import { readProgress, saveProgress } from '../shared/progress.mjs';
import { songs } from '../shared/songs.mjs';

test('a learner can toggle hints, finish a round, and reopen lessons from the roadmap', async (t) => {
  const html = await readFile(new URL('../frontend/index.html', import.meta.url), 'utf8');
  const { document, window } = parseHTML(html);
  const data = new Map();
  const storage = { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
  Object.defineProperty(window, 'localStorage', { value: storage, configurable: true });
  globalThis.document = document;
  globalThis.window = window;
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'localStorage');
    Reflect.deleteProperty(globalThis, 'document');
    Reflect.deleteProperty(globalThis, 'window');
  });
  saveProgress(storage, { lesson: 0, completed: {}, sound: false });
  await import('../frontend/app.mjs');
  const byId = (id) => document.getElementById(id);
  assert.equal(byId('lesson-title').textContent, 'Ba phím đầu tiên');
  byId('hint').click();
  assert.equal(document.querySelector('.key.hinted').textContent, 'A');
  for (const key of ['A', 'S', 'D', 'S', 'A', 'D', 'S', 'A']) {
    const event = new window.Event('keydown', { cancelable: true });
    Object.defineProperty(event, 'key', { value: key });
    document.dispatchEvent(event);
  }
  assert.equal(byId('result').hidden, false);
  assert.equal(byId('accuracy').textContent, '100%');
  assert.equal(readProgress(storage, 12).completed[0], 100);
  byId('next').click();
  assert.equal(byId('lesson-title').textContent, 'Lên và xuống từng bậc');
  document.querySelector('[data-view="roadmap"]').click();
  assert.equal(byId('practice').hidden, true);
  assert.equal(document.querySelectorAll('.lesson-button').length, 12);
  byId('lesson-title').scrollIntoView = () => {};
  document.querySelectorAll('.lesson-button')[8].click();
  assert.equal(byId('roadmap').hidden, true);
  assert.equal(byId('lesson-title').textContent, 'Hai khuông, cùng phách');
  assert.equal(document.querySelectorAll('.note.current').length, 2);
  assert.ok(byId('piano').classList.contains('piano-split'));
  const groups = [...document.querySelectorAll('.piano-section')];
  assert.deepEqual(groups.map((group) => group.getAttribute('aria-label')), ['Tay trái', 'Tay phải']);
  assert.deepEqual(groups.map((group) => group.querySelectorAll('.key:not(.black)').length), [7, 8]);
  groups[0].querySelector('[aria-label="Đô 3, phím Z"]').click();
  groups[1].querySelector('[aria-label="Đô 4, phím A"]').click();
  assert.equal(byId('round-progress').textContent, '1/6');
  assert.equal(byId('roadmap-progress').textContent, 'Đã hoàn thành 1/12 bài');

  document.querySelector('[data-mode="microphone"]').click();
  assert.equal(byId('piano').hidden, true);
  assert.equal(byId('microphone-panel').hidden, false);
  assert.match(byId('microphone-help').textContent, /lần lượt từng nốt/);
  assert.equal(byId('microphone-status').textContent, 'Mic đang tắt');
  byId('hint').click();
  assert.match(byId('microphone-hint').textContent, /Rê 4 và Đô 3/);
  document.querySelector('[data-mode="virtual"]').click();
  assert.equal(byId('microphone-panel').hidden, true);
  assert.equal(byId('piano').hidden, false);
  assert.equal(byId('round-progress').textContent, '1/6');

  document.querySelector('[data-view="songs"]').click();
  assert.equal(document.querySelectorAll('.song-card').length, songs.length);
  document.querySelector('.song-card button').click();
  assert.equal(byId('lesson-title').textContent, songs[0].title);
  for (const [, pitch] of songs[0].bars.flat()) {
    const key = [...document.querySelectorAll('.key:not(.black)')][[60, 62, 64, 65, 67, 69, 71, 72].indexOf(pitch)];
    key.click();
  }
  assert.equal(readProgress(storage, 12).songScores.twinkle, 100);
  assert.equal(readProgress(storage, 12).completed[0], 100);
  byId('next').click();
  assert.equal(byId('songs').hidden, false);
  assert.match(document.querySelector('.song-meta').textContent, /Tốt nhất 100%/);
});
