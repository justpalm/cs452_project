-- Add entry-oriented Study Resources processing while retaining the legacy
-- version during the additive import and verification window.
alter table public.content_chunks drop constraint content_chunks_chunking_version_check;
alter table public.content_chunks add constraint content_chunks_chunking_version_check
  check (chunking_version in (1,2,3,4,5,6,7));
alter table public.content_chunks drop constraint content_chunks_embedding_model_check;
alter table public.content_chunks add constraint content_chunks_embedding_model_check
  check (embedding_model in (1,2,3,4,5,6,7));

create or replace function public.check_chunk_source() returns trigger language plpgsql
set search_path = '' as $function$
declare source_type text; source_url text;
begin
  select p.publication_type,p.source_url into source_type,source_url
  from public.publications p where p.id=new.publication_id;
  if source_type='scripture' then
    if new.book is null or new.chapter is null then raise exception 'Scripture locator required'; end if;
  elsif source_type='church_publication' and source_url='https://www.churchofjesuschrist.org/study/scriptures/study-helps?lang=eng' then
    if new.book is null or new.chapter is null or new.parser_version<>9
      or not ((new.chunking_version=6 and new.embedding_model=6)
        or (new.chunking_version=7 and new.embedding_model=7))
    then raise exception 'Registered Study Resources locator and processing required'; end if;
  elsif new.book is not null or new.chapter is not null then
    raise exception 'Chunk locator must match publication type';
  end if;
  return new;
end;
$function$;

create or replace function public.search_chunks(
  query_embedding extensions.vector, query_configuration integer,
  source_types text[], match_limit integer, minimum_similarity double precision,
  publication_urls text[]
) returns table(publication jsonb, chunk jsonb, similarity double precision)
language plpgsql stable security invoker set search_path = '' as $function$
begin
  if query_embedding is null or extensions.vector_dims(query_embedding) <> 1536
    or extensions.vector_norm(query_embedding) = 0 or query_configuration is null or query_configuration not in (1,2,3,4,5,6)
    or source_types is null or cardinality(source_types) = 0 or array_position(source_types,null) is not null
    or not(source_types <@ array['scripture','byu_speech','church_publication']::text[])
    or match_limit is null or match_limit not between 1 and 20
    or minimum_similarity is null or minimum_similarity not between -1 and 1
    or (publication_urls is not null and (cardinality(publication_urls) not between 1 and 7
      or array_position(publication_urls,null) is not null or array_position(publication_urls,'') is not null))
  then raise exception 'Invalid search parameters' using errcode='22023'; end if;
  return query select to_jsonb(p), to_jsonb(c) - 'embedding',
    greatest(-1::double precision, least(1::double precision, 1-(c.embedding operator(extensions.<=>) query_embedding)))
  from public.content_chunks c join public.publications p on p.id=c.publication_id
  where c.retired_at is null and c.embedding is not null and c.embedding_model in (1,2,3,4,5,6,7)
    and p.publication_type=any(source_types)
    and (publication_urls is null or p.source_url=any(publication_urls))
    and 1-(c.embedding operator(extensions.<=>) query_embedding) >= minimum_similarity
  order by c.embedding operator(extensions.<=>) query_embedding, c.id limit match_limit;
end;
$function$;
revoke all on function public.search_chunks(extensions.vector,integer,text[],integer,double precision,text[]) from public,anon,authenticated;
grant execute on function public.search_chunks(extensions.vector,integer,text[],integer,double precision,text[]) to service_role;
alter function public.search_chunks(
  extensions.vector,
  integer,
  text[],
  integer,
  double precision,
  text[]
) set statement_timeout = '20s';
