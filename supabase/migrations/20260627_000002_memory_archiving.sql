alter table public.memories
add column if not exists archived_at timestamptz;

create index if not exists memories_user_active_updated_idx
  on public.memories (user_id, updated_at desc)
  where archived_at is null;
