import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

type Summary = {
  sessions: number;
  mistakes: number;
  avgSeconds: number;
};

export default function DashboardStats() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary>({
    sessions: 0,
    mistakes: 0,
    avgSeconds: 0,
  });

  useEffect(() => {
    if (!user) {
      return;
    }

    supabase
      .from('game_sessions')
      .select('duration_sec,total_mistakes', { count: 'exact' })
      .eq('user_id', user.id)
      .eq('status', 'completed')
      .then(({ data, count }) => {
        const totalMistakes =
          data?.reduce((sum, row) => sum + (row.total_mistakes ?? 0), 0) ?? 0;
        const totalDuration =
          data?.reduce((sum, row) => sum + (row.duration_sec ?? 0), 0) ?? 0;

        setSummary({
          avgSeconds: count ? Math.round(totalDuration / count) : 0,
          mistakes: totalMistakes,
          sessions: count ?? 0,
        });
      });
  }, [user]);

  return (
    <div className="grid w-full max-w-sm grid-cols-3 gap-3">
      <StatBox label="O'yinlar" value={String(summary.sessions)} />
      <StatBox label="Xatolar" value={String(summary.mistakes)} />
      <StatBox label="O'rtacha vaqt" value={`${summary.avgSeconds}s`} />
    </div>
  );
}

function StatBox(props: { label: string; value: string }) {
  return (
    <div className="game-panel rounded-3xl p-3 text-left">
      <p className="font-heading text-2xl text-slate-800">{props.value}</p>
      <p className="text-xs font-bold text-slate-500">{props.label}</p>
    </div>
  );
}
