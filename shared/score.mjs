export const scoreMeter = (score) => score.meter ?? [4, 4];

export function beatsPerMeasure(score) {
  const [numerator, denominator] = scoreMeter(score);
  return numerator * 4 / denominator;
}
