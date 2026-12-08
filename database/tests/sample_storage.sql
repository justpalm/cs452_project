-- AI-assisted: see AI-ATTRIBUTION.md
-- Run as administrator after both migrations. Everything rolls back.
begin;
create function pg_temp.must_fail(statement text, expected_state text) returns void
language plpgsql as $$
begin
  begin
    execute statement;
  exception when others then
    if sqlstate = expected_state then return; end if;
    raise exception 'Expected %, got %', expected_state, sqlstate;
  end;
  raise exception 'Statement unexpectedly succeeded: %', statement;
end;
$$;

insert into public.publications values
  ('00000000-0000-4000-8000-000000000001','Storage test','scripture',null,
   'https://example.org/test',null,'en','2013','Book of Mormon','Moroni',7,null,now());
insert into public.content_chunks values
  ('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001',1,3,
   null,null,('[' || '1,' || repeat('0,',1534) || '0]')::extensions.vector,
   repeat('a',64),1,1,1,now(),null);

select pg_temp.must_fail($q$insert into public.content_chunks select * from public.content_chunks where id='00000000-0000-4000-8000-000000000002'$q$, '23505');
select pg_temp.must_fail($q$update public.content_chunks set start_unit=0 where id='00000000-0000-4000-8000-000000000002'$q$, '23514');
select pg_temp.must_fail($q$update public.content_chunks set end_unit=0 where id='00000000-0000-4000-8000-000000000002'$q$, '23514');
select pg_temp.must_fail($q$update public.content_chunks set publication_id='00000000-0000-4000-8000-000000000099' where id='00000000-0000-4000-8000-000000000002'$q$, '23503');
select pg_temp.must_fail($q$delete from public.publications where id='00000000-0000-4000-8000-000000000001'$q$, '23503');
select pg_temp.must_fail($q$update public.content_chunks set content_hash='bad' where id='00000000-0000-4000-8000-000000000002'$q$, '23514');
select pg_temp.must_fail($q$update public.content_chunks set parser_version=99 where id='00000000-0000-4000-8000-000000000002'$q$, '23514');
select pg_temp.must_fail($q$update public.content_chunks set chunking_version=0 where id='00000000-0000-4000-8000-000000000002'$q$, '23514');
select pg_temp.must_fail($q$update public.content_chunks set embedding_model=99 where id='00000000-0000-4000-8000-000000000002'$q$, '23514');
select pg_temp.must_fail($q$update public.content_chunks set embedding='[1,2,3]' where id='00000000-0000-4000-8000-000000000002'$q$, '22000');
select pg_temp.must_fail($q$update public.content_chunks set embedding=('[' || repeat('0,',1535) || '0]')::extensions.vector where id='00000000-0000-4000-8000-000000000002'$q$, '23514');
select pg_temp.must_fail($q$update public.content_chunks set embedding=('[' || 'NaN,' || repeat('0,',1534) || '0]')::extensions.vector where id='00000000-0000-4000-8000-000000000002'$q$, '22000');
select pg_temp.must_fail($q$update public.content_chunks set retired_at=created_at-interval '1 day' where id='00000000-0000-4000-8000-000000000002'$q$, '23514');
select pg_temp.must_fail($q$update public.publications set edition=null where id='00000000-0000-4000-8000-000000000001'$q$, '23514');
select pg_temp.must_fail($q$update public.publications set publication_type='conference' where id='00000000-0000-4000-8000-000000000001'$q$, '23514');
select pg_temp.must_fail($q$update public.publications set publication_type='byu_speech',speech_date='2025-04-15' where id='00000000-0000-4000-8000-000000000001'$q$, '23514');
select pg_temp.must_fail($q$update public.publications set created_at='infinity' where id='00000000-0000-4000-8000-000000000001'$q$, '23514');
select pg_temp.must_fail($q$insert into public.content_chunks select '00000000-0000-4000-8000-000000000003',publication_id,start_unit,end_unit,start_anchor,end_anchor,embedding,content_hash,parser_version,chunking_version,embedding_model,created_at,retired_at from public.content_chunks where id='00000000-0000-4000-8000-000000000002'$q$, '23505');
-- Retired rows may share ranges; old IDs survive, with no cascade delete.
insert into public.content_chunks select '00000000-0000-4000-8000-000000000004',publication_id,start_unit,end_unit,start_anchor,end_anchor,embedding,content_hash,parser_version,chunking_version,embedding_model,created_at,created_at from public.content_chunks where id='00000000-0000-4000-8000-000000000002';

do $$
declare role_name text; table_name text; operation text;
begin
  foreach role_name in array array['anon','authenticated'] loop
    foreach table_name in array array['publications','content_chunks'] loop
      foreach operation in array array['select','insert','update','delete','truncate','references','trigger'] loop
        if has_table_privilege(role_name, 'public.' || table_name, operation) then
          raise exception 'Unexpected browser grant: % % %', role_name, table_name, operation;
        end if;
      end loop;
      if not (select relrowsecurity from pg_class where oid=('public.' || table_name)::regclass) then
        raise exception 'RLS disabled';
      end if;
    end loop;
  end loop;
  if not has_table_privilege('service_role','public.content_chunks','insert')
    or not has_table_privilege('service_role','public.content_chunks','select')
    or has_table_privilege('service_role','public.content_chunks','update')
    or has_table_privilege('service_role','public.content_chunks','delete') then
    raise exception 'Incorrect administrative grants';
  end if;
end;
$$;

set local role anon;
do $$ begin
  begin perform 1 from public.publications; raise exception 'anon read succeeded';
  exception when insufficient_privilege then null; end;
  begin insert into public.content_chunks(id) values (gen_random_uuid()); raise exception 'anon write succeeded';
  exception when insufficient_privilege then null; end;
end; $$;
reset role;
set local role authenticated;
do $$ begin
  begin perform 1 from public.content_chunks; raise exception 'authenticated read succeeded';
  exception when insufficient_privilege then null; end;
  begin insert into public.publications(id) values (gen_random_uuid()); raise exception 'authenticated write succeeded';
  exception when insufficient_privilege then null; end;
end; $$;
reset role;

-- Defense in depth: even an accidental future SELECT grant exposes no rows.
grant select on public.publications, public.content_chunks to anon, authenticated;
set local role anon;
do $$ begin
  if exists(select 1 from public.publications) or exists(select 1 from public.content_chunks) then raise exception 'anon RLS leak'; end if;
end; $$;
reset role;
set local role authenticated;
do $$ begin
  if exists(select 1 from public.publications) or exists(select 1 from public.content_chunks) then raise exception 'authenticated RLS leak'; end if;
end; $$;
reset role;
rollback;
select 'sample_storage_constraints_and_permissions_passed' as result;
