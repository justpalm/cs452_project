-- AI-assisted: see AI-ATTRIBUTION.md
-- One scripture work/language/edition; locators belong to chunks.
-- Run in a transaction. Original migration files remain historical records.
lock table public.publications, public.content_chunks in share row exclusive mode;
create temporary table preserved_chunks on commit drop as
select id, md5((to_jsonb(c) - 'publication_id')::text) as fingerprint
from public.content_chunks c;

alter table public.content_chunks add column book text, add column chapter integer;
update public.content_chunks c set book = p.scripture_book, chapter = p.scripture_chapter_or_section
from public.publications p where p.id = c.publication_id and p.publication_type = 'scripture';
drop index public.content_chunks_active_range_key;
alter table public.publications drop constraint publication_source_fields;

-- Preserve the original acquisition metadata in the local catalog. The existing
-- English BoM contains PDF and website snapshots; do not claim a uniform edition.
create temporary table publication_map on commit drop as
select id as old_id,
  first_value(id) over (partition by scripture_type, language,
    case when scripture_type = 'bofm' then 'Retained English source snapshots' else edition end
    order by id) as work_id,
  scripture_type as collection,
  case when scripture_type = 'bofm' then 'Retained English source snapshots' else edition end as work_edition
from public.publications where publication_type = 'scripture';

update public.content_chunks c set publication_id = m.work_id
from publication_map m where c.publication_id = m.old_id;
delete from public.publications p using publication_map m
where p.id = m.old_id and m.old_id <> m.work_id;
update public.publications p set
  title = case m.collection when 'bofm' then 'Book of Mormon' when 'ot' then 'Old Testament'
    when 'nt' then 'New Testament' when 'dc-testament' then 'Doctrine and Covenants' when 'pgp' then 'Pearl of Great Price' end,
  source_url = 'https://www.churchofjesuschrist.org/study/scriptures/' || m.collection || '?lang=' || p.language,
  fetch_url = null, edition = m.work_edition
from publication_map m where p.id = m.work_id and m.old_id = m.work_id;
alter table public.publications drop column scripture_type, drop column scripture_book,
  drop column scripture_chapter_or_section;
alter table public.publications drop constraint publications_publication_type_check;
alter table public.publications add constraint publications_publication_type_check
  check (publication_type in ('scripture', 'byu_speech', 'church_publication'));
alter table public.publications add constraint publication_source_fields check (
  (publication_type = 'scripture' and nullif(btrim(edition), '') is not null and speech_date is null
    and source_url ~ '^https://www[.]churchofjesuschrist[.]org/study/scriptures/(ot|nt|bofm|dc-testament|pgp)[?]lang=[a-z-]+$')
  or (publication_type = 'byu_speech' and speech_date is not null and isfinite(speech_date))
  or publication_type = 'church_publication'
);
alter table public.content_chunks add constraint chunk_scripture_locator check (
  (book is null and chapter is null) or (book ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and chapter >= 1
    and book is not null and chapter is not null)
);
-- NULLS NOT DISTINCT also enforces uniqueness for speech/manual paragraphs.
create unique index content_chunks_active_range_key on public.content_chunks
  (publication_id, book, chapter, chunking_version, start_unit, end_unit) nulls not distinct
  where retired_at is null;
-- Collectors get an immutable parser ID; source hashes live in retained manifests.
alter table public.content_chunks drop constraint content_chunks_parser_version_check;
alter table public.content_chunks add constraint content_chunks_parser_version_check check (parser_version >= 1);

create function public.check_chunk_source() returns trigger language plpgsql
set search_path = '' as $function$
begin
  if (select publication_type = 'scripture' from public.publications where id = new.publication_id)
      is distinct from (new.book is not null and new.chapter is not null)
  then raise exception 'Chunk locator must match publication type'; end if;
  return new;
end;
$function$;
create trigger check_chunk_source before insert or update on public.content_chunks
for each row execute function public.check_chunk_source();

do $verify$
begin
  if exists(select 1 from public.content_chunks c full join preserved_chunks p using(id)
    where c.id is null or p.id is null or
      md5((to_jsonb(c) - 'publication_id' - 'book' - 'chapter')::text) <> p.fingerprint)
  then raise exception 'Migration changed a retained chunk identity, vector or provenance'; end if;
end;
$verify$;

