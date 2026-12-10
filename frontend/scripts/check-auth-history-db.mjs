// AI-assisted: see AI-ATTRIBUTION-GEMINI.md
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

const name = `gospel-auth-test-${randomUUID()}`;
const docker = (args, input) => execFileSync("docker", args, {
  input,
  encoding: "utf8",
  timeout: 90000,
  windowsHide: true,
  stdio: ["pipe", "pipe", "pipe"],
  maxBuffer: 8_000_000,
});
const sql = (text) => docker(["exec", "-i", name, "psql", "-X", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-At"], text);
const migration = async (file) => readFile(new URL(`../../database/migrations/${file}`, import.meta.url), "utf8");
const testSql = async (file) => readFile(new URL(`../../database/tests/${file}`, import.meta.url), "utf8");

docker([
  "run", "--rm", "-d", "--name", name,
  "-e", "POSTGRES_HOST_AUTH_METHOD=trust",
  "pgvector/pgvector@sha256:b513c48566e4777cd3370451400000c78eda6a08131d68f4c31d4a76f27bd8fd",
]);

try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      docker(["exec", name, "psql", "-X", "-U", "postgres", "-At", "-c", "select 1"]);
      ready = true;
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  assert.ok(ready, "Disposable PostgreSQL container did not become ready");

  sql(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema extensions;
    create schema auth;
    create table auth.users (
      id uuid primary key,
      email text,
      raw_user_meta_data jsonb default '{}'::jsonb,
      created_at timestamptz default now()
    );
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
    $$;
    grant usage on schema public, extensions, auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `);

  for (const file of [
    "20261204062616_enable_pgvector.sql",
    "20261208030000_sample_storage.sql",
    "20261208050000_sample_search.sql",
    "20261209010000_publication_works.sql",
    "20261209020000_expansion_policies.sql",
    "20261210010000_auth_and_history.sql",
  ]) {
    sql(`begin; ${await migration(file)} commit;`);
  }

  const output = sql(await testSql("auth_and_history.sql"));
  assert.match(output, /auth_and_history_rls_and_constraints_passed/);
  console.log("PASS: auth and history migration, triggers, cascades, and owner-only RLS passed in disposable Postgres.");
} finally {
  docker(["rm", "-f", name]);
}
