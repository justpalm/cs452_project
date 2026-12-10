// AI-assisted: see AI-ATTRIBUTION.md
const json = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
/** Additive, atomic, repeat-safe import. Never calls retirement-capable RPCs. */
export function expansionImportSql(publication, chunks) {
  if (!chunks.length || chunks.length > 100 || chunks.some(c => c.publication_id !== publication.id || !c.embedding || c.retired_at !== null)) {
    throw new Error("Expected 1-100 populated active chunks of one work");
  }
  const batch = chunks.map(c => ({ ...c, embedding: JSON.stringify(c.embedding) }));
  return `begin;
set local standard_conforming_strings=on;
set local lock_timeout='10s'; set local statement_timeout='60s';
lock table public.publications,public.content_chunks in share row exclusive mode;
create temporary table expected_publications (like public.publications including constraints) on commit drop;
create temporary table expected_chunks (like public.content_chunks including constraints) on commit drop;
insert into expected_publications select * from jsonb_populate_recordset(null::public.publications,${json([publication])});
insert into expected_chunks select * from jsonb_populate_recordset(null::public.content_chunks,${json(batch)});
do $verify$ begin
if exists(select 1 from expected_publications e join public.publications t using(id) where t is distinct from e)
or exists(select 1 from expected_chunks e join public.content_chunks t using(id) where t is distinct from e)
then raise exception 'Existing record conflicts; no changes'; end if;
end; $verify$;
create temporary table imported_count(n integer) on commit drop;
insert into public.publications select * from expected_publications on conflict(id) do nothing;
with inserted as (insert into public.content_chunks select * from expected_chunks on conflict(id) do nothing returning id)
insert into imported_count select count(*) from inserted;
do $verify$ begin
if (select count(*) from expected_chunks e join public.content_chunks t using(id) where t is not distinct from e) <> ${chunks.length}
then raise exception 'Import verification failed'; end if;
end; $verify$;
select 'verified_expansion_batch' as result,n as inserted,${chunks.length} as verified from imported_count;
commit;`;
}
