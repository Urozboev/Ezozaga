import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  completeGameSession,
  createGameSession,
  logEvent,
  logStageMetric,
  saveReflectionAnswer,
} from '../lib/analytics';
import type { StageId, SupabaseGameId } from '../lib/app-types';
import type { GameStage } from '../store/gameStore';

export function stageIdFromNumber(stage: GameStage): StageId {
  if (stage === 1) {
    return 'engage';
  }

  if (stage === 2) {
    return 'explore';
  }

  if (stage === 3) {
    return 'explain';
  }

  if (stage === 4) {
    return 'elaborate';
  }

  return 'evaluate';
}

export function useGameSession(gameId: SupabaseGameId) {
  const { user } = useAuth();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!user) {
      setSessionId(null);
      return;
    }

    startedAt.current = Date.now();
    createGameSession(gameId, user.id).then(setSessionId);
  }, [gameId, user]);

  return {
    sessionId,
    async recordStage(stageId: StageId, attempts: number, mistakes: number, reactionMs: number) {
      await logStageMetric({
        attempts,
        gameId,
        mistakes,
        reactionMs,
        sessionId,
        stageId,
      });
    },
    async recordEvent(
      stageId: StageId,
      eventType: string,
      itemKey?: string,
      isCorrect?: boolean,
      meta?: Record<string, unknown>,
    ) {
      await logEvent({
        eventType,
        gameId,
        isCorrect,
        itemKey,
        meta,
        sessionId,
        stageId,
      });
    },
    async recordReflection(prompt: string, answer: string, correct: boolean) {
      await saveReflectionAnswer({
        answer,
        correct,
        gameId,
        prompt,
        sessionId,
      });
    },
    async finish(completedStages: number, totalMistakes: number) {
      const durationSec = Math.round((Date.now() - startedAt.current) / 1000);

      await completeGameSession(sessionId, {
        completedStages,
        durationSec,
        totalMistakes,
      });
    },
  };
}
