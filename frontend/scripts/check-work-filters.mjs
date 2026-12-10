// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { sourceOptions } from "../src/lib/source-filters.ts";

const name = `gospel-work-filters-${randomUUID()}`;
const docker = (args, input) => execFileSync("docker", args, { input, encoding: "utf8", timeout: 90000,
  windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
const sql = input => docker(["exec", "-i", name, "psql", "-X", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-At"], input).trim();
const vector = JSON.stringify([1, ...Array(1535).fill(0)]);
const other = JSON.stringify([0.8, 0.6, ...Array(1534).fill(0)]);
const call = (urls, limit = 1) => `public.search_chunks('${vector}'::extensions.vector,1,array['scripture','byu_speech'],${limit},-1,${urls})`;
docker(["run", "--rm", "-d", "--name", name, "-e", "POSTGRES_HOST_AUTH_METHOD=trust",
  "pgvector/pgvector@sha256:b513c48566e4777cd3370451400000c78eda6a08131d68f4c31d4a76f27bd8fd"]);
try {
  let ready = false;
  for (let i = 0; i < 45; i++) {
    try { docker(["exec", name, "pg_isready", "-U", "postgres"]); ready = true; break; }
    catch { await new Promise(resolve => setTimeout(resolve, 500)); }
  }
  assert.ok(ready, "Disposable database not ready");
  sql("create schema extensions; create role anon; create role authenticated; create role service_role bypassrls; grant usage on schema public,extensions to service_role;");
  for (const file of ["20261204062616_enable_pgvector.sql", "20261208030000_sample_storage.sql", "20261208050000_sample_search.sql",
    "20261209010000_publication_works.sql", "20261209020000_expansion_policies.sql", "20261210020000_work_search_filters.sql"]) {
    sql(`begin; ${await readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8")} commit;`);
  }
  for (const [index, option] of sourceOptions.entries()) {
    const id = `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;
    const speech = option.id === "byu_speech";
    sql(`insert into public.publications(id,title,publication_type,source_url,language,edition,speech_date,created_at)
      values('${id}','Fixture','${speech ? "byu_speech" : "scripture"}','${option.url}','eng',${speech ? "null" : "'Fixture'"},${speech ? "'2025-04-15'" : "null"},now());
      insert into public.content_chunks(id,publication_id,book,chapter,start_unit,end_unit,embedding,content_hash,parser_version,chunking_version,embedding_model,created_at)
      select md5('${id}'||n)::uuid,'${id}',${speech ? "null,null" : "'gen',1"},n,n,'${option.id === "ot" ? vector : other}'::extensions.vector,repeat('a',64),1,1,1,now()
      from generate_series(1,${option.id === "ot" ? 25 : 1}) n;`);
  }
  for (const option of sourceOptions) {
    assert.equal(sql(`set role service_role; select publication->>'source_url' from ${call(`array['${option.url}']`)};`).split("\n").at(-1), option.url);
  }
  const urls = sourceOptions.slice(0, 2).map(o => `'${o.url}'`).join(",");
  assert.equal(sql(`select count(*) from ${call(`array[${urls}]`, 20)};`), "2");
  assert.equal(sql(`select count(*) from ${call("array['https://example.org/absent']")};`), "0");
  for (const invalid of ["array[]::text[]", "array[null]::text[]", "array['']"]) {
    assert.throws(() => sql(`select * from ${call(invalid)};`));
  }
  for (const role of ["anon", "authenticated"]) {
    assert.throws(() => sql(`set role ${role}; select * from ${call("null")};`));
  }
  assert.equal(sql(`select count(*) from public.search_chunks('${vector}'::extensions.vector,1,array['scripture'],20,-1);`), "20");
  console.log("PASS: all six filters, mixed selection, pre-limit filtering, unknown/invalid scopes, old-call compatibility and denied browser roles.");
} finally { docker(["rm", "-f", name]); }
