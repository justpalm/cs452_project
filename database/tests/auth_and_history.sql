-- AI-assisted: see AI-ATTRIBUTION-GEMINI.md
-- Run as administrator after 20261210010000_auth_and_history.sql. Everything rolls back.
begin;

create function pg_temp.must_fail(statement text, expected_state text) returns void
language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate = expected_state then return; end if;
    raise exception 'Expected %, got % (%)', expected_state, sqlstate, sqlerrm;
  end;
  raise exception 'Statement unexpectedly succeeded: %', statement;
end;
$$;

-- Seed one publication + two chunks (using current work-level schema).
insert into public.publications (id, title, publication_type, author, source_url, fetch_url, language, edition, speech_date, created_at)
values (
  '00000000-0000-4000-8000-000000000101',
  'Book of Mormon',
  'scripture',
  null,
  'https://www.churchofjesuschrist.org/study/scriptures/bofm?lang=en',
  null,
  'en',
  'Retained English source snapshots',
  null,
  now()
);

insert into public.content_chunks (
  id, publication_id, start_unit, end_unit, start_anchor, end_anchor,
  book, chapter, embedding, content_hash, parser_version, chunking_version, embedding_model, created_at, retired_at
) values (
  '00000000-0000-4000-8000-000000000201',
  '00000000-0000-4000-8000-000000000101',
  1, 3, null, null, 'moro', 7,
  ('[' || '1,' || repeat('0,', 1534) || '0]')::extensions.vector,
  repeat('a', 64), 1, 1, 1, now(), null
), (
  '00000000-0000-4000-8000-000000000202',
  '00000000-0000-4000-8000-000000000101',
  4, 6, null, null, 'moro', 7,
  ('[' || '0,1,' || repeat('0,', 1533) || '0]')::extensions.vector,
  repeat('b', 64), 1, 1, 1, now(), null
);

-- 1. Auth sync trigger tests (with display_name, fallback display_name, email update, no display_name clobber).
insert into auth.users (id, email, raw_user_meta_data, created_at)
values
  ('10000000-0000-4000-8000-000000000001', 'Alice@Example.com', '{"display_name":"  Alice  "}'::jsonb, now()),
  ('10000000-0000-4000-8000-000000000002', 'bob@example.com', '{}'::jsonb, now());

do $$ begin
  if (select display_name || '|' || email from public.users where id = '10000000-0000-4000-8000-000000000001')
     is distinct from 'Alice|alice@example.com' then
    raise exception 'Auth user insert sync failed for Alice';
  end if;
  if (select display_name from public.users where id = '10000000-0000-4000-8000-000000000002')
     is distinct from 'bob' then
    raise exception 'Auth user fallback display_name failed for Bob';
  end if;
end $$;

update public.users set display_name = 'Alice Updated' where id = '10000000-0000-4000-8000-000000000001';
update auth.users set raw_user_meta_data = '{"display_name":"Clobber"}'::jsonb where id = '10000000-0000-4000-8000-000000000001';
update auth.users set email = 'Alice.New@Example.com' where id = '10000000-0000-4000-8000-000000000001';

do $$ begin
  if (select display_name || '|' || email from public.users where id = '10000000-0000-4000-8000-000000000001')
     is distinct from 'Alice Updated|alice.new@example.com' then
    raise exception 'Email update or display_name preservation failed';
  end if;
end $$;

-- 2. Constraint tests.
select pg_temp.must_fail($q$insert into public.users (id, email, display_name) values ('10000000-0000-4000-8000-000000000002', 'bob2@example.com', '')$q$, '23514');
select pg_temp.must_fail($q$insert into public.users (id, email, display_name) values ('10000000-0000-4000-8000-000000000002', 'bob@example.com', 'Bob Dup')$q$, '23505');
select pg_temp.must_fail($q$insert into public.conversations (user_id, title) values ('10000000-0000-4000-8000-000000000001', '   ')$q$, '23514');
select pg_temp.must_fail($q$insert into public.conversations (user_id, title, conversation_type) values ('10000000-0000-4000-8000-000000000001', 'Bad type', 'invalid')$q$, '22P02');

insert into public.conversations (id, user_id, title, conversation_type)
values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Charity study', 'balanced');

insert into public.messages (id, conversation_id, role, content, message_index)
values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'user', 'What is charity?', 0),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 'assistant', 'Pure love of Christ.', 1);

select pg_temp.must_fail($q$insert into public.messages (conversation_id, role, content, message_index) values ('20000000-0000-4000-8000-000000000001', 'system', 'Bad role', 2)$q$, '23514');
select pg_temp.must_fail($q$insert into public.messages (conversation_id, role, content, message_index) values ('20000000-0000-4000-8000-000000000001', 'user', '   ', 2)$q$, '23514');
select pg_temp.must_fail($q$insert into public.messages (conversation_id, role, content, message_index) values ('20000000-0000-4000-8000-000000000001', 'user', 'Neg index', -1)$q$, '23514');
select pg_temp.must_fail($q$insert into public.messages (conversation_id, role, content, message_index) values ('20000000-0000-4000-8000-000000000001', 'user', 'Dup index', 0)$q$, '23505');

insert into public.citations (id, message_id, chunk_id, citation_order)
values ('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000201', 1);

