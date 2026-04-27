import { create } from 'zustand';

export type GameScreen = 'MENU' | 'GAME_SELECT' | 'GARDENER' | 'ENGINEER' | 'ECOLOGIST' | 'STATISTICS' | 'SETTINGS';
export type GameStage = 1 | 2 | 3 | 4 | 5;

interface StageStats {
  attempts: number;
  errors: number;
  reactionTimeMs: number[];
}

interface GameStats {
  stage1: StageStats;
  stage2: StageStats;
  stage3: StageStats;
  stage4: StageStats;
  stage5: StageStats;
  totalTimeSeconds: number;
}

interface GameState {
  // Navigation
  screen: GameScreen;
  setScreen: (screen: GameScreen) => void;

  // Current game
  currentGame: 'gardener' | 'engineer' | 'ecologist' | null;
  currentStage: GameStage;
  setCurrentGame: (game: 'gardener' | 'engineer' | 'ecologist' | null) => void;
  setCurrentStage: (stage: GameStage) => void;
  advanceStage: () => void;

  // Speech bubble
  botMessage: string;
  botEmotion: 'sad' | 'happy' | 'explain' | 'thinking';
  botVoiceKey: string | undefined;
  botMessageToken: number;
  showBubble: boolean;
  setBotMessage: (msg: string, emotion?: 'sad' | 'happy' | 'explain' | 'thinking', voiceKey?: string) => void;
  setShowBubble: (show: boolean) => void;

  // Statistics
  gardenerStats: GameStats;
  engineerStats: GameStats;
  ecologistStats: GameStats;
  recordAttempt: (game: 'gardener' | 'engineer' | 'ecologist', stage: GameStage, isError: boolean, reactionTime?: number) => void;
  resetStats: (game: 'gardener' | 'engineer' | 'ecologist') => void;

  // Audio
  soundEnabled: boolean;
  musicEnabled: boolean;
  toggleSound: () => void;
  toggleMusic: () => void;

  // Game progress tracking
  startTime: number;
  setStartTime: (time: number) => void;
}

function createDefaultStats(): GameStats {
  return {
    stage1: { attempts: 0, errors: 0, reactionTimeMs: [] },
    stage2: { attempts: 0, errors: 0, reactionTimeMs: [] },
    stage3: { attempts: 0, errors: 0, reactionTimeMs: [] },
    stage4: { attempts: 0, errors: 0, reactionTimeMs: [] },
    stage5: { attempts: 0, errors: 0, reactionTimeMs: [] },
    totalTimeSeconds: 0,
  };
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'MENU',
  setScreen: (screen) => set({ screen }),

  currentGame: null,
  currentStage: 1,
  setCurrentGame: (game) => set({ currentGame: game }),
  setCurrentStage: (stage) => set({ currentStage: stage }),
  advanceStage: () => {
    const { currentStage } = get();
    if (currentStage < 5) {
      set({ currentStage: (currentStage + 1) as GameStage });
    }
  },

  botMessage: '',
  botEmotion: 'happy',
  botVoiceKey: undefined,
  botMessageToken: 0,
  showBubble: false,
  setBotMessage: (msg, emotion = 'happy', voiceKey) => set((s) => ({
    botMessage: msg,
    botEmotion: emotion,
    botVoiceKey: voiceKey,
    botMessageToken: s.botMessageToken + 1,
    showBubble: true,
  })),
  setShowBubble: (show) => set({ showBubble: show }),

  gardenerStats: createDefaultStats(),
  engineerStats: createDefaultStats(),
  ecologistStats: createDefaultStats(),
  recordAttempt: (game, stage, isError, reactionTime) => {
    set((state) => {
      const statsKey = `${game}Stats` as const;
      const currentStats = state[statsKey] as GameStats;
      const stageKey = `stage${stage}` as const;
      const stageStats = currentStats[stageKey];
      return {
        [statsKey]: {
          ...currentStats,
          [stageKey]: {
            attempts: stageStats.attempts + 1,
            errors: stageStats.errors + (isError ? 1 : 0),
            reactionTimeMs: reactionTime !== undefined
              ? [...stageStats.reactionTimeMs, reactionTime]
              : stageStats.reactionTimeMs,
          },
        },
      };
    });
  },
  resetStats: (game) => {
    set(() => ({
      [`${game}Stats`]: createDefaultStats(),
    }));
  },

  soundEnabled: true,
  musicEnabled: true,
  toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
  toggleMusic: () => set((s) => ({ musicEnabled: !s.musicEnabled })),

  startTime: Date.now(),
  setStartTime: (time) => set({ startTime: time }),
}));
