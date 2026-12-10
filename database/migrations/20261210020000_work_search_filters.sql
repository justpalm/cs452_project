-- AI-assisted: see AI-ATTRIBUTION.md
-- Filter publications before ranking/limiting. No corpus or table changes.
-- Six required arguments keep existing five-argument callers unambiguous.
create function public.search_chunks(
  query_embedding extensions.vector, query_configuration integer,
  source_types text[], match_limit integer, minimum_similarity double precision,
  publication_urls text[]
) returns table(publication jsonb, chunk jsonb, similarity double precision)
language plpgsql stable security invoker set search_path = '' as $function$
begin
  if query_embedding is null or extensions.vector_dims(query_embedding) <> 1536
    or extensions.vector_norm(query_embedding) = 0 or query_configuration is null or query_configuration not in (1,2,3)
    or source_types is null or cardinality(source_types) = 0 or array_position(source_types,null) is not null
    or not(source_types <@ array['scripture','byu_speech','church_publication']::text[])
    or match_limit is null or match_limit not between 1 and 20
    or minimum_similarity is null or minimum_similarity not between -1 and 1
    or (publication_urls is not null and (cardinality(publication_urls) not between 1 and 6
      or array_position(publication_urls,null) is not null or array_position(publication_urls,'') is not null))
  then raise exception 'Invalid search parameters' using errcode='22023'; end if;
  return query select to_jsonb(p), to_jsonb(c) - 'embedding',
    greatest(-1::double precision, least(1::double precision, 1-(c.embedding operator(extensions.<=>) query_embedding)))
  from public.content_chunks c join public.publications p on p.id=c.publication_id
  where c.retired_at is null and c.embedding is not null and c.embedding_model in (1,2,3)
    and p.publication_type=any(source_types)
    and (publication_urls is null or p.source_url=any(publication_urls))
    and 1-(c.embedding operator(extensions.<=>) query_embedding) >= minimum_similarity
  order by c.embedding operator(extensions.<=>) query_embedding, c.id limit match_limit;
end;
$function$;
revoke all on function public.search_chunks(extensions.vector,integer,text[],integer,double precision,text[]) from public,anon,authenticated;
grant execute on function public.search_chunks(extensions.vector,integer,text[],integer,double precision,text[]) to service_role;

-- Preserve old CLI/search callers using the same implementation.
create or replace function public.search_chunks(
  query_embedding extensions.vector, query_configuration integer,
  source_types text[] default array['scripture','byu_speech','church_publication'],
  match_limit integer default 5, minimum_similarity double precision default -1
) returns table(publication jsonb, chunk jsonb, similarity double precision)
language sql stable security invoker set search_path = '' as $function$
  select * from public.search_chunks(query_embedding,query_configuration,source_types,match_limit,minimum_similarity,null::text[]);
$function$;