select pg_temp.must_fail($q$insert into public.citations (message_id, chunk_id, citation_order) values ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000202', 0)$q$, '23514');
select pg_temp.must_fail($q$insert into public.citations (message_id, chunk_id, citation_order) values ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000202', 1)$q$, '23505');
select pg_temp.must_fail($q$insert into public.citations (message_id, chunk_id, citation_order) values ('30000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000201', 2)$q$, '23505');

-- 3. ON DELETE RESTRICT on citations.chunk_id -> content_chunks, ON DELETE CASCADE on conversations -> messages -> citations.
select pg_temp.must_fail($q$delete from public.content_chunks where id = '00000000-0000-4000-8000-000000000201'$q$, '23503');

delete from public.conversations where id = '20000000-0000-4000-8000-000000000001';
do $$ begin
  if exists (select 1 from public.messages where conversation_id = '20000000-0000-4000-8000-000000000001')
     or exists (select 1 from public.citations where id = '40000000-0000-4000-8000-000000000001') then
    raise exception 'Cascade delete failed for conversation -> messages -> citations';
  end if;
  if not exists (select 1 from public.content_chunks where id = '00000000-0000-4000-8000-000000000201') then
    raise exception 'Referenced chunk unexpectedly deleted';
  end if;
end $$;

-- 4. Privilege and RLS isolation tests.
do $$
declare table_name text; op text;
begin
  foreach table_name in array array['users','conversations','messages','citations'] loop
    if not (select relrowsecurity from pg_class where oid = ('public.' || table_name)::regclass) then
      raise exception 'RLS disabled on %', table_name;
    end if;
    foreach op in array array['select','insert','update','delete'] loop
      if has_table_privilege('anon', 'public.' || table_name, op) then
        raise exception 'Unexpected anon privilege % on %', op, table_name;
      end if;
    end loop;
  end loop;
end $$;

-- Recreate Alice conversation for authenticated RLS tests.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

insert into public.conversations (id, user_id, title)
values ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Alice thread');

insert into public.messages (id, conversation_id, role, content, message_index)
values ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002', 'assistant', 'Grounded reply', 0);

insert into public.citations (id, message_id, chunk_id, citation_order)
values ('40000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000201', 1);

-- Alice can rename her own conversation and update her own display_name.
update public.conversations set title = 'Alice renamed' where id = '20000000-0000-4000-8000-000000000002';
update public.users set display_name = 'Alice Self' where id = '10000000-0000-4000-8000-000000000001';

-- Alice cannot read publications/content_chunks directly or spoof Bob's conversation.
select pg_temp.must_fail($q$select 1 from public.content_chunks$q$, '42501');
select pg_temp.must_fail($q$insert into public.conversations (user_id, title) values ('10000000-0000-4000-8000-000000000002', 'Spoof')$q$, '42501');
select pg_temp.must_fail($q$update public.users set email = 'hacked@example.com' where id = '10000000-0000-4000-8000-000000000001'$q$, '42501');

-- Switch to Bob: Bob sees 0 rows of Alice's data and cannot mutate Alice's data.
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);

do $$ begin
  if (select count(*) from public.users) <> 1
     or exists (select 1 from public.users where id = '10000000-0000-4000-8000-000000000001')
     or exists (select 1 from public.conversations)
     or exists (select 1 from public.messages)
     or exists (select 1 from public.citations) then
    raise exception 'Owner-only RLS leaked Alice data to Bob';
  end if;
end $$;

update public.conversations set title = 'Hijacked' where id = '20000000-0000-4000-8000-000000000002';
delete from public.conversations where id = '20000000-0000-4000-8000-000000000002';

select pg_temp.must_fail($q$insert into public.messages (conversation_id, role, content, message_index) values ('20000000-0000-4000-8000-000000000002', 'user', 'Inject', 1)$q$, '42501');
select pg_temp.must_fail($q$insert into public.citations (message_id, chunk_id, citation_order) values ('30000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000202', 2)$q$, '42501');

-- Switch back to Alice and verify title is intact, then delete works via cascade.
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
do $$ begin
  if (select title from public.conversations where id = '20000000-0000-4000-8000-000000000002') is distinct from 'Alice renamed' then
    raise exception 'Bob unexpectedly modified Alice conversation';
  end if;
end $$;

delete from public.conversations where id = '20000000-0000-4000-8000-000000000002';
do $$ begin
  if exists (select 1 from public.conversations where id = '20000000-0000-4000-8000-000000000002')
     or exists (select 1 from public.messages where conversation_id = '20000000-0000-4000-8000-000000000002')
     or exists (select 1 from public.citations where id = '40000000-0000-4000-8000-000000000002') then
    raise exception 'Alice owner delete cascade failed';
  end if;
end $$;

reset role;

-- Defense in depth for anon even with temporary SELECT grant.
grant select on public.users, public.conversations, public.messages, public.citations to anon;
set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$ begin
  if exists (select 1 from public.users)
     or exists (select 1 from public.conversations)
     or exists (select 1 from public.messages)
     or exists (select 1 from public.citations) then
    raise exception 'anon RLS leak';
  end if;
end $$;
reset role;

rollback;
select 'auth_and_history_rls_and_constraints_passed' as result;
