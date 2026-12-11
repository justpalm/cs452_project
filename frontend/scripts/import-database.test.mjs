// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { withDatabaseClient, importConnectionOptions } from "./import-database.mjs";
const project = "ccvxbezixnmbphxnvhur";
const uri = `postgresql://postgres:synthetic-password@db.${project}.supabase.co:5432/postgres`;

test("import connection pins project and verifies TLS, rejecting URL overrides and other targets", () => {
  assert.deepEqual(importConnectionOptions(uri, "test-ca").ssl, { rejectUnauthorized: true, ca: "test-ca" });
  assert.ok(importConnectionOptions(uri.replace(`postgres:`, `postgres.${project}:`).replace(`db.${project}.supabase.co`, "aws-0-us-west-1.pooler.supabase.com")));
  for (const invalid of [undefined, "bad", uri.replace(project, "wrong"), uri.replace(":5432", ":6543"),
    uri + "?sslmode=disable", uri + "?options=-csearch_path=other", uri.replace("/postgres", "/other"),
    uri.replace("postgres:synthetic-password", "other:synthetic-password"),
    uri.replace("db.", "evil.db."), uri.replace("synthetic-password", "")]) {
    assert.throws(() => importConnectionOptions(invalid), error =>
      /Configure IMPORT_DATABASE_URL/.test(error.message) && !error.message.includes("synthetic-password"));
  }
});

test("one client is reused, transaction result rows normalized, and closed on completion", async () => {
  const events = [];
  class Fake extends EventEmitter {
    constructor() { super(); events.push("new"); }
    async connect() { events.push("connect"); }
    async query(sql) { events.push(sql); return [{ rows: [] }, { rows: [{ verified: 100 }] }, { rows: [] }]; }
    async end() { events.push("end"); }
  }
  await withDatabaseClient({}, async query => {
    assert.deepEqual(await query("batch1"), [{ verified: 100 }]);
    await query("batch2");
  }, Fake);
  assert.deepEqual(events, ["new", "connect", "batch1", "batch2", "end"]);
});

test("database failures are redacted, never retried, and close aborted sessions", async () => {
  let queries = 0, closes = 0;
  class Fake extends EventEmitter {
    async connect() {}
    async query() { queries++; throw new Error(uri); }
    async end() { closes++; }
  }
  await assert.rejects(withDatabaseClient({}, async query => {
    await assert.rejects(query("batch"), /outcome uncertain/);
    await query("must-not-run");
  }, Fake), /session is unavailable/);
  assert.equal(queries, 1); assert.equal(closes, 1);
  class BadConnection extends Fake { async connect() { throw new Error(uri); } }
  await assert.rejects(withDatabaseClient({}, () => assert.fail(), BadConnection), error =>
    /connection failed/.test(error.message) && !error.message.includes("synthetic-password") && !error.cause);
  class IdleFailure extends Fake {
    async query() { this.emit("error", new Error(uri)); return { rows: [] }; }
  }
  await assert.rejects(withDatabaseClient({}, query => query("query"), IdleFailure), /session failed/);
});
