// AI-assisted: see AI-ATTRIBUTION.md
// Disposable local SQL and real-vector parity checks. No credentials or API calls.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { prepareSampleStorage } from "./sample-fixture.mjs";
import { sampleImportSql } from "../src/server/ingestion/sample-storage.ts";
import { sampleSearchSql, checkHostedMatches } from "../src/server/retrieval/question-search.ts";

async function main() {
  const records = await prepareSampleStorage();
  const name = `gospel-search-test-${randomUUID()}`;
  const image = "pgvector/pgvector@sha256:b513c48566e4777cd3370451400000c78eda6a08131d68f4c31d4a76f27bd8fd";
  const docker = (args, input) => execFileSync("docker", args, { input, encoding: "utf8", timeout: 90000,
    maxBuffer: 4_000_000, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
  const sql = (text) => docker(["exec", "-i", name, "psql", "-X", "-h", "127.0.0.1", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-At"], text);
  docker(["run", "--rm", "-d", "--name", name, "-e", "POSTGRES_HOST_AUTH_METHOD=trust", image]);
  try {
    let ready = false;
    for (let i = 0; i < 45; i++) {
      try { docker(["exec", name, "pg_isready", "-h", "127.0.0.1", "-U", "postgres"]); ready = true; break; }
      catch { await new Promise((r) => setTimeout(r, 500)); }
    }
    assert.ok(ready, "Local database did not start");
    sql("create role anon; create role authenticated; create role service_role bypassrls; create schema extensions; grant usage on schema public,extensions to anon,authenticated,service_role;");
    for (const path of ["migrations/20261204062616_enable_pgvector.sql", "migrations/20261208030000_sample_storage.sql",
      "migrations/20261208050000_sample_search.sql", "tests/sample_search.sql"]) {
      sql(await readFile(new URL(`../../database/${path}`, import.meta.url), "utf8"));
    }
    sql(sampleImportSql(records)); // Only this disposable local database is imported.
    const before = sql("select md5(string_agg(row_to_json(c)::text,'' order by id)) from public.content_chunks c;");
    for (const chunk of records.content_chunks) {
      for (const sources of [["scripture", "byu_speech"], ["scripture"], ["byu_speech"], []]) {
        const query = sampleSearchSql(chunk.embedding, { sources, limit: 3 });
        // Wrap only the SELECT so psql emits one JSON value; preserve read-only role.
        const wrapped = query.replace("select * from public.search_sample_chunks", "select coalesce(jsonb_agg(r),'[]'::jsonb) from (select * from public.search_sample_chunks")
          .replace(");\ncommit;", ")) r;\ncommit;");
        const output = sql(wrapped).split(/\r?\n/).find((line) => line.startsWith("["));
        checkHostedMatches(JSON.parse(output), records, chunk.embedding, { sources, limit: 3 });
      }
    }
    assert.equal(sql("select md5(string_agg(row_to_json(c)::text,'' order by id)) from public.content_chunks c;"), before);
    console.log("PASS: search SQL/permissions/RLS, synthetic ordering/errors, and 148 real-vector/source-filter parity checks; records unchanged.");
  } finally { docker(["rm", "-f", name]); }
}
main().catch((error) => {
  console.error(error.stderr ? String(error.stderr) : error.message);
  process.exitCode = 1;
});
