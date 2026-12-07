export const scoreMeter = (score) => score.meter ?? [4, 4];
export const handPitches = (value) => value == null ? [] : [value].flat();

export function eventPitches(event) {
  return [...new Set(event.slice(1, 3).flatMap(handPitches))];
}

export function beatsPerMeasure(score) {
  const [numerator, denominator] = scoreMeter(score);
  return numerator * 4 / denominator;
}

export function eventOffset(score, measure) {
  return score.bars.slice(0, measure).reduce((count, bar) => count + bar.length, 0);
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
    bars: score.bars.map((bar) => bar.map(([beats, right, left, notation]) =>
      [beats, stage === 0 ? right : null, stage === 1 ? left : null, notation])),
  };
}
