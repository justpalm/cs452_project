-- AI-assisted: see AI-ATTRIBUTION.md
-- Read-only post-import verification of this bounded sample, not retrieval.
begin read only;
do $$
begin
  if (select count(*) from public.publications where id in (
      '3d13bb69-3442-4bba-9a3c-5c6b934a9ac1','c2ec16dc-c3a9-4c24-82dd-9c82ce8b0eda')) <> 2
    or (select count(*) from public.content_chunks where publication_id='3d13bb69-3442-4bba-9a3c-5c6b934a9ac1') <> 16
    or (select count(*) from public.content_chunks where publication_id='c2ec16dc-c3a9-4c24-82dd-9c82ce8b0eda') <> 21
    or exists(select 1 from public.content_chunks
      where publication_id in ('3d13bb69-3442-4bba-9a3c-5c6b934a9ac1','c2ec16dc-c3a9-4c24-82dd-9c82ce8b0eda')
      and (embedding is null or extensions.vector_dims(embedding) <> 1536
        or extensions.vector_norm(embedding) <= 0 or retired_at is not null
        or (publication_id='3d13bb69-3442-4bba-9a3c-5c6b934a9ac1' and (parser_version<>1 or chunking_version<>1 or embedding_model<>1))
        or (publication_id='c2ec16dc-c3a9-4c24-82dd-9c82ce8b0eda' and (parser_version<>2 or chunking_version<>2 or embedding_model<>2)))) then
    raise exception 'Stored sample count/vector/configuration mismatch';
  end if;
end;
$$;
select p.id, p.title, p.publication_type, count(*) as chunks,
  min(extensions.vector_dims(c.embedding)) as min_dimensions,
  max(extensions.vector_dims(c.embedding)) as max_dimensions,
  count(*) filter (where c.retired_at is null) as active_chunks
from public.publications p join public.content_chunks c on c.publication_id=p.id
where p.id in ('3d13bb69-3442-4bba-9a3c-5c6b934a9ac1','c2ec16dc-c3a9-4c24-82dd-9c82ce8b0eda')
group by p.id order by p.id;
commit;
