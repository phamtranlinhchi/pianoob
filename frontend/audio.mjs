export function pitchFrequency(pitch) {
  return 440 * 2 ** ((pitch - 69) / 12);
}

export function createAudio(createContext = () => new AudioContext()) {
  let context;
  const voiceGains = new Set();

  function stop() {
    if (!context) return;
    for (const gain of voiceGains) {
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, .015);
    }
    voiceGains.clear();
  }

  function play(pitch, duration) {
    try {
      context ??= createContext();
      const ready = context.resume();
      ready?.catch(() => {});
      const start = context.currentTime;
      const frequency = pitchFrequency(pitch);
      const voice = context.createGain();
      voice.connect(context.destination);
      voiceGains.add(voice);
      voice.gain.setValueAtTime(.0001, start);
      voice.gain.exponentialRampToValueAtTime(.22, start + .012);
      voice.gain.exponentialRampToValueAtTime(.035, start + duration * .55);
      voice.gain.exponentialRampToValueAtTime(.0001, start + duration + .15);
      for (const [harmonic, volume] of [[1, 1], [2, .22], [3, .1]]) {
        const oscillator = context.createOscillator();
        const partial = context.createGain();
        oscillator.frequency.value = frequency * harmonic;
        partial.gain.value = volume;
        oscillator.connect(partial).connect(voice);
        oscillator.start(start);
        oscillator.stop(start + duration + .17);
        oscillator.onended = () => {
          oscillator.disconnect();
          partial.disconnect();
          if (harmonic === 1) {
            voice.disconnect();
            voiceGains.delete(voice);
          }
        };
      }
    } catch {
      // Practice input stays usable if the browser cannot play audio.
    }
  }
  return { play, stop };
}
