// AI-assisted: see AI-ATTRIBUTION.md
import { readFile } from "node:fs/promises";
import { loadSampleConfiguration, querySampleDatabase } from "./sample-database.mjs";
if (process.argv.slice(2).join(" ") !== "--run") throw new Error("Use --run");
loadSampleConfiguration();
const version = "20261209020000";
const migration = await readFile(new URL(`../../database/migrations/${version}_expansion_policies.sql`, import.meta.url), "utf8");
const existing = await querySampleDatabase(`begin read only; select statements from supabase_migrations.schema_migrations where version='${version}'; commit;`);
if (existing.length) {
  if (JSON.stringify(existing[0].statements) !== JSON.stringify([migration])) throw new Error("Migration history differs");
  console.log("Verified existing exact migration; no changes.");
} else {
  const rows = await querySampleDatabase(`begin;
set local lock_timeout='10s'; set local statement_timeout='30s';
do $guard$ begin
if not exists(select 1 from supabase_migrations.schema_migrations where version='20261209010000')
then raise exception 'Work schema migration is required'; end if;
end; $guard$;
${migration}
insert into supabase_migrations.schema_migrations(version,name,statements)
values('${version}','expansion_policies',array['${migration.replaceAll("'", "''")}']);
select 'policies_applied_no_chunks_imported' as result; commit;`);
  if (rows[0]?.result !== "policies_applied_no_chunks_imported") throw new Error("Uncertain migration result; inspect history before retry");
  console.log(rows[0].result);
}
