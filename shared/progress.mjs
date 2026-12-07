const key = 'pianoob-progress-v1';
export const demoTempos = [40, 55, 75, 90];

export function decodeProgress(raw, lessonCount) {
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    value = null;
  }
  const lesson = Number.isInteger(value?.lesson) && value.lesson >= 0 && value.lesson < lessonCount ? value.lesson : 0;
  const collectScores = (scores, acceptsId) => Object.fromEntries(
    Object.entries(scores ?? {}).filter(([id, score]) => acceptsId(id) && Number.isInteger(score) && score >= 0 && score <= 100),
  );
  const completed = collectScores(value?.completed, (id) => /^(0|[1-9]\d*)$/.test(id) && Number(id) < lessonCount);
  const songScores = collectScores(value?.songScores, (id) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id));
  return {
    lesson, completed, songScores, sound: value?.sound !== false,
    showNoteNames: value?.showNoteNames === true,
    showKeyLabels: typeof value?.showKeyLabels === 'boolean' ? value.showKeyLabels : null,
    demoTempo: demoTempos.includes(value?.demoTempo) ? value.demoTempo : 55,
  };
}

export function readProgress(storage, lessonCount) {
  try {
    return decodeProgress(storage.getItem(key), lessonCount);
  } catch {
    return decodeProgress(null, lessonCount);
  }
}

export function saveProgress(storage, progress) {
  try {
    storage.setItem(key, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
