// Synthesized sound effects via Web Audio API.
//
// Zero asset cost — every sound is generated at runtime. Uses oscillators and
// gain envelopes so the bundle stays small and there's no decode latency on
// first play.

let ctx: AudioContext | null = null;
let enabled = true;

function getCtx(): AudioContext {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new C();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setSfxEnabled(on: boolean): void {
  enabled = on;
}

/** Resume the audio context — call from a user-gesture handler. */
export function unlockSfx(): void {
  const c = getCtx();
  if (c.state === 'suspended') void c.resume();
}

interface ToneOpts {
  freq: number;
  start: number;       // seconds offset from now
  duration: number;    // seconds
  peak?: number;       // peak gain (0..1)
  type?: OscillatorType;
  attack?: number;     // seconds
  release?: number;    // seconds
}

function tone({ freq, start, duration, peak = 0.2, type = 'sine', attack = 0.02, release = 0.25 }: ToneOpts): void {
  if (!enabled) return;
  const c = getCtx();
  const t0 = c.currentTime + start;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  // ADSR-ish envelope using exponential ramps.
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
  gain.gain.setValueAtTime(peak, t0 + duration - release);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

/** Bright ascending arpeggio — "you got it right". */
export function playCorrect(): void {
  if (!enabled) return;
  // C major triad up: C5 → E5 → G5
  const peak = 0.22;
  tone({ freq: 523.25, start: 0,    duration: 0.25, peak, type: 'sine' });
  tone({ freq: 659.25, start: 0.07, duration: 0.25, peak, type: 'sine' });
  tone({ freq: 783.99, start: 0.14, duration: 0.35, peak, type: 'sine' });
}

/** Soft descending two-tone — "not quite". Not harsh — keep it kid-friendly. */
export function playWrong(): void {
  if (!enabled) return;
  const peak = 0.16;
  tone({ freq: 392.00, start: 0,    duration: 0.22, peak, type: 'triangle' }); // G4
  tone({ freq: 311.13, start: 0.10, duration: 0.30, peak, type: 'triangle' }); // Eb4
}

/** Subtle UI tap — short higher click. */
export function playTap(): void {
  if (!enabled) return;
  tone({ freq: 1200, start: 0, duration: 0.06, peak: 0.06, type: 'sine', attack: 0.005, release: 0.04 });
}

/** Stage-complete fanfare — 4 ascending notes. */
export function playSuccess(): void {
  if (!enabled) return;
  const peak = 0.24;
  // C5 E5 G5 C6
  tone({ freq: 523.25, start: 0,    duration: 0.30, peak, type: 'sine' });
  tone({ freq: 659.25, start: 0.10, duration: 0.30, peak, type: 'sine' });
  tone({ freq: 783.99, start: 0.20, duration: 0.30, peak, type: 'sine' });
  tone({ freq: 1046.5, start: 0.30, duration: 0.55, peak: peak + 0.04, type: 'sine' });
}
