create extension if not exists "pgcrypto";

create type public.app_role as enum ('user', 'admin', 'super_admin');
create type public.log_source as enum ('ai', 'manual', 'imported', 'system');
create type public.finance_kind as enum ('income', 'expense');
create type public.reminder_status as enum ('pending', 'scheduled', 'completed', 'cancelled', 'failed');
create type public.ai_event_status as enum ('queued', 'processing', 'completed', 'failed');
create type public.message_role as enum ('user', 'assistant', 'system');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  full_name text,
  avatar_url text,
  focus_areas text[] not null default '{}',
  goals_summary text[] not null default '{}',
  memory_seed text,
  onboarding_step smallint not null default 0,
  onboarding_completed boolean not null default false,
  onboarding_context jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, role)
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role in ('admin', 'super_admin')
  );
$$;

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.message_role not null,
  content text not null,
  structured_payload jsonb not null default '{}'::jsonb,
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source public.log_source not null default 'ai',
  title text not null,
  category text,
  note text,
  duration_minutes integer,
  distance_km numeric(8, 2),
  happened_at timestamptz not null default timezone('utc', now()),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.finance_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  source public.log_source not null default 'ai',
  kind public.finance_kind not null,
  category text,
  description text,
  amount numeric(14, 2) not null check (amount >= 0),
  currency text not null default 'IDR',
  happened_at timestamptz not null default timezone('utc', now()),
  raw_input text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  details text,
  due_at timestamptz not null,
  recurrence_rule text,
  status public.reminder_status not null default 'pending',
  source public.log_source not null default 'ai',
  last_dispatched_at timestamptz,
  completed_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  cadence text not null default 'daily',
  target_count integer not null default 1,
  status text not null default 'active',
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.habit_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  completed_at timestamptz not null default timezone('utc', now()),
  source public.log_source not null default 'manual',
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null,
  kind text not null default 'fact',
  source public.log_source not null default 'ai',
  is_pinned boolean not null default false,
  relevance_score numeric(3, 2) not null default 0.50,
  archived_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.daily_summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  summary_date date not null,
  status public.ai_event_status not null default 'queued',
  body text,
  stats jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, summary_date)
);

create table public.ai_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  conversation_id uuid references public.conversations(id) on delete set null,
  event_type text not null,
  intent text,
  summary text,
  source public.log_source not null default 'system',
  status public.ai_event_status not null default 'queued',
  model text,
  latency_ms integer,
  input_excerpt text,
  structured_payload jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  error_message text,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  entity_type text not null,
  entity_id uuid,
  action text not null,
  change_set jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index conversations_user_created_idx on public.conversations (user_id, created_at desc);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at asc);
create index activity_logs_user_happened_idx on public.activity_logs (user_id, happened_at desc);
create index finance_entries_user_happened_idx on public.finance_entries (user_id, happened_at desc);
create index reminders_user_due_idx on public.reminders (user_id, due_at asc);
create index reminders_status_due_idx on public.reminders (status, due_at asc);
create index memories_user_created_idx on public.memories (user_id, created_at desc);
create index ai_events_user_created_idx on public.ai_events (user_id, created_at desc);
create unique index habits_user_title_active_unique
  on public.habits (user_id, lower(title))
  where archived_at is null;
create unique index habit_entries_user_habit_day_unique
  on public.habit_entries (
    user_id,
    habit_id,
    ((completed_at at time zone 'utc')::date)
  );

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger conversations_set_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();

create trigger activity_logs_set_updated_at
before update on public.activity_logs
for each row execute function public.set_updated_at();

create trigger finance_entries_set_updated_at
before update on public.finance_entries
for each row execute function public.set_updated_at();

create trigger reminders_set_updated_at
before update on public.reminders
for each row execute function public.set_updated_at();

create trigger habits_set_updated_at
before update on public.habits
for each row execute function public.set_updated_at();

create trigger memories_set_updated_at
before update on public.memories
for each row execute function public.set_updated_at();

create trigger daily_summaries_set_updated_at
before update on public.daily_summaries
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'user')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.activity_logs enable row level security;
alter table public.finance_entries enable row level security;
alter table public.reminders enable row level security;
alter table public.habits enable row level security;
alter table public.habit_entries enable row level security;
alter table public.memories enable row level security;
alter table public.daily_summaries enable row level security;
alter table public.ai_events enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles_select_own_or_admin"
on public.profiles
for select
using (auth.uid() = id or public.is_admin());

create policy "profiles_insert_own"
on public.profiles
for insert
with check (auth.uid() = id);

create policy "profiles_update_own_or_admin"
on public.profiles
for update
using (auth.uid() = id or public.is_admin())
with check (auth.uid() = id or public.is_admin());

create policy "user_roles_select_own_or_admin"
on public.user_roles
for select
using (auth.uid() = user_id or public.is_admin());

create policy "conversations_all_own_or_admin"
on public.conversations
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "messages_all_own_or_admin"
on public.messages
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "activity_logs_all_own_or_admin"
on public.activity_logs
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "finance_entries_all_own_or_admin"
on public.finance_entries
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "reminders_all_own_or_admin"
on public.reminders
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "habits_all_own_or_admin"
on public.habits
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "habit_entries_all_own_or_admin"
on public.habit_entries
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or user_id = user_id);

create policy "memories_all_own_or_admin"
on public.memories
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "daily_summaries_all_own_or_admin"
on public.daily_summaries
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "ai_events_all_own_or_admin"
on public.ai_events
for all
using (auth.uid() = user_id or public.is_admin())
with check (auth.uid() = user_id or public.is_admin());

create policy "audit_logs_select_own_or_admin"
on public.audit_logs
for select
using (auth.uid() = user_id or public.is_admin());

create policy "audit_logs_insert_own_or_admin"
on public.audit_logs
for insert
with check (
  auth.uid() = user_id
  or public.is_admin()
);
