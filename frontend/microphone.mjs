import { createNoteGate, createPitchDetector } from '../shared/pitch.mjs';

export function microphoneErrorMessage(error) {
  const messages = {
    InsecureContext: 'Mic cần HTTPS hoặc localhost. Hãy mở Pianoob bằng một trong hai địa chỉ này.',
    Unsupported: 'Trình duyệt này chưa hỗ trợ mic cho bài tập. Thử Safari, Chrome hoặc Edge.',
    NotAllowedError: 'Hãy cấp quyền mic cho Pianoob trong cài đặt của trình duyệt rồi thử lại.',
    NotFoundError: 'Không tìm thấy mic. Hãy kết nối mic rồi thử lại.',
    NotReadableError: 'Mic chưa dùng được. Kiểm tra kết nối hoặc đóng ứng dụng khác đang dùng mic.',
  };
  return messages[error.name] ?? 'Không thể mở mic. Hãy thử lại.';
}

export async function openMicrophone({ onPitch, onEnded, signal }) {
  if (!globalThis.isSecureContext) throw new DOMException('', 'InsecureContext');
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.AudioContext) throw new DOMException('', 'Unsupported');
  signal.throwIfAborted();

  const context = new AudioContext();
  let stream;
  let timer;
  let stopped = false;

  function stop() {
    if (stopped) return;
    stopped = true;
    signal.removeEventListener('abort', stop);
    clearInterval(timer);
    for (const track of stream?.getTracks() ?? []) track.stop();
    context.close().catch(() => {});
  }

  signal.addEventListener('abort', stop, { once: true });
  try {
    const ready = context.resume();
    ready.catch(() => {});
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
    if (signal.aborted) {
      for (const track of stream.getTracks()) track.stop();
      signal.throwIfAborted();
    }
    await ready;

    const analyser = context.createAnalyser();
    analyser.fftSize = 4096;
    const silentOutput = context.createGain();
    silentOutput.gain.value = 0;
    context.createMediaStreamSource(stream).connect(analyser);
    analyser.connect(silentOutput).connect(context.destination);
    const samples = new Float32Array(analyser.fftSize);
    const detect = createPitchDetector(context.sampleRate, samples.length);
    let gate = createNoteGate();

    timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const pitch = gate(detect(samples), performance.now());
      if (pitch != null) onPitch(pitch);
    }, 50);

    for (const track of stream.getAudioTracks()) {
      track.addEventListener('ended', () => {
        if (stopped) return;
        stop();
        onEnded();
      }, { once: true });
    }

    return { stop, reset: () => { gate = createNoteGate(); } };
  } catch (error) {
    stop();
    throw error;
  }
}
