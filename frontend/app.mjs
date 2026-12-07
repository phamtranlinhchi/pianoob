import { createAudio } from './audio.mjs';
import { keyboardFor, lessons, pitchClassName, pitchName, stages } from '../shared/lessons.mjs';
import { microphoneErrorMessage, openMicrophone } from './microphone.mjs';
import { renderScore } from './notation.mjs';
import { requestLandscape } from './orientation.mjs';
import { mountPhotoLibrary } from './photos.mjs';
import { accuracy, createRound, playPitch, remainingPitches } from '../shared/practice.mjs';
import { demoTempos, readProgress, saveProgress } from '../shared/progress.mjs';
import { availableHands, eventOffset, eventPitches, scoreForHand } from '../shared/score.mjs';
import { songs } from '../shared/songs.mjs';

const byId = (id) => document.getElementById(id);
const audio = createAudio();
const username = document.body.dataset.user;
const photoLibrary = mountPhotoLibrary({
  username, play: selectSong, playNote: (pitch) => { if (progress.sound) audio.play(pitch, .46); },
});
let storage;
try {
  const local = window.localStorage;
  storage = username ? {
    getItem(key) {
      return local.getItem(`${username}:${key}`) ?? (document.body.dataset.role === 'admin' ? local.getItem(key) : null);
    },
    setItem(key, value) { local.setItem(`${username}:${key}`, value); },
  } : local;
} catch {
  storage = null;
}
const progress = readProgress(storage, lessons.length);
let lesson = lessons[progress.lesson];
let song = null;
let hands = [];
const handRounds = new Map();
let round;
let browseMeasure = null;
let overview = false;
let visibleMeasures;
let hinted = false;
let view = 'practice';
let demoIndex = -1;
let demoTimer;
let pianoKeys = new Map();
let shortcuts = new Map();
let inputMode = 'virtual';
let micRequest = null;
let microphone = null;
let ignoreMicrophoneUntil = 0;

function rememberProgress() {
  const saved = saveProgress(storage, progress);
  byId('course-progress').nextElementSibling.textContent = saved ? 'Lưu trên trình duyệt này' : 'Chỉ lưu trong phiên này';
}

function updateCourse() {
  const count = Object.keys(progress.completed).length;
  byId('completed-count').textContent = `${count}/${lessons.length} bài`;
  byId('roadmap-progress').textContent = `Đã hoàn thành ${count}/${lessons.length} bài`;
  byId('course-progress').max = lessons.length;
  byId('course-progress').value = count;
}

function setFeedback(message, type = '') {
  const feedback = byId('feedback');
  feedback.textContent = message;
  feedback.className = type;
}

function updateRound() {
  visibleMeasures = renderScore(byId('staff'), lesson, round.playable[round.index] ?? round.events.length, demoIndex, progress.showNoteNames, {
    browseMeasure, overview, startEvent: round.startEvent,
  });
  const totalMeasures = lesson.bars.length;
  const { first, end } = visibleMeasures;
  const range = overview
    ? `Toàn bài · ${totalMeasures} ô nhịp`
    : `Ô ${first + 1}${end === first + 1 ? '' : `–${end}`} / ${totalMeasures}`;
  if (byId('score-range').textContent !== range) byId('score-range').textContent = range;
  byId('score-previous').disabled = overview || first === 0;
  byId('score-next').disabled = overview || end === totalMeasures;
  byId('score-overview').setAttribute('aria-pressed', String(overview));
  byId('score-browsing').hidden = overview || browseMeasure == null;
  byId('score-start').textContent = `Tập từ ô ${first + 1}`;
  byId('round-progress').textContent = `${round.index}/${round.playable.length}`;
  const score = accuracy(round);
  byId('accuracy').textContent = score == null ? '—' : `${score}%`;
  byId('streak').textContent = round.streak;
  byId('hint').setAttribute('aria-pressed', String(hinted));
  byId('note-names').setAttribute('aria-pressed', String(progress.showNoteNames));
  byId('piano').classList.toggle('show-note-names', progress.showNoteNames);
  const finished = round.playable.length > 0 && round.index === round.playable.length;
  byId('result').hidden = !finished;
  if (finished) {
    byId('next').textContent = song ? 'Xem bản nhạc' : progress.lesson + 1 < lessons.length ? 'Bài tiếp theo' : 'Xem lộ trình';
    byId('result-summary').textContent = `${score}% đúng lần đầu · Chuỗi tốt nhất ${round.bestStreak}`;
  }
  const remaining = hinted ? remainingPitches(round) : [];
  byId('microphone-hint').hidden = inputMode !== 'microphone' || remaining.length === 0;
  byId('microphone-hint').textContent = remaining.length ? `Phím cần bấm: ${remaining.map((pitch) => pitchName(pitch, lesson.spellings)).join(' và ')}` : '';
  const demo = demoIndex < 0 ? [] : eventPitches(round.events[demoIndex]);
  for (const [pitch, key] of pianoKeys) {
    key.classList.toggle('hinted', remaining.includes(pitch));
    key.classList.toggle('playing', demo.includes(pitch));
  }
}

