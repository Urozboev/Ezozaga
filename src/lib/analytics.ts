import { supabase } from './supabase';
import type { StageId, SupabaseGameId } from './app-types';

export async function createGameSession(
  gameId: SupabaseGameId,
  userId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from('game_sessions')
    .insert({
      game_id: gameId,
      user_id: userId,
      started_at: new Date().toISOString(),
      status: 'active',
    })
    .select('id')
    .single();

  if (error) {
    console.warn('createGameSession', error.message);
    return null;
  }

  return data.id as string;
}

export async function completeGameSession(
  sessionId: string | null,
  summary: {
    completedStages: number;
    totalMistakes: number;
    durationSec: number;
  },
) {
  if (!sessionId) {
    return;
  }

  const { error } = await supabase
    .from('game_sessions')
    .update({
      completed_stages: summary.completedStages,
      total_mistakes: summary.totalMistakes,
      duration_sec: summary.durationSec,
      ended_at: new Date().toISOString(),
      status: 'completed',
    })
    .eq('id', sessionId);

  if (error) {
    console.warn('completeGameSession', error.message);
  }
}

export async function logStageMetric(input: {
  sessionId: string | null;
  gameId: SupabaseGameId;
  stageId: StageId;
  attempts: number;
  mistakes: number;
  reactionMs: number;
}) {
  if (!input.sessionId) {
    return;
  }

  const { error } = await supabase.from('stage_metrics').insert({
    session_id: input.sessionId,
    game_id: input.gameId,
    stage_id: input.stageId,
    attempts: input.attempts,
    mistakes: input.mistakes,
    reaction_ms: input.reactionMs,
  });

  if (error) {
    console.warn('logStageMetric', error.message);
  }
}

export async function logEvent(input: {
  sessionId: string | null;
  gameId: SupabaseGameId;
  stageId: StageId;
  eventType: string;
  itemKey?: string;
  isCorrect?: boolean;
  meta?: Record<string, unknown>;
}) {
  if (!input.sessionId) {
    return;
  }

  const { error } = await supabase.from('interaction_events').insert({
    session_id: input.sessionId,
    game_id: input.gameId,
    stage_id: input.stageId,
    event_type: input.eventType,
    item_key: input.itemKey ?? null,
    is_correct: input.isCorrect ?? null,
    meta: input.meta ?? {},
  });

  if (error) {
    console.warn('logEvent', error.message);
  }
}

export async function saveReflectionAnswer(input: {
  sessionId: string | null;
  gameId: SupabaseGameId;
  prompt: string;
  answer: string;
  correct: boolean;
}) {
  if (!input.sessionId) {
    return;
  }

  const { error } = await supabase.from('reflection_answers').insert({
    session_id: input.sessionId,
    game_id: input.gameId,
    prompt: input.prompt,
    answer: input.answer,
    is_correct: input.correct,
  });

  if (error) {
    console.warn('saveReflectionAnswer', error.message);
  }
}
