create table if not exists public.game_cloud_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null check (char_length(game_id) between 1 and 100),
  save_slot text not null default 'default' check (char_length(save_slot) between 1 and 80),
  save_data jsonb not null default '{}'::jsonb,
  revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, game_id, save_slot)
);
alter table public.game_cloud_saves enable row level security;
grant select, insert, update, delete on public.game_cloud_saves to authenticated;
create policy "Users can read their own game saves" on public.game_cloud_saves
for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can create their own game saves" on public.game_cloud_saves
for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users can update their own game saves" on public.game_cloud_saves
for update to authenticated using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
create policy "Users can delete their own game saves" on public.game_cloud_saves
for delete to authenticated using ((select auth.uid()) = user_id);
