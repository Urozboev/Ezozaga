"use client";

type DashboardProps = {
  data: {
    overview: {
      totalUsers: number;
      totalSessions: number;
      totalMistakes: number;
      avgDurationSec: number;
    };
    games: Array<{
      gameId: string;
      sessions: number;
      avgMistakes: number;
      avgReactionMs: number;
      reflectionAccuracy: number;
    }>;
    stages: Array<{
      key: string;
      attempts: number;
      mistakes: number;
      avgReactionMs: number;
    }>;
    users: Array<{
      id: string;
      email: string;
      full_name: string | null;
      child_name: string | null;
      role: string;
      created_at: string;
    }>;
    sessions: Array<{
      id: string;
      user_id: string;
      game_id: string;
      status: string;
      duration_sec: number | null;
      total_mistakes: number | null;
      started_at: string;
      ended_at: string | null;
    }>;
    reflections: Array<{
      game_id: string;
      prompt: string;
      answer: string;
      is_correct: boolean;
      created_at: string;
    }>;
  };
  onLogout: () => void;
};

const GAME_LABELS: Record<string, string> = {
  bridge: "Smart-Muhandis",
  ecology: "Smart-Ekolog",
  garden: "Aqlli bog'bon"
};

export function Dashboard({ data, onLogout }: DashboardProps) {
  return (
    <main className="dashboardShell">
      <header className="topbar">
        <div>
          <p className="kicker">Analytics</p>
          <h1>Ezozaga admin panel</h1>
        </div>
        <button className="secondary" onClick={onLogout} type="button">
          Chiqish
        </button>
      </header>

      <section className="statGrid">
        <StatCard label="Foydalanuvchilar" value={String(data.overview.totalUsers)} />
        <StatCard label="Sessionlar" value={String(data.overview.totalSessions)} />
        <StatCard label="Jami xatolar" value={String(data.overview.totalMistakes)} />
        <StatCard label="O&apos;rtacha vaqt" value={`${data.overview.avgDurationSec}s`} />
      </section>

      <section className="panel">
        <div className="panelHead">
          <h2>O&apos;yinlar bo&apos;yicha natija</h2>
          <p>Dissertatsiya statistikasi uchun asosiy kesim</p>
        </div>
        <div className="gameGrid">
          {data.games.map((game) => (
            <article className="gameCard" key={game.gameId}>
              <h3>{GAME_LABELS[game.gameId] ?? game.gameId}</h3>
              <p>Session: {game.sessions}</p>
              <p>O&apos;rtacha xato: {game.avgMistakes}</p>
              <p>O&apos;rtacha reaksiya: {game.avgReactionMs} ms</p>
              <p>Refleksiya aniqligi: {game.reflectionAccuracy}%</p>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panelHead">
          <h2>Bosqichlar kesimi</h2>
          <p>Qaysi stage ko&apos;proq xato yoki vaqt talab qilganini ko&apos;rsatadi</p>
        </div>
        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Stage</th>
                <th>Urinish</th>
                <th>Xato</th>
                <th>O&apos;rtacha reaksiya</th>
              </tr>
            </thead>
            <tbody>
              {data.stages.map((stage) => (
                <tr key={stage.key}>
                  <td>{stage.key}</td>
                  <td>{stage.attempts}</td>
                  <td>{stage.mistakes}</td>
                  <td>{stage.avgReactionMs} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="split">
        <div className="panel">
          <div className="panelHead">
            <h2>Foydalanuvchilar</h2>
            <p>Ro&apos;yxatdan o&apos;tgan ota-ona va bolalar profili</p>
          </div>
          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Ota-ona</th>
                  <th>Bola</th>
                  <th>Rol</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.email}</td>
                    <td>{user.full_name ?? "-"}</td>
                    <td>{user.child_name ?? "-"}</td>
                    <td>{user.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panelHead">
            <h2>Refleksiya natijalari</h2>
            <p>Bolalarning yakuniy xulosalari</p>
          </div>
          <div className="reflectionList">
            {data.reflections.slice(0, 12).map((item, index) => (
              <article className="reflectionItem" key={`${item.created_at}-${index}`}>
                <strong>{GAME_LABELS[item.game_id] ?? item.game_id}</strong>
                <p>{item.prompt}</p>
                <span>
                  Javob: {item.answer} | Holat: {item.is_correct ? "To&apos;g&apos;ri" : "Noto&apos;g&apos;ri"}
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panelHead">
          <h2>So&apos;nggi sessionlar</h2>
          <p>Har bir o&apos;yin bajarilish vaqti va xatolari</p>
        </div>
        <div className="tableWrap">
          <table>
            <thead>
              <tr>
                <th>Session</th>
                <th>O&apos;yin</th>
                <th>Status</th>
                <th>Vaqt</th>
                <th>Xato</th>
              </tr>
            </thead>
            <tbody>
              {data.sessions.slice(0, 20).map((session) => (
                <tr key={session.id}>
                  <td>{session.id.slice(0, 8)}</td>
                  <td>{GAME_LABELS[session.game_id] ?? session.game_id}</td>
                  <td>{session.status}</td>
                  <td>{session.duration_sec ?? 0}s</td>
                  <td>{session.total_mistakes ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function StatCard(props: { label: string; value: string }) {
  return (
    <article className="statCard">
      <span>{props.label}</span>
      <strong>{props.value}</strong>
    </article>
  );
}
