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
