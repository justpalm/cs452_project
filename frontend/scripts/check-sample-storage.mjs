// AI-assisted: see AI-ATTRIBUTION.md
// Disposable local PostgreSQL + pgvector, no ports or credential loading.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { prepareSampleStorage } from "./sample-fixture.mjs";
import { sampleImportSql } from "../src/server/ingestion/sample-storage.ts";

const image = "pgvector/pgvector@sha256:b513c48566e4777cd3370451400000c78eda6a08131d68f4c31d4a76f27bd8fd";
const name = `gospel-storage-test-${randomUUID()}`;
function docker(args, input) {
  return execFileSync("docker", args, { input, encoding: "utf8", timeout: 90_000, maxBuffer: 4_000_000,
    windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
}
function sql(input) {
  return docker(["exec", "-i", name, "psql", "-X", "-h", "127.0.0.1", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-At"], input);
}
function fails(input, expected) {
  assert.throws(() => sql(input), (error) => {
    assert.match(String(error.stderr), expected); return true;
  });
}

async function main() {
  const records = await prepareSampleStorage();
  docker(["run", "--rm", "-d", "--name", name, "-e", "POSTGRES_HOST_AUTH_METHOD=trust", image]);
  try {
    let ready = false;
    for (let i = 0; i < 45; i++) {
      try { docker(["exec", name, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"]); ready = true; break; }
      catch { await new Promise((r) => setTimeout(r, 500)); }
    }
    assert.ok(ready, "Local PostgreSQL did not become ready");
    sql("create role anon; create role authenticated; create role service_role bypassrls; create schema extensions; grant usage on schema public, extensions to anon, authenticated, service_role;");
    for (const filename of ["migrations/20261204062616_enable_pgvector.sql", "migrations/20261208030000_sample_storage.sql", "tests/pgvector.sql", "tests/sample_storage.sql"]) {
      sql(await readFile(new URL(`../../database/${filename}`, import.meta.url), "utf8"));
      console.log(`Passed local ${filename}`);
    }
    const batch = sampleImportSql(records);
    sql(batch);
    sql(await readFile(new URL("../../database/tests/verify_sample_storage.sql", import.meta.url), "utf8"));
    const fingerprint = () => sql("select md5(string_agg(row_to_json(t)::text, '' order by id)) from public.content_chunks t;").trim();
    const first = fingerprint();
    sql(batch);
    assert.equal(fingerprint(), first, "Repeat import changed stored records");
    const bad = structuredClone(records); bad.content_chunks[0].embedding[0] += 0.25;
    fails(sampleImportSql(bad), /Sample records conflict/);
    assert.equal(fingerprint(), first, "Conflict changed stored records");
    // Force a late chunk insert failure after publication inserts: both roll back.
    // Only the disposable local database is cleared for failure scenarios.
    sql("delete from public.content_chunks; delete from public.publications;");
    const invalid = structuredClone(records); invalid.content_chunks[36].publication_id = randomUUID();
    fails(sampleImportSql(invalid), /foreign key constraint/);
    assert.equal(sql("select (select count(*) from public.publications) + (select count(*) from public.content_chunks);").trim(), "0");
    const partial = JSON.stringify(records.publications[0]).replaceAll("'", "''");
    sql(`set standard_conforming_strings=on; insert into public.publications select * from jsonb_populate_record(null::public.publications, '${partial}'::jsonb);`);
    fails(batch, /Partial sample import/);
    assert.equal(sql("select count(*) from public.publications;").trim(), "1");
    assert.equal(sql("select count(*) from public.content_chunks;").trim(), "0");
    console.log("Passed actual 37-vector import, exact repeat, conflicting vector rejection, late-FK atomic rollback and partial-state preservation.");
  } finally {
    docker(["rm", "-f", name]);
  }
}
main().catch((error) => {
  // This script has no secrets. Print only the local psql diagnostic, not SQL/vector arguments.
  console.error(error.stderr ? String(error.stderr) : error.message);
  process.exitCode = 1;
});
