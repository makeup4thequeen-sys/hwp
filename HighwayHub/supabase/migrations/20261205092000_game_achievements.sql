create table public.game_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  game_id text not null check (char_length(game_id) between 1 and 100),
  achievement_id text not null check (char_length(achievement_id) between 1 and 100),
  unlocked_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  constraint game_achievements_user_game_achievement_key unique (user_id, game_id, achievement_id)
);
alter table public.game_achievements enable row level security;
grant select, insert on table public.game_achievements to authenticated;
create policy "Users can read their own game achievements" on public.game_achievements
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users can unlock their own game achievements" on public.game_achievements
  for insert to authenticated with check ((select auth.uid()) = user_id);