function stopDemo() {
  clearTimeout(demoTimer);
  if (demoIndex >= 0) {
    audio.stop();
    microphone?.reset();
    ignoreMicrophoneUntil = performance.now() + 350;
  }
  demoIndex = -1;
  byId('listen').textContent = '▷ Nghe mẫu';
  byId('listen').setAttribute('aria-pressed', 'false');
}

function handlePitch(pitch, fromMicrophone = false) {
  if (demoIndex >= 0) stopDemo();
  if (progress.sound && !fromMicrophone) audio.play(pitch, .46);
  if (browseMeasure != null && !overview) {
    setFeedback('Chọn ô bắt đầu luyện hoặc quay về nốt đang tập.');
    return;
  }
  const outcome = playPitch(round, pitch);
  const key = fromMicrophone ? null : pianoKeys.get(pitch);
  const animation = outcome === 'wrong' ? 'miss' : 'hit';
  if (key) {
    clearTimeout(key.flashTimer);
    key.classList.remove('hit', 'miss');
    key.classList.add(animation);
    key.flashTimer = setTimeout(() => key.classList.remove(animation), 230);
  }
  if (outcome === 'wrong') setFeedback('Thử lại nốt đang sáng trên khuông.', 'bad');
  if (outcome === 'partial') setFeedback('Đúng một phím. Thêm phím còn lại trong cột này.', 'good');
  if (outcome === 'correct') setFeedback('Đúng rồi! Nhìn sang cột kế tiếp.', 'good');
  if (outcome === 'finished' && round.startMeasure === 0 && (!song || lesson.stage === song.stage)) {
    const score = accuracy(round);
    const records = song ? progress.songScores : progress.completed;
    const recordId = song?.id ?? progress.lesson;
    records[recordId] = Math.max(score, records[recordId] ?? 0);
    rememberProgress();
    updateCourse();
  }
  if (outcome === 'finished') setFeedback('Bạn đã chơi hết các ô nhịp.', 'good');
  updateRound();
}

function updateMicUi(status) {
  byId('microphone-status').textContent = status;
  byId('microphone-toggle').textContent = micRequest ? 'Hủy' : microphone ? 'Tắt mic' : 'Bật mic';
  byId('microphone-toggle').className = microphone || micRequest ? 'quiet' : 'primary';
}

function stopMicrophone(status = 'Mic đang tắt') {
  micRequest?.abort();
  micRequest = null;
  microphone?.stop();
  microphone = null;
  byId('heard-note').hidden = true;
  updateMicUi(status);
}

