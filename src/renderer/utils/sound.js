let audioCtx = null;

function getCtx() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, volume = 0.12) {
  const ctx = getCtx();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.05);
}

export function playChime(kind = 'complete') {
  try {
    if (kind === 'reminder') {
      playTone(659.25, 0, 0.22, 0.1);
      playTone(880, 0.16, 0.3, 0.1);
    } else if (kind === 'tick') {
      playTone(523.25, 0, 0.08, 0.06);
    } else if (kind === 'coin') {
      // Classic bright piggy bank coin clink (B5 -> E6)
      playTone(987.77, 0, 0.11, 0.1);
      playTone(1318.51, 0.08, 0.28, 0.12);
    } else if (kind === 'packRoll') {
      // Suspenseful ascending ticks while the mystery pack shakes
      playTone(392.0, 0, 0.08, 0.07);
      playTone(466.16, 0.28, 0.08, 0.08);
      playTone(554.37, 0.56, 0.09, 0.09);
      playTone(659.25, 0.84, 0.12, 0.1);
    } else if (kind === 'mythic') {
      // Extra sparkly multi-note fanfare for Legendary / Mythic pulls
      playTone(523.25, 0, 0.16, 0.11);
      playTone(659.25, 0.08, 0.16, 0.11);
      playTone(783.99, 0.16, 0.18, 0.12);
      playTone(1046.5, 0.24, 0.24, 0.13);
      playTone(1318.51, 0.34, 0.52, 0.14);
    } else if (kind === 'redeem') {
      // Cheerful reward unlock fanfare
      playTone(523.25, 0, 0.14, 0.1);
      playTone(659.25, 0.09, 0.14, 0.1);
      playTone(783.99, 0.18, 0.18, 0.11);
      playTone(1046.5, 0.27, 0.42, 0.13);
    } else {
      // Pleasant rising 3-note chord chime for Pomodoro completion
      playTone(523.25, 0, 0.35, 0.11);
      playTone(659.25, 0.12, 0.38, 0.11);
      playTone(783.99, 0.24, 0.55, 0.12);
    }
  } catch (_) {}
}
