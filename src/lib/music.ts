// Background music manager with crossfade + ducking.
//
// Tracks live in `public/assets/audio/bg-*.mp3` (Mixkit Free License).
// Each screen / game picks its track via setMusicTrack(); switching crossfades
// over ~600ms. While the bot is talking, setMusicDucked(true) drops volume to
// 30% of baseline so the speech stays intelligible.

const tracks = {
  menu: '/assets/audio/bg-menu.mp3',
  garden: '/assets/audio/bg-garden.mp3',
  engineer: '/assets/audio/bg-engineer.mp3',
  ecologist: '/assets/audio/bg-ecologist.mp3',
} as const;

export type MusicTrack = keyof typeof tracks;

const BASE_VOLUME = 0.20;
const DUCKED_VOLUME = 0.06; // ≈ 30% of baseline
const FADE_IN_MS = 1200;
const FADE_OUT_MS = 600;
const DUCK_MS = 220;

const audioCache = new Map<MusicTrack, HTMLAudioElement>();
let current: HTMLAudioElement | null = null;
let currentTrack: MusicTrack | null = null;

let isMuted = false;
let isDucked = false;

// Fade timers per audio element so we can cancel mid-ramp.
const activeFades = new WeakMap<HTMLAudioElement, number>();

function targetVolume(): number {
  if (isMuted) return 0;
  return isDucked ? DUCKED_VOLUME : BASE_VOLUME;
}

function ramp(audio: HTMLAudioElement, to: number, durationMs: number): Promise<void> {
  const prev = activeFades.get(audio);
  if (prev) cancelAnimationFrame(prev);
  return new Promise((resolve) => {
    const from = audio.volume;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      audio.volume = Math.max(0, Math.min(1, from + (to - from) * t));
      if (t < 1) {
        const id = requestAnimationFrame(step);
        activeFades.set(audio, id);
      } else {
        activeFades.delete(audio);
        resolve();
      }
    };
    const id = requestAnimationFrame(step);
    activeFades.set(audio, id);
  });
}

function getOrCreate(track: MusicTrack): HTMLAudioElement {
  let audio = audioCache.get(track);
  if (!audio) {
    audio = new Audio(tracks[track]);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    audioCache.set(track, audio);
  }
  return audio;
}

/**
 * Switch to a track (or stop, with `null`). Idempotent — calling with the
 * same track does nothing. If the audio context is locked (no user gesture
 * yet), this still queues the right state — `tryResumeMusic()` will start
 * playback once unlock happens.
 */
export function setMusicTrack(track: MusicTrack | null): void {
  if (currentTrack === track) return;
  const previous = current;
  currentTrack = track;
  current = track ? getOrCreate(track) : null;

  // Fade out previous
  if (previous && previous !== current) {
    void ramp(previous, 0, FADE_OUT_MS).then(() => previous.pause());
  }

  if (!current) return;

  // Start playback (might fail if no gesture yet — handled by tryResumeMusic)
  current.currentTime = current.currentTime || 0;
  void current.play().catch(() => { /* will retry on next user gesture */ });
  void ramp(current, targetVolume(), FADE_IN_MS);
}

/** Mute / unmute — fades to 0 or back to baseline. */
export function setMusicMuted(muted: boolean): void {
  if (isMuted === muted) return;
  isMuted = muted;
  if (current) void ramp(current, targetVolume(), FADE_OUT_MS);
}

/** Ducks volume to 30% (when bot is speaking). Smooth quick ramp. */
export function setMusicDucked(ducked: boolean): void {
  if (isDucked === ducked) return;
  isDucked = ducked;
  if (current && !isMuted) void ramp(current, targetVolume(), DUCK_MS);
}

/**
 * Try to resume the current track. Call from user-gesture handlers — autoplay
 * may have been blocked when setMusicTrack ran. Safe to call repeatedly.
 */
export function tryResumeMusic(): void {
  if (!current || isMuted) return;
  if (current.paused) {
    void current.play().catch(() => { /* still blocked */ });
  }
}

export function stopMusic(): void {
  setMusicTrack(null);
}
