create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  child_name text,
  role text not null default 'parent' check (role in ('parent', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  game_id text not null check (game_id in ('garden', 'bridge', 'ecology')),
  status text not null default 'active' check (status in ('active', 'completed')),
  completed_stages integer not null default 0,
  total_mistakes integer not null default 0,
  duration_sec integer not null default 0,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table if not exists public.stage_metrics (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  game_id text not null check (game_id in ('garden', 'bridge', 'ecology')),
  stage_id text not null check (stage_id in ('engage', 'explore', 'explain', 'elaborate', 'evaluate', 'complete')),
  attempts integer not null default 0,
  mistakes integer not null default 0,
  reaction_ms integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.interaction_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  game_id text not null check (game_id in ('garden', 'bridge', 'ecology')),
  stage_id text not null check (stage_id in ('engage', 'explore', 'explain', 'elaborate', 'evaluate', 'complete')),
  event_type text not null,
  item_key text,
  is_correct boolean,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.reflection_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.game_sessions (id) on delete cascade,
  game_id text not null check (game_id in ('garden', 'bridge', 'ecology')),
  prompt text not null,
  answer text not null,
  is_correct boolean not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_game_sessions_user_id on public.game_sessions (user_id);
create index if not exists idx_stage_metrics_session_id on public.stage_metrics (session_id);
create index if not exists idx_interaction_events_session_id on public.interaction_events (session_id);
create index if not exists idx_reflection_answers_session_id on public.reflection_answers (session_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, child_name, role)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'child_name',
    case
      when new.email = 'admin@ezozaga.uz' then 'admin'
      else 'parent'
    end
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = excluded.full_name,
    child_name = excluded.child_name,
    role = excluded.role;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.game_sessions enable row level security;
alter table public.stage_metrics enable row level security;
alter table public.interaction_events enable row level security;
alter table public.reflection_answers enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "game_sessions_rw_own" on public.game_sessions;
create policy "game_sessions_rw_own"
on public.game_sessions
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "stage_metrics_rw_own_session" on public.stage_metrics;
create policy "stage_metrics_rw_own_session"
on public.stage_metrics
for all
to authenticated
using (
  exists (
    select 1 from public.game_sessions gs
    where gs.id = session_id and gs.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.game_sessions gs
    where gs.id = session_id and gs.user_id = auth.uid()
  )
);

drop policy if exists "interaction_events_rw_own_session" on public.interaction_events;
create policy "interaction_events_rw_own_session"
on public.interaction_events
for all
to authenticated
using (
  exists (
    select 1 from public.game_sessions gs
    where gs.id = session_id and gs.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.game_sessions gs
    where gs.id = session_id and gs.user_id = auth.uid()
  )
);

drop policy if exists "reflection_answers_rw_own_session" on public.reflection_answers;
create policy "reflection_answers_rw_own_session"
on public.reflection_answers
for all
to authenticated
using (
  exists (
    select 1 from public.game_sessions gs
    where gs.id = session_id and gs.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.game_sessions gs
    where gs.id = session_id and gs.user_id = auth.uid()
  )
);

create or replace view public.analytics_stage_summary as
select
  game_id,
  stage_id,
  count(*) as records_count,
  sum(attempts) as total_attempts,
  sum(mistakes) as total_mistakes,
  round(avg(reaction_ms))::int as avg_reaction_ms
from public.stage_metrics
group by game_id, stage_id;
