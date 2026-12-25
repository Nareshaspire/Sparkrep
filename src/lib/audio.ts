// Soft Web Audio API chimes so SparkRep never needs external sound assets.

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playSineTone(
  frequency: number,
  durationSec: number,
  peakGain = 0.06,
  delaySec = 0,
): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.05);
}

export function playStartChime(): void {
  playSineTone(396, 1.1, 0.045, 0);
  playSineTone(528, 1.4, 0.03, 0.08);
}

export function playSoftLockTone(): void {
  playSineTone(587.33, 0.45, 0.035, 0);
}

const PENTATONIC_SCALE = [329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0];

export function playTileNote(tileIndex: number): void {
  const freq = PENTATONIC_SCALE[tileIndex % PENTATONIC_SCALE.length];
  playSineTone(freq, 0.55, 0.04, 0);
}

export function playGentleReplayCue(): void {
  playSineTone(293.66, 0.45, 0.03, 0);
  playSineTone(261.63, 0.55, 0.025, 0.14);
}

export function playStepCompleteChime(): void {
  playSineTone(440, 0.65, 0.04, 0);
  playSineTone(554.37, 0.8, 0.035, 0.1);
  playSineTone(659.25, 1.1, 0.03, 0.22);
}

export function playSessionCompleteChime(): void {
  playSineTone(392.0, 1.4, 0.04, 0);
  playSineTone(493.88, 1.6, 0.035, 0.14);
  playSineTone(587.33, 1.9, 0.035, 0.28);
}
