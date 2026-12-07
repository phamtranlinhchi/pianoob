const letterOffsets = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function photoScoreFromNotes(text) {
  const columns = text.trim().replace(/\s*\+\s*/g, '+').split(/[\s,]+/).filter(Boolean);
  if (!columns.length) return null;
  if (columns.length > 400) throw new Error('Nhập tối đa 400 cột nốt cho một bài.');
  const spellings = {};
  const allPitches = [];
  const bars = [];
  for (const [index, column] of columns.entries()) {
    const names = column.split('+');
    if (names.length > 4) throw new Error(`Cột ${index + 1} có quá bốn nốt.`);
    const pitches = [...new Set(names.map((name) => {
      const match = /^([A-Ga-g])([#♯b♭]?)([345]?)$/.exec(name);
      if (!match) throw new Error(`Đọc chưa được “${name}” ở cột ${index + 1}. Ví dụ: C4, Ab4 hoặc Ab4+C5.`);
      const [, letter, accidental, octave = ''] = match;
      const key = letter.toUpperCase();
      const symbol = accidental === '#' || accidental === '♯' ? '♯' : accidental ? '♭' : '';
      const pitch = (Number(octave || 4) + 1) * 12 + letterOffsets[key] + (symbol === '♯' ? 1 : symbol === '♭' ? -1 : 0);
      if (pitch < 48 || pitch > 83 || (symbol && !(pitch % 12 === 1 || pitch % 12 === 3 || pitch % 12 === 6 || pitch % 12 === 8 || pitch % 12 === 10))) {
        throw new Error(`Dùng các phím từ C3 đến B5 và dấu thăng, giáng của phím đen ở cột ${index + 1}.`);
      }
      const spelling = key + symbol;
      if (spellings[pitch] && spellings[pitch] !== spelling) throw new Error(`Dùng cùng một cách viết cho “${name}” trong cả bài.`);
      spellings[pitch] = spelling;
      return pitch;
    }))];
    allPitches.push(...pitches);
    if (index % 4 === 0) bars.push([]);
    bars.at(-1).push([1, pitches.length === 1 ? pitches[0] : pitches]);
  }
  const last = bars.at(-1);
  if (last.length < 4) last.push([4 - last.length, null]);
  return {
    stage: 0, bars, spellings,
    keyboardRange: [Math.max(48, Math.min(...allPitches) - 4), Math.min(83, Math.max(...allPitches) + 4)],
  };
}
