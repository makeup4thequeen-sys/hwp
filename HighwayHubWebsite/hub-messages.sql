-- Highway Hub private direct messages.
-- Applied to the connected Supabase project. Keep this file with the website
-- so the schema and access model remain documented and reproducible.

create table if not exists public.hub_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint hub_messages_no_self_message check (sender_id <> recipient_id)
);

create index if not exists hub_messages_sender_created_idx
  on public.hub_messages (sender_id, created_at desc);
create index if not exists hub_messages_recipient_created_idx
  on public.hub_messages (recipient_id, created_at desc);

alter table public.hub_messages enable row level security;

drop policy if exists "Friends can read their direct messages" on public.hub_messages;
create policy "Friends can read their direct messages"
on public.hub_messages for select to authenticated
using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "Friends can send direct messages" on public.hub_messages;
create policy "Friends can send direct messages"
on public.hub_messages for insert to authenticated
with check (
  auth.uid() = sender_id
  and read_at is null
  and exists (
    select 1 from public.hub_friend_requests f
    where f.status = 'accepted'
      and (
        (f.sender_id = auth.uid() and f.recipient_id = hub_messages.recipient_id)
        or
        (f.recipient_id = auth.uid() and f.sender_id = hub_messages.recipient_id)
      )
  )
);

drop policy if exists "Recipients can mark messages read" on public.hub_messages;
create policy "Recipients can mark messages read"
on public.hub_messages for update to authenticated
using (auth.uid() = recipient_id and read_at is null)
with check (auth.uid() = recipient_id and read_at is not null);

grant select, insert on public.hub_messages to authenticated;
revoke update on public.hub_messages from authenticated;
grant update (read_at) on public.hub_messages to authenticated;

do $
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'hub_messages'
  ) then
    alter publication supabase_realtime add table public.hub_messages;
  end if;
end $;
