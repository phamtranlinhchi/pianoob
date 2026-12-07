export const scoreMeter = (score) => score.meter ?? [4, 4];
export const handPitches = (value) => value == null ? [] : [value].flat();

export function eventPitches(event) {
  return [...new Set(event.slice(1, 3).flatMap(handPitches))];
}

export function handNotation(event, hand) {
  const [beats, , , notation] = event;
  return notation?.hands ? notation.hands[hand] : { beats, ...notation };
}

export function eventAttacks(event) {
  return [...new Set([0, 1].flatMap((hand) =>
    handNotation(event, hand)?.tie ? [] : handPitches(event[hand + 1])))];
}

export function eventSounds(events, index) {
  const event = events[index];
  return [0, 1].flatMap((hand) => {
    const notation = handNotation(event, hand);
    const pitches = handPitches(event[hand + 1]);
    if (!notation || notation.tie || !pitches.length) return [];
    let beats = notation.beats;
    for (let next = index + 1; next < events.length; next += 1) {
      const continuation = handNotation(events[next], hand);
      if (!continuation) continue;
      if (!continuation.tie) break;
      beats += continuation.beats;
    }
    return pitches.map((pitch) => ({ pitch, beats, staccato: notation.staccato }));
  });
}

// Join two independently-notated hands on one timeline without creating extra note attacks.
export function mergeHandBars(rightBars, leftBars) {
  return rightBars.map((rightBar, index) => {
    const onsets = new Map();
    const ends = [rightBar, leftBars[index]].map((bar, hand) => {
      let time = 0;
      for (const [beats, pitches, , notation] of bar) {
        const slot = onsets.get(time) ?? { pitches: [null, null], hands: [null, null] };
        slot.pitches[hand] = pitches;
        slot.hands[hand] = { beats, ...notation };
        onsets.set(time, slot);
        time += beats;
      }
      return time;
    });
    if (ends[0] !== ends[1]) throw new Error(`Hand durations differ in bar ${index + 1}`);
    const times = [...onsets.keys()].sort((a, b) => a - b);
    return times.map((time, position) => {
      const { pitches, hands } = onsets.get(time);
      return [(times[position + 1] ?? ends[0]) - time, ...pitches, { hands }];
    });
  });
}

export function beatsPerMeasure(score) {
  const [numerator, denominator] = scoreMeter(score);
  return numerator * 4 / denominator;
}

export function eventOffset(score, measure) {
  return score.bars.slice(0, measure).reduce((count, bar) => count + bar.length, 0);
}

export function measureOfEvent(score, index) {
  let start = 0;
  for (const [measure, bar] of score.bars.entries()) {
    start += bar.length;
    if (index < start) return measure;
  }
  return score.bars.length - 1;
}

export function availableHands(score) {
  let right = false;
  let left = false;
  for (const bar of score.bars) {
    for (const [, rightPitch, leftPitch] of bar) {
      right ||= handPitches(rightPitch).length > 0;
      left ||= handPitches(leftPitch).length > 0;
    }
  }
  return [right, left, right && left];
}

export function scoreForHand(score, stage) {
  if (stage === 2 || stage === score.stage) return score;
  return {
    ...score, stage,
    bars: score.bars.map((bar) => bar.flatMap((event) => {
      const [, right, left] = event;
      const notation = handNotation(event, stage);
      return notation ? [[notation.beats, stage === 0 ? right : null, stage === 1 ? left : null, notation]] : [];
    })),
  };
}
