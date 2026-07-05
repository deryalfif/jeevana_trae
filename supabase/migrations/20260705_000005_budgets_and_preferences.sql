create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.finance_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_start date not null,
  category text not null,
  target_amount numeric(14, 2) not null check (target_amount >= 0),
  note text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists finance_budgets_user_month_idx
  on public.finance_budgets (user_id, month_start desc);

create unique index if not exists finance_budgets_user_month_category_unique
  on public.finance_budgets (user_id, month_start, lower(category));

drop trigger if exists finance_budgets_set_updated_at on public.finance_budgets;
create trigger finance_budgets_set_updated_at
before update on public.finance_budgets
for each row execute function public.set_updated_at();

alter table public.finance_budgets enable row level security;

drop policy if exists "finance_budgets_all_own" on public.finance_budgets;
create policy "finance_budgets_all_own"
on public.finance_budgets
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create table if not exists public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (user_id, key)
);

create index if not exists user_preferences_user_idx
  on public.user_preferences (user_id);

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

drop policy if exists "user_preferences_all_own" on public.user_preferences;
create policy "user_preferences_all_own"
on public.user_preferences
for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
