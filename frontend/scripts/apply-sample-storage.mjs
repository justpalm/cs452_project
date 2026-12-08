// AI-assisted: see AI-ATTRIBUTION.md
// Explicit, bounded administrative migration runner. Never imported by the app.
import { readFile, writeFile, mkdtemp, rm, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const project = "ccvxbezixnmbphxnvhur";
const version = "20261208030000";
async function main() {
  if (process.argv.slice(2).join(" ") !== "--run") throw new Error("Explicit --run required");
  process.loadEnvFile(new URL("../.env.local", import.meta.url));
  if (new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin !== `https://${project}.supabase.co`) throw new Error("Target mismatch");
  const migration = await readFile(new URL(`../../database/migrations/${version}_sample_storage.sql`, import.meta.url), "utf8");
  const literal = migration.replaceAll("'", "''");
  const sql = `begin;
set local standard_conforming_strings = on;
set local lock_timeout = '10s';
set local statement_timeout = '60s';
do $preflight$
begin
  if to_regclass('public.publications') is not null or to_regclass('public.content_chunks') is not null
    or exists(select 1 from supabase_migrations.schema_migrations where version='${version}')
    or not exists(select 1 from supabase_migrations.schema_migrations where version='20261204062616')
    or not exists(select 1 from pg_extension where extname='vector' and extnamespace='extensions'::regnamespace)
  then raise exception 'Unexpected schema/history; no migration applied'; end if;
end;
$preflight$;
${migration}
insert into supabase_migrations.schema_migrations(version,name,statements)
values ('${version}','sample_storage',array['${literal}']);
select 'sample_storage_migration_applied' as result;
commit;
`;
  const directory = await mkdtemp(join(tmpdir(), "gospel-storage-migration-"));
  try {
    const filename = join(directory, "migration.sql");
    await writeFile(filename, sql, { mode: 0o600 });
    const cwd = fileURLToPath(new URL("../../", import.meta.url));
    const output = process.platform === "win32"
      ? execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command",
        "& supabase db query --linked --project-ref ccvxbezixnmbphxnvhur --output json --file $env:GOSPEL_MIGRATION_SQL; exit $LASTEXITCODE"],
      { cwd, env: { ...process.env, GOSPEL_MIGRATION_SQL: filename }, encoding: "utf8", timeout: 90_000, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] })
      : execFileSync("supabase", ["db", "query", "--linked", "--project-ref", project, "--output", "json", "--file", filename],
        { cwd, encoding: "utf8", timeout: 90_000, stdio: ["ignore", "pipe", "pipe"] });
    const result = JSON.parse(output);
    if (result.rows?.[0]?.result !== "sample_storage_migration_applied") throw new Error("Uncertain migration response");
    console.log(JSON.stringify({ project, version, result: result.rows[0].result }));
  } finally {
    await rm(join(directory, "migration.sql"), { force: true });
    await rmdir(directory);
  }
}
main().catch(() => {
  console.error("Storage migration failed or outcome uncertain; no automatic retry. Inspect schema/history before proceeding. Raw administrative diagnostics suppressed.");
  process.exitCode = 1;
});
