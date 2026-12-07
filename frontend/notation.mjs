import { naturalPitches, pitchName } from '../shared/lessons.mjs';
import { beatsPerMeasure, scoreMeter } from '../shared/score.mjs';

const svgNamespace = 'http://www.w3.org/2000/svg';

function element(tag, attrs = {}, content = '') {
  const item = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attrs)) item.setAttribute(name, value);
  if (content) item.textContent = content;
  return item;
}

function line(x1, y1, x2, y2, className = 'staff-line') {
  return element('line', { x1, y1, x2, y2, class: className });
}

function clef(isBass, top) {
  const group = element('g', { transform: `translate(17 ${top})`, fill: '#342941', 'aria-hidden': 'true' });
  if (isBass) {
    group.append(element('path', { d: 'M5 10C-1 4 5-2 12 0C23 2 23 19 3 31C14 20 19 9 14 4C11 1 7 2 7 5C13 3 14 13 8 13C6 13 5 12 5 10Z' }));
    group.append(element('circle', { cx: 24, cy: 4, r: 1.8 }), element('circle', { cx: 24, cy: 12, r: 1.8 }));
  } else {
    group.append(element('path', { d: 'M13 23C5 20 6 12 13 8C18 5 22-5 19-9C15-16 8-5 10 4L16 39C19 54 5 55 6 45C8 49 13 46 11 42C8 39 4 42 4 46C4 56 22 56 18 39L12 4C10-2 14-9 16-6C18-4 15 2 9 7C-2 15 0 29 12 34C23 39 30 25 23 19C17 14 9 18 10 25C11 30 16 30 17 29C11 29 12 22 16 21C23 19 25 28 19 32C13 35 6 30 5 24C4 18 7 13 13 9Z' }));
  }
  return group;
}

function drawNote(pitch, beats, isBass, x, top, className) {
  const group = element('g', { class: `note ${className}` });
  if (pitch == null) {
    const y = top + 10;
    if (beats === .5) {
      group.append(element('circle', { cx: x - 3, cy: y + 7, r: 2.5 }));
      group.append(element('path', { d: `M${x-4} ${y+9}q4 3 8 -3l-5 16h-2l4-12q-4 2-5-1z` }));
    } else if (beats >= 2) {
      group.append(element('rect', { x: x - 4, y: beats === 4 ? y : y + 5, width: 8, height: 5 }));
    } else {
      group.append(element('path', { d: `M${x-2} ${y-6}l6 7-4 6 4 5q-8-3-3 5l-3-1q-6-6 1-7l-5-4 4-6z` }));
    }
    if (beats === 1.5 || beats === 3) group.append(element('circle', { cx: x + 8, cy: y + 6, r: 1.45 }));
    return group;
  }
  const bottomPitch = isBass ? 43 : 64;
  const bottomIndex = isBass ? -3 : naturalPitches.indexOf(bottomPitch);
  const steps = naturalPitches.indexOf(pitch) - bottomIndex;
  const y = top + 40 - steps * 5;
  const stemUp = steps < 4;
  const stemX = x + (stemUp ? 5.5 : -5.5);
  const stemEnd = y + (stemUp ? -29 : 29);
  for (let ledger = -2; ledger >= steps; ledger -= 2) {
    group.append(line(x - 9, top + 40 - ledger * 5, x + 9, top + 40 - ledger * 5, 'ledger'));
  }
  for (let ledger = 10; ledger <= steps; ledger += 2) {
    group.append(line(x - 9, top + 40 - ledger * 5, x + 9, top + 40 - ledger * 5, 'ledger'));
  }
  if (beats < 4) group.append(line(stemX, y, stemX, stemEnd, 'stem'));
  if (beats === .5) {
    const direction = stemUp ? 1 : -1;
    group.append(element('path', { d: `M${stemX} ${stemEnd}q1 ${direction * 4} 7 ${direction * 8}q7 ${direction * 5} 1 ${direction * 15}q3 ${direction * -9} -8 ${direction * -12}z` }));
  }
  const head = element('ellipse', { cx: x, cy: y, rx: 6, ry: 4.35, transform: `rotate(-19 ${x} ${y})` });
  if (beats >= 2) {
    head.setAttribute('fill', '#f4f0fa');
    head.setAttribute('stroke', 'currentColor');
    head.setAttribute('stroke-width', '2');
  }
  group.append(head);
  if (beats === 1.5 || beats === 3) {
    group.append(element('circle', { cx: x + 10, cy: y - (steps % 2 === 0 ? 4 : 0), r: 1.45 }));
  }
  return group;
}

