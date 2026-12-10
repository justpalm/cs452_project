-- AI-assisted: see AI-ATTRIBUTION.md
-- Add paragraph policy/configuration 3 without redefining existing IDs.
alter table public.content_chunks drop constraint content_chunks_chunking_version_check;
alter table public.content_chunks add constraint content_chunks_chunking_version_check check (chunking_version in (1,2,3));
alter table public.content_chunks drop constraint content_chunks_embedding_model_check;
alter table public.content_chunks add constraint content_chunks_embedding_model_check check (embedding_model in (1,2,3));
create or replace function public.search_chunks(
  query_embedding extensions.vector, query_configuration integer,
  source_types text[] default array['scripture','byu_speech','church_publication'],
  match_limit integer default 5, minimum_similarity double precision default -1
) returns table(publication jsonb, chunk jsonb, similarity double precision)
language plpgsql stable security invoker set search_path = '' as $function$
begin
  if query_embedding is null or extensions.vector_dims(query_embedding) <> 1536
    or extensions.vector_norm(query_embedding) = 0 or query_configuration is null or query_configuration not in (1,2,3)
    or source_types is null or cardinality(source_types) = 0 or array_position(source_types,null) is not null
    or not(source_types <@ array['scripture','byu_speech','church_publication']::text[])
    or match_limit is null or match_limit not between 1 and 20
    or minimum_similarity is null or minimum_similarity not between -1 and 1
  then raise exception 'Invalid search parameters' using errcode='22023'; end if;
  return query select to_jsonb(p), to_jsonb(c) - 'embedding',
    greatest(-1::double precision, least(1::double precision, 1-(c.embedding operator(extensions.<=>) query_embedding)))
  from public.content_chunks c join public.publications p on p.id=c.publication_id
  where c.retired_at is null and c.embedding is not null and c.embedding_model in (1,2,3)
    and p.publication_type=any(source_types)
    and 1-(c.embedding operator(extensions.<=>) query_embedding) >= minimum_similarity
  order by c.embedding operator(extensions.<=>) query_embedding, c.id limit match_limit;
end;
$function$;
