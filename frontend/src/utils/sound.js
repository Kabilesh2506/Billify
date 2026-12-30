// Lightweight scan feedback tones using the Web Audio API (no asset files).
let ctx = null;
const getCtx = () => {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  return ctx;
};

const tone = (freq, duration = 0.08, type = 'square', gain = 0.06) => {
  const audio = getCtx();
  if (!audio) return;
  try {
    if (audio.state === 'suspended') audio.resume();
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + duration);
  } catch (e) {
    /* ignore */
  }
};

// Pleasant high beep: successful scan.
export const beepSuccess = () => tone(1760, 0.07, 'square', 0.05);
// Low buzz: error / not found.
export const beepError = () => {
  tone(220, 0.14, 'sawtooth', 0.06);
  setTimeout(() => tone(160, 0.14, 'sawtooth', 0.06), 90);
};
