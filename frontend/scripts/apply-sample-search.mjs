// AI-assisted: see AI-ATTRIBUTION.md
import { readFile } from "node:fs/promises";
import { loadSampleConfiguration, querySampleDatabase } from "./sample-database.mjs";

async function main() {
  if (process.argv.slice(2).join(" ") !== "--run") throw new Error("Explicit --run required");
  loadSampleConfiguration();
  const version = "20261208050000";
  const migration = await readFile(new URL(`../../database/migrations/${version}_sample_search.sql`, import.meta.url), "utf8");
  const rows = await querySampleDatabase(`begin;
set local lock_timeout = '10s';
set local statement_timeout = '30s';
set local standard_conforming_strings = on;
do $preflight$
begin
  if to_regprocedure('public.search_sample_chunks(extensions.vector,integer,text[],integer,double precision)') is not null
    or exists(select 1 from supabase_migrations.schema_migrations where version='${version}')
    or not exists(select 1 from supabase_migrations.schema_migrations where version='20261208030000')
    or (select count(*) from public.publications) <> 2
    or (select count(*) from public.content_chunks) <> 37
  then raise exception 'Unexpected sample schema/history; no search migration applied'; end if;
end;
$preflight$;
${migration}
insert into supabase_migrations.schema_migrations(version,name,statements)
values ('${version}','sample_search',array['${migration.replaceAll("'", "''")}']);
select 'sample_search_applied' as result;
commit;`);
  if (rows[0]?.result !== "sample_search_applied") throw new Error("Uncertain migration response");
  console.log("Sample search migration applied with exact SQL in migration history; existing rows unchanged.");
}
main().catch(() => {
  console.error("Search migration failed or outcome uncertain; no retry. Inspect migration history before proceeding.");
  process.exitCode = 1;
});
