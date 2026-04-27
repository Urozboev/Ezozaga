import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

let cachedRootEnv: Record<string, string> | null = null;

function readRootEnv() {
  if (cachedRootEnv) {
    return cachedRootEnv;
  }

  const candidates = [path.join(process.cwd(), ".env"), path.join(process.cwd(), "..", ".env")];
  const values: Record<string, string> = {};

  for (const filePath of candidates) {
    if (!fs.existsSync(filePath)) {
      continue;
    }

    const content = fs.readFileSync(filePath, "utf8");

    for (const line of content.split(/\r?\n/)) {
      if (!line || line.trimStart().startsWith("#")) {
        continue;
      }

      const index = line.indexOf("=");
      if (index === -1) {
        continue;
      }

      const key = line.slice(0, index).trim();
      const value = line.slice(index + 1).trim();

      if (key && !(key in values)) {
        values[key] = value;
      }
    }
  }

  cachedRootEnv = values;
  return values;
}

function getEnv(name: string) {
  return process.env[name] ?? readRootEnv()[name];
}

function createAdminClient() {
  const url = getEnv("NEXT_PUBLIC_SUPABASE_URL") ?? getEnv("VITE_SUPABASE_URL");
  const serviceKey = getEnv("SUPABASE_SERVICE_ROLE_KEY");

  if (!url || !serviceKey) {
    throw new Error("Supabase admin environment variables are missing.");
  }

  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = body?.email;
    const password = body?.password;
    const adminEmail = getEnv("ADMIN_EMAIL");
    const adminPassword = getEnv("ADMIN_PASSWORD");

    if (!adminEmail || !adminPassword) {
      return NextResponse.json(
        { error: "Admin login environment variables are missing." },
        { status: 500 }
      );
    }

    if (email !== adminEmail || password !== adminPassword) {
      return NextResponse.json({ error: "Login yoki parol noto'g'ri." }, { status: 401 });
    }

    const supabase = createAdminClient();

    const [profilesResult, sessionsResult, stageResult, reflectionResult] = await Promise.all([
      supabase.from("profiles").select("id,email,full_name,child_name,role,created_at").order("created_at", { ascending: false }),
      supabase
        .from("game_sessions")
        .select("id,user_id,game_id,status,duration_sec,total_mistakes,completed_stages,started_at,ended_at")
        .order("started_at", { ascending: false }),
      supabase
        .from("stage_metrics")
        .select("game_id,stage_id,attempts,mistakes,reaction_ms,created_at")
        .order("created_at", { ascending: false }),
      supabase
        .from("reflection_answers")
        .select("game_id,prompt,answer,is_correct,created_at")
        .order("created_at", { ascending: false })
    ]);

    if (profilesResult.error || sessionsResult.error || stageResult.error || reflectionResult.error) {
      return NextResponse.json(
        {
          error:
            profilesResult.error?.message ||
            sessionsResult.error?.message ||
            stageResult.error?.message ||
            reflectionResult.error?.message
        },
        { status: 500 }
      );
    }

    const sessions = sessionsResult.data ?? [];
    const metrics = stageResult.data ?? [];
    const reflections = reflectionResult.data ?? [];
    const profiles = profilesResult.data ?? [];

    const totalSessions = sessions.length;
    const totalMistakes = sessions.reduce((sum, row) => sum + (row.total_mistakes ?? 0), 0);
    const avgDurationSec =
      totalSessions > 0
        ? Math.round(
            sessions.reduce((sum, row) => sum + (row.duration_sec ?? 0), 0) / totalSessions
          )
        : 0;

    const gameBreakdown = ["garden", "bridge", "ecology"].map((gameId) => {
      const gameSessions = sessions.filter((row) => row.game_id === gameId);
      const gameMetrics = metrics.filter((row) => row.game_id === gameId);
      const gameReflections = reflections.filter((row) => row.game_id === gameId);

      return {
        gameId,
        sessions: gameSessions.length,
        avgMistakes:
          gameSessions.length > 0
            ? Number(
                (
                  gameSessions.reduce((sum, row) => sum + (row.total_mistakes ?? 0), 0) /
                  gameSessions.length
                ).toFixed(1)
              )
            : 0,
        avgReactionMs:
          gameMetrics.length > 0
            ? Math.round(
                gameMetrics.reduce((sum, row) => sum + (row.reaction_ms ?? 0), 0) / gameMetrics.length
              )
            : 0,
        reflectionAccuracy:
          gameReflections.length > 0
            ? Math.round(
                (gameReflections.filter((row) => row.is_correct).length / gameReflections.length) * 100
              )
            : 0
      };
    });

    const stageBreakdown = metrics.reduce<Record<string, { attempts: number; mistakes: number; reactionMs: number; count: number }>>(
      (acc, row) => {
        const key = `${row.game_id}:${row.stage_id}`;
        const bucket = acc[key] ?? { attempts: 0, mistakes: 0, reactionMs: 0, count: 0 };
        bucket.attempts += row.attempts ?? 0;
        bucket.mistakes += row.mistakes ?? 0;
        bucket.reactionMs += row.reaction_ms ?? 0;
        bucket.count += 1;
        acc[key] = bucket;
        return acc;
      },
      {}
    );

    const stageRows = Object.entries(stageBreakdown).map(([key, value]) => ({
      key,
      avgReactionMs: value.count ? Math.round(value.reactionMs / value.count) : 0,
      attempts: value.attempts,
      mistakes: value.mistakes
    }));

    return NextResponse.json({
      overview: {
        avgDurationSec,
        totalMistakes,
        totalSessions,
        totalUsers: profiles.filter((profile) => profile.role !== "admin").length
      },
      users: profiles,
      sessions,
      games: gameBreakdown,
      stages: stageRows,
      reflections
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Server xatoligi yuz berdi."
      },
      { status: 500 }
    );
  }
}
