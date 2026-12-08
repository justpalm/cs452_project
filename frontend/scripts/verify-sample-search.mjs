// AI-assisted: see AI-ATTRIBUTION.md
// Read-only hosted migration, role and corpus audit. No OpenAI calls.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { loadSampleConfiguration, querySampleDatabase } from "./sample-database.mjs";

async function main() {
  if (process.argv.length > 2) throw new Error("Verification accepts no arguments");
  loadSampleConfiguration();
  const migration = await readFile(new URL("../../database/migrations/20261208050000_sample_search.sql", import.meta.url), "utf8");
  const [result] = await querySampleDatabase(`begin read only;
select (select count(*) from public.publications) as publications,
  (select count(*) from public.content_chunks) as chunks,
  (select count(*) from public.content_chunks where retired_at is null and embedding is not null and extensions.vector_dims(embedding)=1536) as active_vectors,
  (select md5(string_agg(row_to_json(p)::text,'' order by id)) from public.publications p) as publications_hash,
  (select md5(string_agg(row_to_json(c)::text,'' order by id)) from public.content_chunks c) as chunks_hash,
  (select statements = array['${migration.replaceAll("'", "''")}'] from supabase_migrations.schema_migrations where version='20261208050000') as exact_history,
  (select not prosecdef and provolatile='s' from pg_proc where oid='public.search_sample_chunks(extensions.vector,integer,text[],integer,double precision)'::regprocedure) as stable_invoker,
  has_function_privilege('service_role','public.search_sample_chunks(extensions.vector,integer,text[],integer,double precision)','execute') as server_execute,
  (not has_function_privilege('anon','public.search_sample_chunks(extensions.vector,integer,text[],integer,double precision)','execute')
   and not has_function_privilege('authenticated','public.search_sample_chunks(extensions.vector,integer,text[],integer,double precision)','execute')
   and not has_table_privilege('anon','public.publications','select')
   and not has_table_privilege('anon','public.content_chunks','select')
   and not has_table_privilege('authenticated','public.publications','select')
   and not has_table_privilege('authenticated','public.content_chunks','select')) as browser_denied,
  (select bool_and(relrowsecurity) from pg_class where oid in ('public.publications'::regclass,'public.content_chunks'::regclass)) as rls_enabled;
commit;`);
  for (const key of ["exact_history", "stable_invoker", "server_execute", "browser_denied", "rls_enabled"]) assert.equal(result[key], true, key);
  assert.equal(Number(result.publications), 2);
  assert.equal(Number(result.chunks), 37);
  assert.equal(Number(result.active_vectors), 37);
  console.log(JSON.stringify(result));
}
main().catch(() => {
  console.error("Read-only search audit failed. No retry or database changes.");
  process.exitCode = 1;
});
