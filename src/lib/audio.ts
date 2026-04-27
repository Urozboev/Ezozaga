// Bot voice playback.
//
// Primary path: pre-recorded `/assets/audio/<key>.mp3` files — the only way to
// get clean Uzbek pronunciation on devices that lack uz-UZ voices.
//
// Fallback: browser speechSynthesis, preferring uz → tr → ru.
// The fallback is imperfect but keeps the flow moving until recordings exist.

const audioCache = new Map<string, HTMLAudioElement>();
let currentAudio: HTMLAudioElement | null = null;
let voicesCache: SpeechSynthesisVoice[] | null = null;

function cancelAll() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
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
  window.speechSynthesis.speak(u);
}

async function tryPlayFile(key: string): Promise<boolean> {
  const url = `/assets/audio/${key}.mp3`;
  let audio = audioCache.get(key);
  if (!audio) {
    audio = new Audio(url);
    audio.preload = 'auto';
    audioCache.set(key, audio);
  }
  try {
    audio.currentTime = 0;
    currentAudio = audio;
    await audio.play();
    return true;
  } catch {
    // File missing, autoplay blocked, or decode failed — fall through to TTS.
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

// Call once on app boot so getVoices() populates before the first utterance.
export function primeBotVoice() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    void getVoices();
  }
}
