-- AI-assisted: see AI-ATTRIBUTION-GEMINI.md
-- ERD tables for user profiles, conversations, messages, and citations with owner-only RLS.

create type public.conversation_type as enum ('balanced', 'research');

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check (
    length(btrim(email)) between 3 and 320
    and email = lower(btrim(email))
  ),
  display_name text not null check (length(btrim(display_name)) between 1 and 100),
  created_at timestamptz not null default now() check (isfinite(created_at))
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 200),
  created_at timestamptz not null default now() check (isfinite(created_at)),
  conversation_type public.conversation_type not null default 'balanced'
);

create index conversations_user_id_created_at_idx
  on public.conversations (user_id, created_at desc);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (length(btrim(content)) >= 1),
  created_at timestamptz not null default now() check (isfinite(created_at)),
  message_index integer not null check (message_index >= 0),
  constraint messages_conversation_index_key unique (conversation_id, message_index)
);

create table public.citations (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  chunk_id uuid not null references public.content_chunks(id) on delete restrict,
  citation_order integer not null check (citation_order >= 1),
  constraint citations_message_order_key unique (message_id, citation_order),
  constraint citations_message_chunk_key unique (message_id, chunk_id)
);

create index citations_chunk_id_idx on public.citations (chunk_id);

create or replace function public.handle_auth_user_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  resolved_email text;
  resolved_name text;
begin
  resolved_email := nullif(btrim(new.email), '');
  if resolved_email is null then
    raise exception 'Authenticated user requires an email address';
  end if;

  if tg_op = 'INSERT' then
    resolved_name := coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(btrim(split_part(resolved_email, '@', 1)), ''),
      'User'
    );
    insert into public.users (id, email, display_name, created_at)
    values (
      new.id,
      lower(resolved_email),
      left(resolved_name, 100),
      coalesce(new.created_at, now())
    )
    on conflict (id) do nothing;
  elsif tg_op = 'UPDATE' then
    update public.users
      set email = lower(resolved_email)
      where id = new.id;
  end if;

  return new;
end;
$$;

revoke all on function public.handle_auth_user_sync() from public, anon, authenticated, service_role;

create trigger on_auth_user_inserted
  after insert on auth.users
  for each row execute function public.handle_auth_user_sync();

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_auth_user_sync();

alter table public.users enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.citations enable row level security;

revoke all on public.users, public.conversations, public.messages, public.citations
  from public, anon, authenticated, service_role;

grant select, insert, update, delete
  on public.users, public.conversations, public.messages, public.citations
  to service_role;

grant select, update (display_name) on public.users to authenticated;
grant select, insert, update (title, conversation_type), delete on public.conversations to authenticated;
grant select, insert, delete on public.messages to authenticated;
grant select, insert, delete on public.citations to authenticated;

create policy users_select_own on public.users
  for select to authenticated
  using ((select auth.uid()) = id);

create policy users_update_own on public.users
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy conversations_select_own on public.conversations
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy conversations_insert_own on public.conversations
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy conversations_update_own on public.conversations
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy conversations_delete_own on public.conversations
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy messages_select_own on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and c.user_id = (select auth.uid())
    )
  );

create policy messages_insert_own on public.messages
  for insert to authenticated
  with check (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and c.user_id = (select auth.uid())
    )
  );

create policy messages_delete_own on public.messages
  for delete to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and c.user_id = (select auth.uid())
    )
  );

create policy citations_select_own on public.citations
  for select to authenticated
  using (
    exists (
      select 1 from public.messages m
      join public.conversations c on c.id = m.conversation_id
      where m.id = message_id
        and c.user_id = (select auth.uid())
    )
  );

create policy citations_insert_own on public.citations
  for insert to authenticated
  with check (
    exists (
      select 1 from public.messages m
      join public.conversations c on c.id = m.conversation_id
      where m.id = message_id
        and c.user_id = (select auth.uid())
    )
  );

create policy citations_delete_own on public.citations
  for delete to authenticated
  using (
    exists (
      select 1 from public.messages m
      join public.conversations c on c.id = m.conversation_id
      where m.id = message_id
        and c.user_id = (select auth.uid())
    )
  );
