"use client";

import { useState, type FormEvent } from "react";
import { Dashboard } from "@/components/Dashboard";

type DashboardPayload = {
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

export function LoginGate() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch("/api/dashboard", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const raw = await response.text();
    const result = raw ? JSON.parse(raw) : null;

    if (!response.ok) {
      setError(
        (result && typeof result === "object" && "error" in result && typeof result.error === "string"
          ? result.error
          : null) ?? `Server xatoligi (${response.status}).`
      );
      setLoading(false);
      return;
    }

    if (!result) {
      setError("Server bo'sh javob qaytardi.");
      setLoading(false);
      return;
    }

    setDashboard(result as DashboardPayload);
    setLoading(false);
  }

  if (dashboard) {
    return <Dashboard data={dashboard} onLogout={() => setDashboard(null)} />;
  }

  return (
    <main className="shell">
      <section className="loginCard">
        <div className="loginHeader">
          <p className="kicker">Ezozaga Admin</p>
          <h1>Ezozaga statistikasi</h1>
          <p>
            Mobil ilovadagi sessionlar, xatolar, reaksiya va refleksiya
            natijalarini Supabase&apos;dan ko&apos;rsatadi.
          </p>
        </div>
        <form className="loginForm" onSubmit={handleLogin}>
          <label>
            <span>Email</span>
            <input
              placeholder="admin@ezozaga.uz"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label>
            <span>Parol</span>
            <input
              placeholder="Admin parol"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button disabled={loading} type="submit">
            {loading ? "Yuklanmoqda..." : "Kirish"}
          </button>
          {error ? <p className="error">{error}</p> : null}
        </form>
      </section>
    </main>
  );
}