async function toggleMicrophone() {
  if (micRequest || microphone) {
    stopMicrophone();
    return;
  }
  const request = new AbortController();
  micRequest = request;
  updateMicUi('Đang chờ quyền sử dụng mic…');
  try {
    const connection = await openMicrophone({
      signal: request.signal,
      onPitch(pitch) {
        if (inputMode !== 'microphone' || demoIndex >= 0 || performance.now() < ignoreMicrophoneUntil) return;
        byId('heard-note').textContent = `Mic nghe được: ${pitchName(pitch, lesson.spellings)}`;
        byId('heard-note').hidden = false;
        handlePitch(pitch, true);
      },
      onEnded: () => stopMicrophone('Kết nối mic đã dừng. Bấm bật mic để kết nối lại.'),
    });
    if (request.signal.aborted) {
      connection.stop();
      return;
    }
    micRequest = null;
    microphone = connection;
    updateMicUi('Mic đang nghe');
  } catch (error) {
    if (!request.signal.aborted) stopMicrophone(microphoneErrorMessage(error));
  }
}

function modeFeedback() {
  return inputMode === 'microphone' ? 'Chơi nốt đang sáng trên đàn thật.' : 'Bấm phím ứng với nốt đang sáng.';
}

function updateInputMode(mode) {
  if (inputMode === mode) return;
  stopDemo();
  stopMicrophone();
  inputMode = mode;
  for (const button of document.querySelectorAll('[data-mode]')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  }
  byId('piano').hidden = mode !== 'virtual';
  byId('keyboard-help').hidden = mode !== 'virtual';
  byId('microphone-panel').hidden = mode !== 'microphone';
  byId('exercise').classList.toggle('mic-mode', mode === 'microphone');
  setFeedback(round.index === round.playable.length ? 'Bạn đã chơi hết các ô nhịp.' : modeFeedback());
  updateRound();
}

function buildPiano() {
  const piano = byId('piano');
  const keys = keyboardFor(lesson.stage, lesson.keyboardRange);
  piano.replaceChildren();
  pianoKeys = new Map();
  shortcuts = new Map();
  const groups = lesson.keyboardRange && keys.filter(({ shortcut }) => shortcut).length > 8
    ? [...new Set(keys.map(({ pitch }) => Math.floor(pitch / 12)))].map((octave) => ({
        name: `Quãng ${octave - 1}`,
        keys: keys.filter(({ pitch }) => Math.floor(pitch / 12) === octave),
      }))
    : lesson.stage === 2
    ? [
        { name: stages[1].name, keys: keys.filter(({ pitch }) => pitch < 60) },
        { name: stages[0].name, keys: keys.filter(({ pitch }) => pitch >= 60) },
      ]
    : [{ name: stages[lesson.stage].name, keys }];
  piano.classList.toggle('piano-split', groups.length === 2);
  for (const group of groups) {
    const section = document.createElement('div');
    section.className = 'piano-section';
    section.setAttribute('role', 'group');
    section.setAttribute('aria-label', group.name);
    section.style.setProperty('--white-count', group.keys.filter(({ shortcut }) => shortcut).length);
    const caption = document.createElement('span');
    caption.className = 'piano-caption';
    caption.setAttribute('aria-hidden', 'true');
    caption.textContent = group.name;
    const row = document.createElement('div');
    row.className = 'piano-keys';
    let whiteCount = 0;
    for (const { pitch, shortcut } of group.keys) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = shortcut ? 'key' : 'key black';
      const name = pitchName(pitch, lesson.spellings);
      button.setAttribute('aria-label', shortcut ? `${name}, phím ${shortcut}` : name);
      const labels = document.createElement('span');
      labels.className = 'key-labels';
      labels.setAttribute('aria-hidden', 'true');
      const noteName = document.createElement('span');
      noteName.className = 'key-note-name';
      noteName.textContent = pitchClassName(pitch, lesson.spellings);
      labels.append(noteName);
      if (shortcut) {
        const label = document.createElement('span');
        label.className = 'key-shortcut';
        label.textContent = shortcut;
        labels.append(label);
        shortcuts.set(shortcut.toLowerCase(), pitch);
        whiteCount += 1;
      } else {
        button.style.setProperty('--position', whiteCount);
      }
      button.append(labels);
      button.addEventListener('click', () => handlePitch(pitch));
      pianoKeys.set(pitch, button);
      row.append(button);
    }
    section.append(caption, row);
    piano.append(section);
  }
}

