import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { setMusicMuted, setMusicTrack, type MusicTrack } from '../lib/music';
import { setSfxEnabled } from '../lib/sfx';

const STORAGE_KEY = 'neo-mantiq:audio-prefs';

interface AudioPrefs {
  musicEnabled: boolean;
  soundEnabled: boolean;
}

function loadPrefs(): Partial<AudioPrefs> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<AudioPrefs>) : {};
  } catch {
    return {};
  }
}

function savePrefs(prefs: AudioPrefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch { /* ignore — quota / private mode */ }
}

// Map screens / current game → background track.
// AuthScreen explicitly stops music (no track) so the login UX is quiet.
function pickTrack(
  screen: ReturnType<typeof useGameStore.getState>['screen'],
  currentGame: ReturnType<typeof useGameStore.getState>['currentGame'],
): MusicTrack | null {
  if (screen === 'GARDENER' || currentGame === 'gardener') return 'garden';
  if (screen === 'ENGINEER' || currentGame === 'engineer') return 'engineer';
  if (screen === 'ECOLOGIST' || currentGame === 'ecologist') return 'ecologist';
  // MENU, GAME_SELECT, STATISTICS, SETTINGS — all share the calmer menu track.
  return 'menu';
}

/**
 * Bind store state to the music + SFX managers. Mount once at the top of the
 * app — multiple instances are safe but redundant.
 */
export function useAudioController(authReady: boolean) {
  const screen = useGameStore((s) => s.screen);
  const currentGame = useGameStore((s) => s.currentGame);
  const musicEnabled = useGameStore((s) => s.musicEnabled);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const hydrated = useRef(false);

  // Restore saved toggle prefs on first mount.
  useEffect(() => {
    const prefs = loadPrefs();
    const store = useGameStore.getState();
    if (typeof prefs.musicEnabled === 'boolean' && prefs.musicEnabled !== store.musicEnabled) {
      store.toggleMusic();
    }
    if (typeof prefs.soundEnabled === 'boolean' && prefs.soundEnabled !== store.soundEnabled) {
      store.toggleSound();
    }
    hydrated.current = true;
  }, []);

  // Persist whenever toggles change.
  useEffect(() => {
    if (!hydrated.current) return;
    savePrefs({ musicEnabled, soundEnabled });
  }, [musicEnabled, soundEnabled]);

  // Track selection follows the screen. authReady gates startup so we don't
  // try to play music while the AuthScreen is up.
  useEffect(() => {
    if (!authReady) {
      setMusicTrack(null);
      return;
    }
    setMusicTrack(pickTrack(screen, currentGame));
  }, [screen, currentGame, authReady]);

  useEffect(() => {
    setMusicMuted(!musicEnabled);
  }, [musicEnabled]);

  useEffect(() => {
    setSfxEnabled(soundEnabled);
  }, [soundEnabled]);
}
