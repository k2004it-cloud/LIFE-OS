create table if not exists public.lifeos_user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.lifeos_user_data enable row level security;

drop policy if exists "Users can read their own LifeOS data" on public.lifeos_user_data;
create policy "Users can read their own LifeOS data"
  on public.lifeos_user_data
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own LifeOS data" on public.lifeos_user_data;
create policy "Users can insert their own LifeOS data"
  on public.lifeos_user_data
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own LifeOS data" on public.lifeos_user_data;
create policy "Users can update their own LifeOS data"
  on public.lifeos_user_data
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.lifeos_user_data to authenticated;

create table if not exists public.user_devices (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists user_devices_user_id_idx on public.user_devices (user_id);
alter table public.user_devices enable row level security;

create table if not exists public.push_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text not null default '',
  scheduled_for timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'sending', 'delivered', 'failed')),
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);
create index if not exists push_reminders_due_idx on public.push_reminders (scheduled_for) where status = 'pending';
create index if not exists push_reminders_user_id_idx on public.push_reminders (user_id, created_at desc);
alter table public.push_reminders enable row level security;

-- These tables are accessed only by the authenticated API using the server-side
-- service role. No direct browser table access is granted.