function selectLesson(index) {
  song = null;
  handRounds.clear();
  browseMeasure = null;
  overview = false;
  progress.lesson = index;
  rememberProgress();
  loadScore(lessons[index]);
}

function selectSong(item) {
  switchView('practice');
  if (song?.id !== item.id || song.revision !== item.revision) {
    song = item;
    hands = availableHands(item);
    handRounds.clear();
    browseMeasure = null;
    overview = false;
    hinted = false;
    loadScore(item);
  }
  byId('practice-heading').scrollIntoView({ block: 'nearest' });
}

function loadScore(score, nextRound = createRound(score)) {
  stopDemo();
  byId('heard-note').hidden = true;
  lesson = score;
  round = nextRound;
  if (song) handRounds.set(lesson.stage, round);
  else hinted = false;
  const [title, tip] = lesson.tip;
  byId('practice-context').textContent = song ? 'ĐANG LUYỆN BẢN NHẠC' : 'PHÒNG TẬP';
  byId('practice-heading').textContent = song?.title ?? 'Luyện đọc sheet';
  byId('practice-subtitle').textContent = song
    ? `${song.composer} · ${song.level}`
    : 'Nhìn vị trí nốt trên khuông, tìm phím ngay dưới tay.';
  byId('lesson-number').textContent = song ? '' : `BÀI ${progress.lesson + 1} / ${lessons.length}`;
  byId('lesson-number').hidden = Boolean(song);
  byId('lesson-title').textContent = song ? stages[lesson.stage].name : lesson.title;
  byId('lesson-description').textContent = lesson.description;
  byId('view-score-image').hidden = !lesson.photo;
  byId('tip-title').textContent = title;
  byId('tip-text').textContent = tip;
  const hasChords = round.events.some((event) => eventPitches(event).length > 1);
  byId('microphone-help').textContent = hasChords
    ? 'Chơi lần lượt từng nốt trong cùng cột, nhấc phím trước khi chơi nốt tiếp theo. Âm thanh được xử lý trên thiết bị.'
    : 'Đặt thiết bị gần đàn và chơi từng nốt. Âm thanh được xử lý trên thiết bị.';
  setFeedback(round.index === round.playable.length ? 'Bạn đã chơi hết các ô nhịp.' : modeFeedback());
  for (const [stageIndex, button] of [...byId('stages').children].entries()) {
    button.setAttribute('aria-pressed', String(stageIndex === lesson.stage));
    button.disabled = Boolean(song && !hands[stageIndex]);
    const caption = button.querySelector('small');
    caption.hidden = Boolean(song && hands[stageIndex]);
    caption.textContent = song ? 'Không có phần này' : stages[stageIndex].weeks;
  }
  buildPiano();
  updateRound();
}

function renderRoadmap() {
  const list = byId('lesson-list');
  list.replaceChildren();
  for (const [stageIndex, stage] of stages.entries()) {
    const group = document.createElement('article');
    group.className = 'card lesson-group';
    const title = document.createElement('h2');
    title.textContent = `${stage.name} · ${stage.weeks}`;
    const paragraph = document.createElement('p');
    paragraph.textContent = stage.goal;
    const buttons = document.createElement('div');
    buttons.className = 'lesson-buttons';
    for (const [index, item] of lessons.entries()) {
      if (item.stage !== stageIndex) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lesson-button';
      button.textContent = item.title;
      const meta = document.createElement('small');
      const score = progress.completed[index];
      meta.textContent = score == null ? `Bài ${index + 1}` : `Bài ${index + 1} · Tốt nhất ${score}%`;
      button.append(meta);
      button.addEventListener('click', () => {
        switchView('practice');
        selectLesson(index);
        byId('lesson-title').scrollIntoView({ block: 'nearest' });
      });
      buttons.append(button);
    }
    group.append(title, paragraph, buttons);
    list.append(group);
  }
}

