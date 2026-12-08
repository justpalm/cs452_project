-- AI-assisted: see AI-ATTRIBUTION.md
-- Disposable local database, before real sample import. Fixtures roll back.
begin;
create function pg_temp.search_must_fail(statement text, expected text) returns void language plpgsql as $$
begin
  begin execute statement;
  exception when others then
    if sqlstate = expected then return; end if;
    raise exception 'Expected %, got %', expected, sqlstate;
  end;
  raise exception 'Expected search rejection';
end;
$$;
insert into public.publications values
 ('00000000-0000-4000-8000-000000000101','Search scripture','scripture',null,'https://example.org/scripture',null,'eng','2013','bofm','moro',7,null,now()),
 ('00000000-0000-4000-8000-000000000102','Search speech','byu_speech',null,'https://example.org/speech',null,'eng',null,null,null,null,'2025-04-15',now());
do $$
declare q extensions.vector := ('[1,' || repeat('0,',1534) || '0]')::extensions.vector;
  diagonal extensions.vector := ('[0.8,0.6,' || repeat('0,',1533) || '0]')::extensions.vector;
  ids text[];
begin
  insert into public.content_chunks values
    ('00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000101',1,3,null,null,q,repeat('a',64),1,1,1,now(),null),
    ('00000000-0000-4000-8000-000000000202','00000000-0000-4000-8000-000000000101',4,6,null,null,q,repeat('a',64),1,1,1,now(),null),
    ('00000000-0000-4000-8000-000000000203','00000000-0000-4000-8000-000000000102',1,3,null,null,diagonal,repeat('a',64),2,2,2,now(),null),
    ('00000000-0000-4000-8000-000000000204','00000000-0000-4000-8000-000000000101',7,9,null,null,q,repeat('a',64),1,1,1,now(),now()),
    ('00000000-0000-4000-8000-000000000205','00000000-0000-4000-8000-000000000101',10,12,null,null,null,repeat('a',64),1,1,1,now(),null);
  select array_agg(chunk->>'id') into ids from public.search_sample_chunks(q,1);
  if ids <> array['00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000202','00000000-0000-4000-8000-000000000203'] then
    raise exception 'Cosine ordering, stable ties or active/null filtering failed'; end if;
  if (select count(*) from public.search_sample_chunks(q,2,array['byu_speech'],1)) <> 1
    or (select chunk->>'id' from public.search_sample_chunks(q,2,array['byu_speech'],1)) <> '00000000-0000-4000-8000-000000000203'
    then raise exception 'Cross-configuration source-before-limit search failed'; end if;
  if abs((select similarity from public.search_sample_chunks(q,1,array['byu_speech'],1)) - 0.8) > 0.000001
    or (select count(*) from public.search_sample_chunks(q,1,array['scripture','byu_speech'],5,0.9)) <> 2
    or exists(select 1 from public.search_sample_chunks(q,1) where chunk ? 'embedding')
    or exists(select 1 from public.search_sample_chunks(q,1,array[]::text[])) then
    raise exception 'Cosine score, cutoff, response fields or empty-source check failed'; end if;
  perform pg_temp.search_must_fail(format('select * from public.search_sample_chunks(%L::extensions.vector,99)', q), '22023');
  perform pg_temp.search_must_fail(format('select * from public.search_sample_chunks(%L::extensions.vector,1,array[''other''])', q), '22023');
  perform pg_temp.search_must_fail(format('select * from public.search_sample_chunks(%L::extensions.vector,1,array[''scripture''],0)', q), '22023');
  perform pg_temp.search_must_fail(format('select * from public.search_sample_chunks(%L::extensions.vector,1,array[''scripture''],21)', q), '22023');
  perform pg_temp.search_must_fail(format('select * from public.search_sample_chunks(%L::extensions.vector,1,null)', q), '22023');
  perform pg_temp.search_must_fail(format('select * from public.search_sample_chunks(%L::extensions.vector,1,array[null]::text[])', q), '22023');
  perform pg_temp.search_must_fail('select * from public.search_sample_chunks(null,1)', '22023');
  perform pg_temp.search_must_fail('select * from public.search_sample_chunks(''[1,0]''::extensions.vector,1)', '22023');
  perform pg_temp.search_must_fail(format('select * from public.search_sample_chunks(%L::extensions.vector,1)', '[' || repeat('0,',1535) || '0]'), '22023');
end;
$$;
set local role anon;
select pg_temp.search_must_fail('select * from public.search_sample_chunks(null,1)', '42501');
reset role;
set local role authenticated;
select pg_temp.search_must_fail('select * from public.search_sample_chunks(null,1)', '42501');
reset role;
set local role service_role;
select 1 / ((count(*) = 3)::integer) from public.search_sample_chunks(('[1,' || repeat('0,',1534) || '0]')::extensions.vector,1);
reset role;
do $$
declare f regprocedure := 'public.search_sample_chunks(extensions.vector,integer,text[],integer,double precision)'::regprocedure;
begin
  if (select prosecdef or provolatile <> 's' from pg_proc where oid=f) then raise exception 'Search must be STABLE SECURITY INVOKER'; end if;
  if has_function_privilege('anon',f,'execute') or has_function_privilege('authenticated',f,'execute')
    or not has_function_privilege('service_role',f,'execute')
    or has_table_privilege('anon','public.content_chunks','select')
    or has_table_privilege('authenticated','public.publications','select')
    or not (select relrowsecurity from pg_class where oid='public.content_chunks'::regclass)
    then raise exception 'Search permissions/RLS changed'; end if;
end;
$$;
rollback;
