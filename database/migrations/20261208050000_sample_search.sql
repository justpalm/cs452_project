-- AI-assisted: see AI-ATTRIBUTION.md
-- Exact scan for the existing small corpus. No table, row or index changes.
create function public.search_sample_chunks(
  query_embedding extensions.vector,
  query_configuration integer,
  source_types text[] default array['scripture', 'byu_speech'],
  match_limit integer default 5,
  minimum_similarity double precision default -1
) returns table(publication jsonb, chunk jsonb, similarity double precision)
language plpgsql stable security invoker
set search_path = ''
as $function$
begin
  if query_embedding is null or extensions.vector_dims(query_embedding) <> 1536
    or extensions.vector_norm(query_embedding) = 0
    or query_configuration is null or query_configuration not in (1, 2)
    or source_types is null or array_position(source_types, null) is not null
    or not (source_types <@ array['scripture', 'byu_speech']::text[])
    or match_limit is null or match_limit not between 1 and 20
    or minimum_similarity is null or minimum_similarity not between -1 and 1
  then raise exception 'Invalid sample search parameters' using errcode = '22023'; end if;

  -- Registry IDs 1/2 both mean OpenAI text-embedding-3-small, 1536, float,
  -- revision null. Any future compatible set requires a reviewed migration.
  return query
  select to_jsonb(p), to_jsonb(c) - 'embedding',
    greatest(-1::double precision, least(1::double precision,
      1 - (c.embedding operator(extensions.<=>) query_embedding))) as score
  from public.content_chunks c
  join public.publications p on p.id = c.publication_id
  where c.retired_at is null and c.embedding is not null
    and c.embedding_model in (1, 2)
    and p.publication_type = any(source_types)
    and 1 - (c.embedding operator(extensions.<=>) query_embedding) >= minimum_similarity
  order by c.embedding operator(extensions.<=>) query_embedding, c.id
  limit match_limit;
end;
$function$;

revoke all on function public.search_sample_chunks(extensions.vector, integer, text[], integer, double precision)
  from public, anon, authenticated;
grant execute on function public.search_sample_chunks(extensions.vector, integer, text[], integer, double precision)
  to service_role;
