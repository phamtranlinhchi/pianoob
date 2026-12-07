// YIN uses the first strong minimum of a cumulative normalized difference curve.
export function createPitchDetector(sampleRate, frameSize) {
  const stride = Math.max(1, Math.floor(sampleRate / 12_000));
  const rate = sampleRate / stride;
  const reduced = new Float32Array(Math.floor(frameSize / stride));
  const minFrequency = 45;
  const maxLag = Math.ceil(rate / minFrequency);
  const width = reduced.length - maxLag - 1;
  const differences = new Float64Array(maxLag + 2);

  return (samples) => {
    let sum = 0;
    let sumSquares = 0;
    for (let i = 0; i < reduced.length; i += 1) {
      let total = 0;
      for (let offset = 0; offset < stride; offset += 1) total += samples[i * stride + offset];
      const value = total / stride;
      reduced[i] = value;
      sum += value;
      sumSquares += value * value;
    }
    const mean = sum / reduced.length;
    const rms = Math.sqrt(Math.max(0, sumSquares / reduced.length - mean * mean));
    const unpitched = { pitch: null, rms };
    if (rms < .003 || width < maxLag) return unpitched;

    let cumulative = 0;
    for (let lag = 1; lag < differences.length; lag += 1) {
      let difference = 0;
      for (let i = 0; i < width; i += 1) {
        const delta = reduced[i] - reduced[i + lag];
        difference += delta * delta;
      }
      cumulative += difference;
      differences[lag] = cumulative ? difference * lag / cumulative : 1;
    }

    for (let lag = 2; lag <= maxLag; lag += 1) {
      const middle = differences[lag];
      if (middle > .13 || middle > differences[lag + 1] || middle >= differences[lag - 1]) continue;
      const left = differences[lag - 1];
      const right = differences[lag + 1];
      const curvature = left + right - 2 * middle;
      const period = lag + (curvature > 0 ? (left - right) / (2 * curvature) : 0);
      const frequency = rate / period;
      const midi = 69 + 12 * Math.log2(frequency / 440);
      const pitch = Math.round(midi);
      if (frequency < minFrequency || frequency > 1100 || Math.abs(midi - pitch) > .38) return unpitched;
      return { pitch, rms };
    }
    return unpitched;
  };
}

export function createNoteGate() {
  let candidate = null;
  let stableFrames = 0;
  let quietFrames = 0;
  let held = null;
  let previousRms = 0;
  let lastAccepted = -Infinity;

  return ({ pitch, rms }, time) => {
    const newAttack = rms > Math.max(.007, previousRms * 1.65);
    previousRms = rms;
    if (pitch == null) {
      candidate = null;
      stableFrames = 0;
      quietFrames += 1;
      if (quietFrames >= 3) held = null;
      return null;
    }
    quietFrames = 0;
    stableFrames = pitch === candidate ? stableFrames + 1 : 1;
    candidate = pitch;
    if (stableFrames < 2 || (pitch === held && (!newAttack || time - lastAccepted < 260))) return null;
    held = pitch;
    lastAccepted = time;
    return pitch;
  };
}
