// AI-assisted: see AI-ATTRIBUTION.md
import { readFile } from "node:fs/promises";
import { loadSampleConfiguration, querySampleDatabase } from "./sample-database.mjs";

if (process.argv.slice(2).join(" ") !== "--run") throw new Error("Use --run");
loadSampleConfiguration();
const version = "20261210020000";
const migration = await readFile(new URL(`../../database/migrations/${version}_work_search_filters.sql`, import.meta.url), "utf8");
const existing = await querySampleDatabase(`begin read only; select statements from supabase_migrations.schema_migrations where version='${version}'; commit;`);
if (existing.length) {
  if (JSON.stringify(existing[0].statements) !== JSON.stringify([migration])) throw new Error("Migration history differs");
  console.log("Verified existing exact work-filter migration; no changes.");
} else {
  const rows = await querySampleDatabase(`begin;
    set local lock_timeout='10s'; set local statement_timeout='30s';
    do $guard$ begin
      if to_regprocedure('public.search_chunks(extensions.vector,integer,text[],integer,double precision)') is null
      then raise exception 'Existing whole-work search required'; end if;
    end; $guard$;
    ${migration}
    insert into supabase_migrations.schema_migrations(version,name,statements)
    values('${version}','work_search_filters',array['${migration.replaceAll("'", "''")}']);
    notify pgrst,'reload schema';
    select 'work_filters_applied' as result; commit;`);
  if (rows[0]?.result !== "work_filters_applied") throw new Error("Uncertain migration result; inspect history before retry");
  console.log(rows[0].result);
}
