import { diatonicIndex, pitchClassName, pitchName } from '../shared/lessons.mjs';
import { beatsPerMeasure, eventAttacks, eventOffset, handNotation, handPitches, measureOfEvent, scoreMeter } from '../shared/score.mjs';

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

function noteSteps(pitch, isBass, spellings) {
  const accidental = pitchClassName(pitch, spellings).slice(1);
  const natural = pitch + (accidental === '♭' ? 1 : accidental === '♯' ? -1 : 0);
  return diatonicIndex(natural) - diatonicIndex(isBass ? 43 : 64);
}

function drawNotes(pitches, beats, staff, x, className, lesson, notation) {
  const { bass, top } = staff;
  const group = element('g', { class: `note ${className}` });
  if (pitches.length === 0) {
    const y = top + 10;
    if (beats <= .75) {
      group.append(element('circle', { cx: x - 3, cy: y + 7, r: 2.5 }));
      if (beats === .25) group.append(element('circle', { cx: x - 5, cy: y + 13, r: 2.15 }));
      group.append(element('path', { d: `M${x-4} ${y+9}q4 3 8 -3l-5 16h-2l4-12q-4 2-5-1z` }));
    } else if (beats >= 2) {
      group.append(element('rect', { x: x - 4, y: beats === 4 ? y : y + 5, width: 8, height: 5 }));
    } else {
      group.append(element('path', { d: `M${x-2} ${y-6}l6 7-4 6 4 5q-8-3-3 5l-3-1q-6-6 1-7l-5-4 4-6z` }));
    }
    if (beats === 1.5 || beats === 3 || beats === 3.5) {
      group.append(element('circle', { cx: x + 8, cy: y + 6, r: 1.45 }));
      if (beats === 3.5) group.append(element('circle', { cx: x + 13, cy: y + 6, r: 1.45 }));
    }
    return group;
  }
  const notes = pitches.map((pitch) => {
    const name = pitchClassName(pitch, lesson.spellings);
    const accidental = lesson.keySignature?.includes(name) ? '' : name.slice(1);
    const steps = noteSteps(pitch, bass, lesson.spellings);
    return { accidental, steps, y: top + 40 - steps * 5 };
  });
  const lowestStep = Math.min(...notes.map(({ steps }) => steps));
  const highestStep = Math.max(...notes.map(({ steps }) => steps));
  const stemUp = lowestStep + highestStep < 8;
  const stemX = x + (stemUp ? 5.5 : -5.5);
  const yFor = (steps) => top + 40 - steps * 5;
  for (let ledger = -2; ledger >= lowestStep; ledger -= 2) {
    group.append(line(x - 9, yFor(ledger), x + 9, yFor(ledger), 'ledger'));
  }
  for (let ledger = 10; ledger <= highestStep; ledger += 2) {
    group.append(line(x - 9, yFor(ledger), x + 9, yFor(ledger), 'ledger'));
  }
  const stemStart = yFor(stemUp ? lowestStep : highestStep);
  const stemEnd = yFor(stemUp ? highestStep : lowestStep) + (stemUp ? -29 : 29);
  if (beats < 4) group.append(line(stemX, stemStart, stemX, stemEnd, 'stem'));
  const direction = stemUp ? 1 : -1;
  const flagCount = beats === .25 ? 2 : beats <= .75 ? 1 : 0;
  for (let flag = 0; flag < flagCount; flag += 1) {
    const y = stemEnd + flag * direction * 7;
    group.append(element('path', { d: `M${stemX} ${y}q1 ${direction * 4} 7 ${direction * 8}q7 ${direction * 5} 1 ${direction * 15}q3 ${direction * -9} -8 ${direction * -12}z` }));
  }
  for (const { accidental, steps, y } of notes) {
    if (accidental) {
      group.append(element('text', {
        x: x - 13, y: y + 5, 'text-anchor': 'middle', class: 'score-accidental',
      }, accidental));
    }
    const head = element('ellipse', { cx: x, cy: y, rx: 6, ry: 4.35, transform: `rotate(-19 ${x} ${y})` });
    if (beats >= 2) {
      head.setAttribute('fill', '#f4f0fa');
      head.setAttribute('stroke', 'currentColor');
      head.setAttribute('stroke-width', '2');
    }
    group.append(head);
    if (beats === .75 || beats === 1.5 || beats === 3) {
      group.append(element('circle', { cx: x + 10, cy: y - (steps % 2 === 0 ? 4 : 0), r: 1.45 }));
    }
  }
  if (notation?.staccato) {
    group.append(element('circle', { cx: x, cy: yFor(stemUp ? lowestStep : highestStep) + direction * 10, r: 1.65 }));
  }
  return group;
}

export function scoreWindow(lesson, index, measureLimit) {
  const measure = measureOfEvent(lesson, index);
  const first = Math.floor(measure / measureLimit) * measureLimit;
  return { bars: lesson.bars.slice(first, first + measureLimit), offset: eventOffset(lesson, first), first };
}