function renderSongs() {
  const list = byId('song-list');
  list.replaceChildren();
  for (const item of songs) {
    const card = document.createElement('article');
    card.className = 'card song-card';
    const title = document.createElement('h2');
    title.textContent = item.title;
    const meta = document.createElement('p');
    meta.className = 'song-meta';
    const best = progress.songScores[item.id];
    meta.textContent = `${item.composer} · ${item.level}${best == null ? '' : ` · Tốt nhất ${best}%`}`;
    const description = document.createElement('p');
    description.textContent = item.description;
    const actions = document.createElement('div');
    actions.className = 'song-actions';
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'primary';
    play.textContent = 'Luyện bản này';
    play.setAttribute('aria-label', `Luyện ${item.title}`);
    play.addEventListener('click', () => selectSong(item));
    actions.append(play);
    if (item.source.url) {
      const source = document.createElement('a');
      source.href = item.source.url;
      source.textContent = 'Nguồn bản nhạc';
      source.setAttribute('aria-label', item.source.name);
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      actions.append(source);
    }
    card.append(title, meta, description, actions);
    list.append(card);
  }
}

function switchView(name) {
  stopDemo();
  if (name !== 'practice') stopMicrophone();
  view = name;
  for (const section of document.querySelectorAll('.view')) section.hidden = section.id !== view;
  for (const button of document.querySelectorAll('[data-view]')) {
    const active = button.dataset.view === view;
    button.classList.toggle('selected', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (view === 'roadmap') renderRoadmap();
  else if (view === 'songs') {
    renderSongs();
    photoLibrary.refresh();
  }
  else updateRound();
}

function updateSound() {
  byId('sound').setAttribute('aria-pressed', String(progress.sound));
  byId('sound').textContent = progress.sound ? 'Âm thanh bật' : 'Âm thanh tắt';
}

for (const [index, stage] of stages.entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'stage';
  const icon = document.createElement('span');
  icon.className = 'stage-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = stage.icon;
  const text = document.createElement('span');
  const label = document.createElement('strong');
  label.textContent = stage.name;
  const weeks = document.createElement('small');
  weeks.textContent = stage.weeks;
  text.append(label, weeks);
  button.append(icon, text);
  button.addEventListener('click', () => {
    if (lesson.stage === index) return;
    if (song) {
      if (hands[index]) loadScore(scoreForHand(song, index), handRounds.get(index));
      return;
    }
    const entries = lessons.map((item, id) => ({ item, id })).filter(({ item }) => item.stage === index);
    const target = entries.find(({ id }) => progress.completed[id] == null) ?? entries[0];
    selectLesson(target.id);
  });
  byId('stages').append(button);
}

for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => switchView(button.dataset.view));
}
for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => updateInputMode(button.dataset.mode));
}
byId('microphone-toggle').addEventListener('click', () => toggleMicrophone());
byId('view-score-image').addEventListener('click', () => {
  stopDemo();
  stopMicrophone();
  if (lesson.photo) photoLibrary.preview(lesson);
});
byId('rotate').addEventListener('click', async () => {
  const status = byId('rotation-status');
  if (document.fullscreenElement) {
    await document.exitFullscreen();
    status.hidden = true;
    return;
  }
  const outcome = await requestLandscape(document, window.screen?.orientation);
  status.textContent = outcome === 'manual'
    ? 'Xoay ngang thiết bị để mở rộng khuông và bàn phím. Nếu chưa xoay được, hãy tắt khóa xoay màn hình.'
    : 'Đang hiển thị ngang. Bạn có thể tiếp tục lượt tập.';
  status.hidden = false;
});
document.addEventListener('fullscreenchange', () => {
  byId('rotate').textContent = document.fullscreenElement ? 'Thoát toàn màn hình' : 'Xoay màn hình';
});
document.querySelector('.brand').addEventListener('click', (event) => {
  event.preventDefault();
  switchView('practice');
});
byId('sound').addEventListener('click', () => {
  progress.sound = !progress.sound;
  if (!progress.sound) audio.stop();
  updateSound();
  rememberProgress();
});
byId('hint').addEventListener('click', () => {
  hinted = !hinted;
  updateRound();
});
byId('note-names').addEventListener('click', () => {
  progress.showNoteNames = !progress.showNoteNames;
  rememberProgress();
  updateRound();
});
for (const tempo of demoTempos) {
  const option = document.createElement('option');
  option.value = String(tempo);
  option.textContent = `${tempo} BPM`;
  option.selected = tempo === progress.demoTempo;
  byId('demo-tempo').append(option);
}
byId('demo-tempo').addEventListener('change', (event) => {
  progress.demoTempo = Number(event.currentTarget.value);
  rememberProgress();
});
function browseScore(measure) {
  stopDemo();
  browseMeasure = measure;
  updateRound();
}

