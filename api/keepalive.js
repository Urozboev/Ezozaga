// Supabase keep-alive.
// Supabase free-tier projects are paused after ~7 days without database
// activity. Vercel Cron calls this endpoint every day (see vercel.json),
// and it runs a tiny read query through PostgREST so the database stays
// awake. Only the public anon key is used; RLS still applies, so the query
// may return an empty list — it still counts as database activity.

export default async function handler(req, res) {
  // When CRON_SECRET is set in Vercel, Vercel Cron sends it as a Bearer
  // token; reject anyone else so the endpoint can't be spammed.
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ ok: false, error: 'unauthorized' });
  }

  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(500).json({ ok: false, error: 'Supabase env vars missing' });
  }

  const started = Date.now();
  try {
    const response = await fetch(`${url}/rest/v1/profiles?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    const ms = Date.now() - started;
    console.log(`[keepalive] supabase status=${response.status} ms=${ms}`);
    if (!response.ok) {
      const body = await response.text();
      return res
        .status(502)
        .json({ ok: false, status: response.status, ms, error: body.slice(0, 300) });
    }
    return res.status(200).json({ ok: true, status: response.status, ms, at: new Date().toISOString() });
  } catch (error) {
    console.error('[keepalive] failed:', error);
    return res.status(502).json({ ok: false, error: String(error) });
  }
}