export function renderScore(container, lesson, index, demoIndex = -1, showNoteNames = false, {
  browseMeasure = null, overview = false, startEvent = 0,
} = {}) {
  const staffWidth = container.clientWidth || 480;
  const signature = lesson.keySignature ?? [];
  const left = 65 + signature.length * 10;
  const minBarWidth = Math.max(125, Math.max(...lesson.bars.map((bar) => bar.length)) * (signature.length ? 29 : 21));
  const measureLimit = Math.max(1, Math.min(4, Math.floor((staffWidth - left) / minBarWidth)));
  const activeIndex = demoIndex >= 0 ? demoIndex : index;
  const browseIndex = browseMeasure == null ? activeIndex : eventOffset(lesson, browseMeasure);
  const window = scoreWindow(lesson, browseIndex, measureLimit);
  const events = lesson.bars.flat();
  const render = (system) => drawSystem(system, lesson, {
    index, demoIndex, activeIndex, startEvent, showNoteNames, events, left, signature, overview,
    width: overview
      ? Math.max(600, Math.ceil(staffWidth), system.bars.length * (signature.length ? 150 : 125) + left)
      : Math.max(250, Math.min(staffWidth, system.bars.length * (minBarWidth + 15) + 80)),
  });
  container.classList.toggle('score-overview', overview);
  container.classList.toggle('extended-score', Boolean(lesson.keyboardPerMeasure));
  if (overview) {
    const perLine = staffWidth < 470 ? 3 : 4;
    const rows = [];
    for (let first = 0; first < lesson.bars.length; first += perLine) {
      rows.push(render({ first, offset: eventOffset(lesson, first), bars: lesson.bars.slice(first, first + perLine) }));
    }
    container.replaceChildren(...rows);
  } else {
    container.replaceChildren(render(window));
  }
  return { first: window.first, end: window.first + window.bars.length, measureLimit };
}

function drawSystem({ bars, offset, first }, lesson, {
  index, demoIndex, activeIndex, startEvent, showNoteNames, events, left, signature, overview, width,
}) {
  const twoHands = lesson.stage === 2;
  const deepRegister = Boolean(lesson.keyboardPerMeasure);
  const height = twoHands ? (deepRegister ? 269 : 190) : (lesson.keyboardRange || deepRegister ? 147 : 118);
  const titleId = `score-title-${first}`;
  const svg = element('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-labelledby': titleId, preserveAspectRatio: 'xMidYMid meet' });
  const interval = activeIndex >= offset && activeIndex < offset + bars.flat().length ? events[activeIndex] : null;
  const accessibleNotes = interval && eventAttacks(interval).map((pitch) => pitchName(pitch, lesson.spellings)).join(' và ');
  svg.append(element('title', { id: titleId }, `Khuông nhạc, từ ô nhịp ${first + 1} đến ${first + bars.length}.${accessibleNotes ? ` Nốt hiện tại: ${accessibleNotes}.` : ''}`));
  if (overview) svg.append(element('text', { x: 12, y: 19, class: 'overview-measure' }, String(first + 1)));
  const staves = twoHands ? [{ bass: false, top: 36 }, { bass: true, top: deepRegister ? 156 : 115 }] : [{ bass: lesson.stage === 1, top: 36 }];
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
    const flatPositions = staff.bass ? { 'B♭': 30, 'E♭': 15, 'A♭': 35 } : { 'B♭': 20, 'E♭': 5, 'A♭': 25 };
    for (const [position, flat] of signature.entries()) {
      svg.append(element('text', {
        x: 44 + position * 10, y: staff.top + flatPositions[flat] + 5, class: 'score-accidental', 'aria-hidden': 'true',
      }, '♭'));
    }
    if (first === 0) {
      for (const [meterIndex, digit] of [numerator, denominator].entries()) {
        svg.append(element('text', {
          x: 47 + signature.length * 10, y: staff.top + 18 + meterIndex * 20, fill: '#342941',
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
    const previousX = [];
    for (const [position, event] of bar.entries()) {
      const [beats] = event;
      const relativePosition = (beat / measureBeats + position / bar.length) / 2;
      const x = left + barIndex * barWidth + 12 + relativePosition * (barWidth - 20);
      const className = eventIndex === demoIndex ? 'demo' : eventIndex < index && eventIndex >= startEvent ? 'completed' : eventIndex === index ? 'current' : '';
      if (eventIndex === demoIndex || (eventIndex === index && demoIndex < 0)) {
        markerLayer.append(element('rect', { x: x - 12, y: 8, width: 24, height: height - 16, rx: 9, fill: '#e5d9fb' }));
      }
      for (const staff of staves) {
        const hand = Number(staff.bass);
        const info = handNotation(event, hand);
        if (!info) continue;
        const pitches = handPitches(event[hand + 1]);
        svg.append(drawNotes(pitches, info.beats, staff, x, className, lesson, info));
        const from = previousX[hand];
        if (info.tie && from != null && pitches.length) {
          const y = staff.top + 34 - Math.max(...pitches.map((pitch) => noteSteps(pitch, staff.bass, lesson.spellings))) * 5;
          svg.append(element('path', { class: 'score-tie', d: `M${from + 4} ${y}Q${(x + from) / 2} ${y - 12} ${x - 4} ${y}` }));
        }
        if (showNoteNames && !info.tie && pitches.length && ((!overview && !lesson.keyboardRange && !deepRegister) || className === 'current' || className === 'demo')) {
          svg.append(element('text', {
            x, y: staff.top + (deepRegister ? 94 : lesson.keyboardRange ? 85 : 65), 'text-anchor': 'middle',
            class: `score-note-name ${className}`, 'aria-hidden': 'true',
          }, pitches.map((pitch) => pitchClassName(pitch, lesson.spellings)).join(' + ')));
        }
        previousX[hand] = x;
      }
      eventIndex += 1;
      beat += beats;
    }
    const x = left + (barIndex + 1) * barWidth;
    svg.append(line(x, firstY, x, lastY));
    if (eventIndex === events.length) svg.append(line(x - 4, firstY, x - 4, lastY));
  }
  return svg;
}
