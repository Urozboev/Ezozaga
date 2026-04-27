import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { playBotVoice, stopBotVoice } from '../lib/audio';

// Plays the bot's current message as audio.
// Uses botMessageToken (a monotonic counter) so repeating the same text still
// re-plays, and so effect runs aren't skipped when only the token changes.
export function useBotVoice() {
  const botMessage = useGameStore((s) => s.botMessage);
  const botVoiceKey = useGameStore((s) => s.botVoiceKey);
  const token = useGameStore((s) => s.botMessageToken);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  useEffect(() => {
    if (!botMessage) return;
    void playBotVoice(botVoiceKey, botMessage, soundEnabled);
    return () => stopBotVoice();
    // token change is the canonical "new message" signal.
  }, [token, soundEnabled]);
}
