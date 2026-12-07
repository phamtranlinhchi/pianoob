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
  assert.equal(document.querySelectorAll('.score-note-name').length, 0);
  byId('note-names').click();
  assert.equal(document.querySelector('.score-note-name.current').textContent, 'C');
  assert.equal(readProgress(storage, 12).showNoteNames, true);
  byId('note-names').click();
  assert.equal(document.querySelectorAll('.score-note-name').length, 0);
  byId('hint').click();
  assert.equal(document.querySelector('.key.hinted .key-shortcut').textContent, 'A');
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
  byId('practice-heading').scrollIntoView = () => {};
  document.querySelectorAll('.lesson-button')[8].click();
  assert.equal(byId('roadmap').hidden, true);
  assert.equal(byId('lesson-title').textContent, 'Hai khuông, cùng phách');
  assert.equal(document.querySelectorAll('.note.current').length, 2);
  assert.ok(byId('piano').classList.contains('piano-split'));
  const groups = [...document.querySelectorAll('.piano-section')];
  assert.deepEqual(groups.map((group) => group.getAttribute('aria-label')), ['Tay trái', 'Tay phải']);
  assert.deepEqual(groups.map((group) => group.querySelectorAll('.key:not(.black)').length), [7, 8]);
  groups[0].querySelector('[aria-label="C3, phím Z"]').click();
  groups[1].querySelector('[aria-label="C4, phím A"]').click();
  assert.equal(byId('round-progress').textContent, '1/6');
  assert.equal(byId('roadmap-progress').textContent, 'Đã hoàn thành 1/12 bài');

  document.querySelector('[data-mode="microphone"]').click();
  assert.equal(byId('piano').hidden, true);
  assert.equal(byId('microphone-panel').hidden, false);
  assert.match(byId('microphone-help').textContent, /lần lượt từng nốt/);
  assert.equal(byId('microphone-status').textContent, 'Mic đang tắt');
  byId('hint').click();
  assert.match(byId('microphone-hint').textContent, /D4 và C3/);
  document.querySelector('[data-mode="virtual"]').click();
  assert.equal(byId('microphone-panel').hidden, true);
  assert.equal(byId('piano').hidden, false);
  assert.equal(byId('round-progress').textContent, '1/6');

  document.querySelector('[data-view="songs"]').click();
  assert.equal(document.querySelectorAll('.song-card').length, songs.length);
  document.querySelector('[aria-label="Luyện Twinkle, Twinkle, Little Star"]').click();
  const twinkle = songs.find(({ id }) => id === 'twinkle');
  assert.equal(byId('practice-heading').textContent, twinkle.title);
  assert.equal(byId('lesson-title').textContent, 'Tay phải');
  assert.equal(byId('stages').children[1].disabled, true);
  for (const [, pitch] of twinkle.bars.flat()) {
    const key = [...document.querySelectorAll('.key:not(.black)')][[60, 62, 64, 65, 67, 69, 71, 72].indexOf(pitch)];
    key.click();
  }
  assert.equal(readProgress(storage, 12).songScores.twinkle, 100);
  assert.equal(readProgress(storage, 12).completed[0], 100);
  byId('next').click();
  assert.equal(byId('songs').hidden, false);
  assert.match([...document.querySelectorAll('.song-meta')].find((item) => item.textContent.includes('100%')).textContent, /Tốt nhất 100%/);

  document.querySelector('[aria-label="Luyện Prelude in C, BWV 846"]').click();
  const hands = byId('stages').children;
  document.querySelector('[aria-label="C3, phím Z"]').click();
  document.querySelector('[aria-label="E4, phím D"]').click();
  assert.equal(byId('round-progress').textContent, '1/32');
  hands[1].click();
  assert.equal(byId('practice-heading').textContent, 'Prelude in C, BWV 846');
  assert.equal(byId('lesson-title').textContent, 'Tay trái');
  assert.equal(byId('round-progress').textContent, '0/4');
  hands[2].click();
  assert.equal(byId('round-progress').textContent, '1/32');

  byId('score-next').click();
  assert.equal(byId('score-range').textContent, 'Ô 3–4 / 4');
  byId('score-overview').click();
  assert.equal(byId('score-range').textContent, 'Toàn bài · 4 ô nhịp');
  assert.equal(byId('round-progress').textContent, '1/32');
  byId('score-overview').click();
  byId('score-resume').click();
  assert.equal(byId('score-range').textContent, 'Ô 1–2 / 4');
  byId('score-next').click();
  byId('score-start').click();
  assert.equal(byId('round-progress').textContent, '0/16');
  assert.equal(byId('score-range').textContent, 'Ô 3–4 / 4');
});
