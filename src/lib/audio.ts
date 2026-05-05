// Bot voice playback.
//
// Primary path: pre-recorded `/assets/audio/<key>.mp3` files — the only way to
// get clean Uzbek pronunciation on devices that lack a uz-UZ voice (most
// Android phones; iOS WKWebView with no Uzbek voice installed).
//
// Fallback: browser speechSynthesis (uz → tr → ru). Imperfect, only used if
// the file is missing or fails to play.
//
// iOS / WebView audio gotchas this module handles:
//   1. WKWebView blocks programmatic audio.play() until a user gesture has
//      occurred. We unlock the audio context on first tap with a silent buffer.
//   2. Once unlocked, all subsequent plays — even ones triggered by setTimeout
//      callbacks — work for the rest of the session.
//
// While the bot is speaking, the BG music is ducked to ~30% via setMusicDucked
// so the speech remains intelligible.

import { setMusicDucked, tryResumeMusic } from './music';
import { unlockSfx } from './sfx';

const audioCache = new Map<string, HTMLAudioElement>();
let currentAudio: HTMLAudioElement | null = null;
let voicesCache: SpeechSynthesisVoice[] | null = null;
let audioUnlocked = false;
let duckCount = 0; // refcount: bot speech + future overlapping voices

function startDucking() {
  duckCount += 1;
  if (duckCount === 1) setMusicDucked(true);
}

function endDucking() {
  duckCount = Math.max(0, duckCount - 1);
  if (duckCount === 0) setMusicDucked(false);
}

function cancelAll() {
  if (currentAudio) {
    currentAudio.pause();
    try { currentAudio.currentTime = 0; } catch { /* ignore */ }
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
  }
  // Reset duck state — caller is starting fresh or stopping entirely.
  if (duckCount > 0) {
    duckCount = 0;
    setMusicDucked(false);
  }
}

async function getVoices(): Promise<SpeechSynthesisVoice[]> {
  if (voicesCache && voicesCache.length > 0) return voicesCache;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const immediate = window.speechSynthesis.getVoices();
  if (immediate.length > 0) {
    voicesCache = immediate;
    return immediate;
  }
  return new Promise((resolve) => {
    const done = (v: SpeechSynthesisVoice[]) => { voicesCache = v; resolve(v); };
    window.speechSynthesis.onvoiceschanged = () => done(window.speechSynthesis.getVoices());
    setTimeout(() => done(window.speechSynthesis.getVoices()), 1500);
  });
}

function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const byLang = (prefix: string) =>
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  return byLang('uz') || byLang('tr') || byLang('ru') || voices[0] || null;
}

async function speakTTS(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const voices = await getVoices();
  const voice = pickVoice(voices);
  const u = new SpeechSynthesisUtterance(text);
  if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'uz-UZ'; }
  u.rate = 0.95;
  u.pitch = 1.05;
  u.volume = 1;
  startDucking();
  u.onend = endDucking;
  u.onerror = endDucking;
  window.speechSynthesis.speak(u);
}

async function tryPlayFile(key: string): Promise<boolean> {
  const url = `/assets/audio/${key}.mp3`;
  let audio = audioCache.get(key);
  if (!audio) {
    audio = new Audio(url);
    audio.preload = 'auto';
    audio.crossOrigin = 'anonymous';
    audioCache.set(key, audio);
  }
  try {
    audio.currentTime = 0;
    currentAudio = audio;
    startDucking();
    const onDone = () => {
      endDucking();
      audio?.removeEventListener('ended', onDone);
      audio?.removeEventListener('error', onDone);
    };
    audio.addEventListener('ended', onDone);
    audio.addEventListener('error', onDone);
    await audio.play();
    return true;
  } catch {
    endDucking();
    audioCache.delete(key);
    currentAudio = null;
    return false;
  }
}

export async function playBotVoice(
  voiceKey: string | undefined,
  fallbackText: string,
  enabled: boolean,
) {
  if (!enabled || !fallbackText) return;
  cancelAll();
  if (voiceKey) {
    const ok = await tryPlayFile(voiceKey);
    if (ok) return;
  }
  await speakTTS(fallbackText);
}

export function stopBotVoice() {
  cancelAll();
}

// One-time silent buffer play to unlock the WebView audio context. iOS
// WKWebView and some Android WebView versions block audio.play() until this
// happens inside a user-gesture handler. Also unlocks the SFX AudioContext
// and resumes BG music if autoplay was blocked.
export function unlockAudio() {
  if (typeof window === 'undefined') return;
  unlockSfx();
  tryResumeMusic();
  if (audioUnlocked) return;
  audioUnlocked = true;
  try {
    // 1-frame silent MP3 — guaranteed decodable on all platforms.
    const silentMp3 =
      'data:audio/mp3;base64,/+MYxAAAAANIAAAAAExBTUUzLjk4LjIAAAAAAAAAABQgJAUHQQAB9AAAEgFKy3WgAAA=';
    const a = new Audio(silentMp3);
    a.volume = 0;
    void a.play().catch(() => { /* ignore — second attempt will succeed */ });
  } catch { /* ignore */ }
}

// Call once on app boot so getVoices() populates before the first utterance.
export function primeBotVoice() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    void getVoices();
  }
}
