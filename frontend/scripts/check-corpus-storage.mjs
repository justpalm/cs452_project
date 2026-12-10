// AI-assisted: see AI-ATTRIBUTION.md
// Real migration + importer in disposable local Postgres/pgvector. No credentials.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { sampleImportSql } from "../src/server/ingestion/sample-storage.ts";

const name = `gospel-corpus-test-${randomUUID()}`;
const image =
  "pgvector/pgvector@sha256:b513c48566e4777cd3370451400000c78eda6a08131d68f4c31d4a76f27bd8fd";
const docker = (args, input) =>
  execFileSync("docker", args, {
    input,
    encoding: "utf8",
    timeout: 90000,
    maxBuffer: 4_000_000,
    windowsHide: true,
    stdio: ["pipe", "pipe", "pipe"],
  });
const sql = (input) =>
  docker(
    [
      "exec",
      "-i",
      name,
      "psql",
      "-X",
      "-h",
      "127.0.0.1",
      "-U",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-At",
    ],
    input,
  );
const literal = (v) =>
  "'" + JSON.stringify(v).replaceAll("'", "''") + "'::jsonb";
const fails = (query, pattern) =>
  assert.throws(
    () => sql(query),
    (e) => {
      assert.match(String(e.stderr), pattern);
      return true;
    },
  );
async function main() {
  docker([
    "run",
    "--rm",
    "-d",
    "--name",
    name,
    "-e",
    "POSTGRES_HOST_AUTH_METHOD=trust",
    image,
  ]);
  try {
    let ready = false;
    for (let i = 0; i < 45; i++) {
      try {
        docker([
          "exec",
          name,
          "pg_isready",
          "-h",
          "127.0.0.1",
          "-U",
          "postgres",
        ]);
        ready = true;
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    assert.ok(ready);
    sql(
      "create role anon; create role authenticated; create role service_role bypassrls; create schema extensions; grant usage on schema public,extensions to anon,authenticated,service_role;",
    );
    for (const migration of [
      "20261204062616_enable_pgvector.sql",
      "20261208030000_sample_storage.sql",
      "20261208050000_sample_search.sql",
      "20261208090000_add_bom_parser.sql",
    ]) {
      sql(
        await readFile(
          new URL(`../../database/migrations/${migration}`, import.meta.url),
          "utf8",
        ),
      );
    }
    const sample = JSON.parse(
      await readFile(
        new URL("../../data/embeddings/sample-openai.json", import.meta.url),
        "utf8",
      ),
    ).records;
    sql(sampleImportSql(sample));
    // A second BoM chapter and one chapter of each other Standard Work.
    for (const [collection, book, chapter] of [
      ["bofm", "alma", 32],
      ["ot", "gen", 1],
      ["nt", "john", 3],
      ["dc-testament", "dc", 138],
      ["pgp", "moses", 1],
    ]) {
      const pub = {
        ...sample.publications[0],
        id: randomUUID(),
        title: `${book} ${chapter}`,
        scripture_type: collection,
        scripture_book: book,
        scripture_chapter_or_section: chapter,
      };
      const chunk = {
        ...sample.content_chunks[0],
        id: randomUUID(),
        publication_id: pub.id,
        embedding: JSON.stringify(sample.content_chunks[0].embedding),
      };
      sql(
        `insert into public.publications select * from jsonb_populate_record(null::public.publications,${literal(pub)}); insert into public.content_chunks select * from jsonb_populate_record(null::public.content_chunks,${literal(chunk)});`,
      );
    }
    const fingerprint = () =>
      sql(
        "select md5(string_agg((to_jsonb(c)-'publication_id'-'book'-'chapter')::text,'' order by id)) from public.content_chunks c;",
      );
    const before = fingerprint();
    const migration = await readFile(
      new URL(
        "../../database/migrations/20261209010000_publication_works.sql",
        import.meta.url,
      ),
      "utf8",
    );
    sql(`begin;${migration}commit;`);
    assert.equal(
      fingerprint(),
      before,
      "Migration changed vector/ID/provenance",
    );
    assert.equal(sql("select count(*) from public.publications;").trim(), "6");
    assert.equal(
      sql("select count(*) from public.content_chunks;").trim(),
      "42",
    );
    assert.equal(
      sql(
        "select count(*) from public.publications where source_url like '%/bofm?%';",
      ).trim(),
      "1",
    );
    assert.equal(
      sql(
        "select count(*) from public.content_chunks c join public.publications p on p.id=c.publication_id where p.publication_type='scripture' and (c.book is null or c.chapter is null);",
      ).trim(),
      "0",
    );
    const pub = {
      ...sample.publications[1],
      id: randomUUID(),
      publication_type: "church_publication",
      title: "Test manual page",
      speech_date: null,
    };
    delete pub.scripture_type;
    delete pub.scripture_book;
    delete pub.scripture_chapter_or_section;
    const chunk = {
      ...sample.content_chunks[1],
      id: randomUUID(),
      publication_id: pub.id,
      book: null,
      chapter: null,
      parser_version: 4,
      embedding: JSON.stringify(sample.content_chunks[1].embedding),
    };
    const call = (chunks = [chunk]) =>
      `set role service_role;select public.import_corpus(${literal([pub])},${literal(chunks)});reset role;`;
    sql(call());
    const first = fingerprint();
    sql(call());
    assert.equal(fingerprint(), first, "Repeat import changed vectors");
    const bad = { ...chunk, content_hash: "a".repeat(64) };
    fails(call([bad]), /immutable/);
    assert.equal(fingerprint(), first, "Conflict changed rows");
    const badLocator = { ...chunk, id: randomUUID(), book: "john", chapter: 3 };
    fails(call([badLocator]), /locator/);
    const changed = {
      ...chunk,
      id: randomUUID(),
      content_hash: "b".repeat(64),
    };
    sql(call([changed]));
    assert.equal(
      sql(
        `select retired_at is not null from public.content_chunks where id='${chunk.id}';`,
      ).trim(),
      "t",
    );
    const newState = fingerprint();
    sql(call([changed]));
    assert.equal(fingerprint(), newState);
    fails(
      "set role anon; select * from public.content_chunks;",
      /permission denied/,
    );
    fails(
      "set role authenticated; select public.import_corpus('[]','[]');",
      /permission denied/,
    );
    fails(
      "set role anon; select * from public.search_chunks(null,1);",
      /permission denied/,
    );
    const query = `'${JSON.stringify(sample.content_chunks[0].embedding)}'::extensions.vector`;
    assert.equal(
      sql(
        `set role service_role; select count(*) from public.search_chunks(${query},1,array['scripture'],20,-1);`,
      )
        .split(/\r?\n/)
        .filter((x) => /^\d+$/.test(x))[0],
      "20",
    );
    assert.equal(
      sql(
        `set role service_role; select count(*) from public.search_chunks(${query},1,array['church_publication'],20,-1);`,
      )
        .split(/\r?\n/)
        .filter((x) => /^\d+$/.test(x))[0],
      "1",
    );
    console.log(
      "PASS: all Standard Works migrate; IDs/vectors/provenance preserved; locator constraints, repeat/conflict imports, retirement, search filters and browser-role denial verified.",
    );
  } finally {
    docker(["rm", "-f", name]);
  }
}
main().catch((e) => {
  console.error(e.stderr ? String(e.stderr) : e.message);
  process.exitCode = 1;
});
