// AI-assisted: see AI-ATTRIBUTION.md
import { readFile } from "node:fs/promises";
import {
  queryDevelopmentDatabase,
  loadDevelopmentConfiguration,
} from "./development-database.mjs";

const version = "20261209010000";
async function main() {
  const mode = process.argv.slice(2).join(" ");
  if (!["--check", "--run"].includes(mode))
    throw new Error(
      "Use --check (read-only) or --run (apply verified development migration)",
    );
  loadDevelopmentConfiguration();
  const state = await queryDevelopmentDatabase(`begin read only;
select (select count(*) from public.publications) as publications,
 (select count(*) from public.content_chunks) as chunks,
 exists(select 1 from supabase_migrations.schema_migrations where version='${version}') as applied;
commit;`);
  console.log(JSON.stringify(state));
  if (mode === "--check" || state[0]?.applied === true) return;
  const migration = await readFile(
    new URL(
      `../../database/migrations/${version}_publication_works.sql`,
      import.meta.url,
    ),
    "utf8",
  );
  const rows = await queryDevelopmentDatabase(`begin;
set local standard_conforming_strings=on; set local lock_timeout='10s'; set local statement_timeout='60s';
${migration}
insert into supabase_migrations.schema_migrations(version,name,statements)
values('${version}','publication_works',array['${migration.replaceAll("'", "''")}']);
select (select count(*) from public.publications) as publications,
 (select count(*) from public.content_chunks) as chunks,
 (select count(*) from public.content_chunks where embedding is not null and retired_at is null) as active_vectors,
 (select count(*) from public.content_chunks c join public.publications p on p.id=c.publication_id
   where p.publication_type='scripture' and (c.book is null or c.chapter is null)) as missing_locators;
commit;`);
  console.log(JSON.stringify(rows));
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