export function scoreWindow(lesson, index, measureLimit) {
  const active = Math.min(index, lesson.bars.flat().length - 1);
  let measure = 0;
  let offset = 0;
  while (active >= offset + lesson.bars[measure].length) offset += lesson.bars[measure++].length;
  const first = Math.floor(measure / measureLimit) * measureLimit;
  return { bars: lesson.bars.slice(first, first + measureLimit), offset: lesson.bars.slice(0, first).flat().length, first };
}

export function renderScore(container, lesson, index, demoIndex = -1) {
  const twoHands = lesson.stage === 2;
  const staffWidth = container.clientWidth || 480;
  const minBarWidth = Math.max(125, Math.max(...lesson.bars.map((bar) => bar.length)) * 21);
  const measureLimit = Math.max(1, Math.min(4, Math.floor((staffWidth - 60) / minBarWidth)));
  const { bars, offset, first } = scoreWindow(lesson, demoIndex >= 0 ? demoIndex : index, measureLimit);
  const width = Math.max(250, Math.min(staffWidth, bars.length * (minBarWidth + 15) + 80));
  const height = twoHands ? 190 : 118;
  const svg = element('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-labelledby': 'score-title', preserveAspectRatio: 'xMidYMid meet' });
  const events = lesson.bars.flat();
  const interval = events[demoIndex >= 0 ? demoIndex : index];
  const accessibleNotes = interval?.slice(1).filter((pitch) => pitch != null).map(pitchName).join(' và ');
  svg.append(element('title', { id: 'score-title' }, `Khuông nhạc, từ ô nhịp ${first + 1} đến ${first + bars.length}.${accessibleNotes ? ` Nốt hiện tại: ${accessibleNotes}.` : ''}`));
  const staves = twoHands ? [{ bass: false, top: 36 }, { bass: true, top: 115 }] : [{ bass: lesson.stage === 1, top: 36 }];
  const left = 65;
  const right = width - 13;
  const barWidth = (right - left) / bars.length;
  const measureBeats = beatsPerMeasure(lesson);
  let eventIndex = offset;
  const markerLayer = element('g', { 'aria-hidden': 'true' });
  const [numerator, denominator] = scoreMeter(lesson);
  svg.append(markerLayer);

  for (const staff of staves) {
    for (let row = 0; row < 5; row += 1) svg.append(line(12, staff.top + row * 10, right, staff.top + row * 10));
    svg.append(clef(staff.bass, staff.top));
    if (first === 0) {
      for (const [meterIndex, digit] of [numerator, denominator].entries()) {
        svg.append(element('text', {
          x: 47, y: staff.top + 18 + meterIndex * 20, fill: '#342941',
          'font-size': 21, 'font-weight': 800, 'aria-hidden': 'true',
        }, String(digit)));
      }
    }
  }
  const firstY = staves[0].top;
  const lastY = staves.at(-1).top + 40;
  if (twoHands) svg.append(line(12, firstY, 12, lastY));
  for (const [barIndex, bar] of bars.entries()) {
    let beat = 0;
    for (const [beats, rightPitch, leftPitch] of bar) {
      const x = left + barIndex * barWidth + 12 + beat / measureBeats * (barWidth - 20);
      const className = eventIndex === demoIndex ? 'demo' : eventIndex < index ? 'completed' : eventIndex === index ? 'current' : '';
      if (eventIndex === demoIndex || (eventIndex === index && demoIndex < 0)) {
        markerLayer.append(element('rect', { x: x - 12, y: 8, width: 24, height: height - 16, rx: 9, fill: '#e5d9fb' }));
      }
      for (const staff of staves) svg.append(drawNote(staff.bass ? leftPitch : rightPitch, beats, staff.bass, x, staff.top, className));
      eventIndex += 1;
      beat += beats;
    }
    const x = left + (barIndex + 1) * barWidth;
    svg.append(line(x, firstY, x, lastY));
    if (eventIndex === events.length) svg.append(line(x - 4, firstY, x - 4, lastY));
  }
  container.replaceChildren(svg);
}