byId('score-previous').addEventListener('click', () => browseScore(Math.max(0, visibleMeasures.first - 1)));
byId('score-next').addEventListener('click', () => browseScore(visibleMeasures.end));
byId('score-resume').addEventListener('click', () => {
  browseScore(null);
  setFeedback(round.index === round.playable.length ? 'Bạn đã chơi hết các ô nhịp.' : modeFeedback());
});
byId('score-overview').addEventListener('click', () => {
  overview = !overview;
  updateRound();
});
byId('score-start').addEventListener('click', () => {
  const nextRound = createRound(lesson, visibleMeasures.first);
  if (nextRound.playable.length === 0) {
    setFeedback('Phần tay đang chọn hết nốt để luyện từ ô này.');
    return;
  }
  browseMeasure = null;
  loadScore(lesson, nextRound);
});
byId('reset').addEventListener('click', () => {
  browseMeasure = null;
  loadScore(lesson, createRound(lesson, round.startMeasure));
});
byId('next').addEventListener('click', () => {
  if (song) switchView('songs');
  else if (progress.lesson + 1 < lessons.length) selectLesson(progress.lesson + 1);
  else switchView('roadmap');
});
byId('listen').addEventListener('click', () => {
  if (demoIndex >= 0) {
    stopDemo();
    updateRound();
    return;
  }
  byId('listen').textContent = '■ Dừng mẫu';
  byId('listen').setAttribute('aria-pressed', 'true');
  function demoStep(index) {
    if (index === round.events.length) {
      stopDemo();
      updateRound();
      return;
    }
    demoIndex = index;
    const beatMs = 60_000 / progress.demoTempo;
    const event = round.events[index];
    const [beats, , , notation] = event;
    if (progress.sound && !notation?.tie) {
      let heldBeats = beats;
      for (let i = index + 1; round.events[i]?.[3]?.tie; i += 1) heldBeats += round.events[i][0];
      for (const pitch of eventPitches(event)) {
        audio.play(pitch, heldBeats * beatMs / 1000 * (notation?.staccato ? .5 : .9));
      }
    }
    updateRound();
    demoTimer = setTimeout(() => demoStep(index + 1), beats * beatMs);
  }
  const sampleStart = browseMeasure == null ? round.startEvent : eventOffset(lesson, visibleMeasures.first);
  browseMeasure = null;
  demoStep(sampleStart);
});
document.addEventListener('keydown', (event) => {
  if (view !== 'practice' || inputMode !== 'virtual' || byId('photo-dialog').open || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  const pitch = shortcuts.get(event.key.toLowerCase());
  if (pitch == null) return;
  event.preventDefault();
  handlePitch(pitch);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && (micRequest || microphone)) stopMicrophone();
});
window.addEventListener('pagehide', () => stopMicrophone());
window.addEventListener('resize', () => {
  if (window.matchMedia?.('(orientation: landscape)').matches) byId('rotation-status').hidden = true;
  if (view === 'practice') updateRound();
});
if (globalThis.ResizeObserver) {
  let staffWidth;
  new ResizeObserver(([entry]) => {
    const width = entry.contentRect.width;
    if (width === staffWidth) return;
    staffWidth = width;
    if (width && view === 'practice') updateRound();
  }).observe(byId('staff'));
}

updateCourse();
updateSound();
selectLesson(progress.lesson);
switchView('practice');