-- Replace the sample-named endpoint; old chapter-shaped callers must not run
-- against work-level records. Historical offline tests retain old migrations.
drop function public.search_sample_chunks(extensions.vector, integer, text[], integer, double precision);
create function public.search_chunks(
  query_embedding extensions.vector, query_configuration integer,
  source_types text[] default array['scripture','byu_speech','church_publication'],
  match_limit integer default 5, minimum_similarity double precision default -1
) returns table(publication jsonb, chunk jsonb, similarity double precision)
language plpgsql stable security invoker set search_path = '' as $function$
begin
  if query_embedding is null or extensions.vector_dims(query_embedding) <> 1536
    or extensions.vector_norm(query_embedding) = 0 or query_configuration is null or query_configuration not in (1,2)
    or source_types is null or cardinality(source_types) = 0 or array_position(source_types,null) is not null
    or not(source_types <@ array['scripture','byu_speech','church_publication']::text[])
    or match_limit is null or match_limit not between 1 and 20
    or minimum_similarity is null or minimum_similarity not between -1 and 1
  then raise exception 'Invalid search parameters' using errcode='22023'; end if;
  return query select to_jsonb(p), to_jsonb(c) - 'embedding',
    greatest(-1::double precision, least(1::double precision, 1-(c.embedding operator(extensions.<=>) query_embedding)))
  from public.content_chunks c join public.publications p on p.id=c.publication_id
  where c.retired_at is null and c.embedding is not null and c.embedding_model in (1,2)
    and p.publication_type=any(source_types)
    and 1-(c.embedding operator(extensions.<=>) query_embedding) >= minimum_similarity
  order by c.embedding operator(extensions.<=>) query_embedding, c.id limit match_limit;
end;
$function$;
revoke all on function public.search_chunks(extensions.vector,integer,text[],integer,double precision) from public,anon,authenticated;
grant execute on function public.search_chunks(extensions.vector,integer,text[],integer,double precision) to service_role;

-- Server-only atomic importer. Conflicts fail; changed ranges retire old chunks,
-- never overwrite vectors or delete rows that may be cited.
create function public.import_corpus(publications jsonb, chunks jsonb) returns integer
language plpgsql security definer set search_path = '' as $function$
declare imported integer;
begin
  if jsonb_typeof(publications) is distinct from 'array' or jsonb_typeof(chunks) is distinct from 'array'
    or jsonb_array_length(publications) <> 1 or jsonb_array_length(chunks) not between 1 and 100
  then raise exception 'Expected one publication and 1-100 chunks'; end if;
  lock table public.publications, public.content_chunks in share row exclusive mode;
  insert into public.publications select * from jsonb_populate_recordset(null::public.publications, publications)
  on conflict(id) do nothing;
  if exists(select 1 from jsonb_populate_recordset(null::public.publications, publications) incoming
    join public.publications existing using(id) where to_jsonb(incoming) <> to_jsonb(existing))
  then raise exception 'Publication metadata conflicts'; end if;
  if exists(select 1 from jsonb_populate_recordset(null::public.content_chunks,chunks) incoming
    where incoming.embedding is null or incoming.retired_at is not null or
      incoming.publication_id <> (publications->0->>'id')::uuid)
  then raise exception 'Incomplete or unrelated chunk batch'; end if;
  if exists(select 1 from jsonb_populate_recordset(null::public.content_chunks,chunks) incoming
    where incoming.book is distinct from (chunks->0->>'book') or incoming.chapter is distinct from (chunks->0->>'chapter')::integer)
  then raise exception 'Import one complete source page at a time'; end if;
  if exists(select 1 from jsonb_populate_recordset(null::public.content_chunks,chunks) incoming
    join public.content_chunks existing using(id) where to_jsonb(incoming) <> to_jsonb(existing))
  then raise exception 'Chunk ID conflicts; existing vectors are immutable'; end if;
  update public.content_chunks existing set retired_at = greatest(now(), existing.created_at)
  from jsonb_populate_recordset(null::public.content_chunks,chunks) incoming
  where existing.publication_id=incoming.publication_id and existing.book is not distinct from incoming.book
    and existing.chapter is not distinct from incoming.chapter and existing.retired_at is null
    and not exists(select 1 from jsonb_populate_recordset(null::public.content_chunks,chunks) keep where keep.id=existing.id);
  insert into public.content_chunks select * from jsonb_populate_recordset(null::public.content_chunks,chunks)
  on conflict(id) do nothing;
  get diagnostics imported = row_count;
  return imported;
end;
$function$;
revoke all on function public.import_corpus(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.import_corpus(jsonb,jsonb) to service_role;
