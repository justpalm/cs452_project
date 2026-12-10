// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { prepareSampleStorage } from "./import-samples.mjs";
import { sampleImportSql } from "../src/server/ingestion/sample-storage.ts";
import { expansionImportSql } from "./expansion-import-sql.mjs";
import { loadExpansionPreparation } from "./embed-scripture-expansion.mjs";
const name = `gospel-expansion-test-${randomUUID()}`;
const docker = (args, input) => execFileSync("docker", args, { input, encoding: "utf8", timeout: 90000,
  windowsHide: true, stdio: ["pipe", "pipe", "pipe"], maxBuffer: 8_000_000 });
const sql = text => docker(["exec", "-i", name, "psql", "-X", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-At"], text);
const migration = async file => readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8");
docker(["run", "--rm", "-d", "--name", name, "-e", "POSTGRES_HOST_AUTH_METHOD=trust",
  "pgvector/pgvector@sha256:b513c48566e4777cd3370451400000c78eda6a08131d68f4c31d4a76f27bd8fd"]);
try {
  let ready = false;
  for (let i = 0; i < 45; i++) {
    try { docker(["exec", name, "pg_isready", "-U", "postgres"]); ready = true; break; }
    catch { await new Promise(r => setTimeout(r, 500)); }
  }
  assert.ok(ready);
  sql("create role anon; create role authenticated; create role service_role bypassrls; create schema extensions; grant usage on schema public,extensions to anon,authenticated,service_role;");
  for (const file of ["20261204062616_enable_pgvector.sql", "20261208030000_sample_storage.sql", "20261208050000_sample_search.sql"]) sql(await migration(file));
  sql(sampleImportSql(await prepareSampleStorage()));
  const fingerprint = () => sql("select md5(string_agg((to_jsonb(c)-'publication_id'-'book'-'chapter')::text,'' order by id)) from public.content_chunks c;");
  const before = fingerprint();
  sql(`begin; ${await migration("20261209010000_publication_works.sql")} commit;`);
  sql(`begin; ${await migration("20261209020000_expansion_policies.sql")} commit;`);
  assert.equal(fingerprint(), before);
  const { records } = await loadExpansionPreparation();
  const publication = records.publications[0];
  const chunk = { ...records.content_chunks.find(c => c.chunking_version === 3), embedding: JSON.stringify([1, ...Array(1535).fill(0)]) };
  const literal = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
  const insert = `select public.import_corpus(${literal([publication])},${literal([chunk])});`;
  assert.match(sql(insert), /1/); assert.match(sql(insert), /0/);
  const output = sql(`set role service_role; select count(*) from public.search_chunks('${chunk.embedding}'::extensions.vector,3,array['scripture'],20,-1) where chunk->>'id'='${chunk.id}';`);
  assert.match(output, /1/);
  assert.equal(sql("select has_function_privilege('anon','public.search_chunks(extensions.vector,integer,text[],integer,double precision)','execute');").trim(), "f");
  assert.throws(() => sql(`set role anon; select * from public.search_chunks('${chunk.embedding}'::extensions.vector,1);`));
  const verse = { ...records.content_chunks[0], embedding: [1, ...Array(1535).fill(0)] };
  assert.equal(verse.start_anchor, null);
  const add = expansionImportSql(publication, [verse]);
  assert.match(sql(add), /verified_expansion_batch\|1\|1/);
  assert.match(sql(add), /verified_expansion_batch\|0\|1/);
  const preserved = fingerprint();
  assert.throws(() => sql(expansionImportSql(publication, [{ ...verse, content_hash: "f".repeat(64) }])));
  assert.equal(fingerprint(), preserved);
  console.log("PASS: disposable PostgreSQL migrations, preserved vectors, new configuration search, exact no-op repeat and denied browser-role access.");
} finally { docker(["rm", "-f", name]); }
