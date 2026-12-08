// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { embedQuestions, sampleSearchSql, checkHostedMatches } from "./question-search.ts";
import { searchVectors } from "./vector-search.ts";

const vector = [1, ...Array(1535).fill(0)];
test("query embedding preserves exact questions/settings in one call, and rejects invalid input before transport", async () => {
  let calls = 0;
  const provider = { execution: "remote", async embed({ input, configuration }) {
    calls++;
    assert.deepEqual(input, ["  What is charity?  ", "Can joy coexist with sorrow?"]);
    assert.equal(configuration.model, "text-embedding-3-small");
    return { model: configuration.model, usage: { prompt_tokens: 15, total_tokens: 15 },
      data: input.map((_, index) => ({ index, embedding: vector })) };
  } };
  await embedQuestions(["  What is charity?  ", "Can joy coexist with sorrow?"], provider);
  assert.equal(calls, 1);
  for (const questions of [[], Array(11).fill("question"), [""], [" "], ["a".repeat(2001)], Array(1)]) {
    await assert.rejects(embedQuestions(questions, provider));
  }
  assert.equal(calls, 1);
  await assert.rejects(embedQuestions(["question"], { execution: "offline-fake", embed() { assert.fail(); } }));
  await assert.rejects(embedQuestions(["question"], { execution: "remote", async embed() {
    return { model: "text-embedding-3-small", usage: { prompt_tokens: 1, total_tokens: 1 }, data: [{ index: 0, embedding: Array(1536).fill(0) }] };
  } }), /zero vector/);
});

test("search transport is read-only/service-role, validates options and refuses SQL syntax in inputs", () => {
  const sql = sampleSearchSql(vector, { sources: ["scripture"], limit: 3 });
  assert.match(sql, /^begin read only;/);
  assert.match(sql, /set local role service_role/);
  assert.match(sql, /public\.search_sample_chunks/);
  assert.doesNotMatch(sql, /\b(insert|update|delete|create|drop)\b/i);
  for (const options of [{ sources: ["'); drop table public.publications; --"] }, { limit: "1; select 1" },
    { minSimilarity: Infinity }]) assert.throws(() => sampleSearchSql(vector, options));
  for (const bad of [Array(1536).fill(1e40), Array(1536).fill(1e-300), []]) {
    assert.throws(() => sampleSearchSql(bad));
  }
});

test("bounded hosted results must match local ranks/metadata with database timestamp normalization", () => {
  const records = { publications: [{ id: "pub", title: "Synthetic", publication_type: "scripture", author: null,
    source_url: "https://example.org/chapter", fetch_url: null, language: "eng", edition: "2013",
    scripture_type: "bofm", scripture_book: "moro", scripture_chapter_or_section: 7, speech_date: null,
    created_at: "2026-12-07T00:00:00.000Z" }], content_chunks: [{ id: "chunk", publication_id: "pub",
    start_unit: 1, end_unit: 3, start_anchor: null, end_anchor: null, embedding: vector,
    embedding_model: 1, parser_version: 1, chunking_version: 1, content_hash: "a".repeat(64),
    created_at: "2026-12-07T00:00:00.000Z", retired_at: null }] };
  const matches = searchVectors(records, { embedding: vector, configurationId: 1 });
  const rows = structuredClone(matches);
  rows[0].publication.created_at = "2026-12-07T00:00:00+00:00";
  assert.equal(checkHostedMatches(rows, records, vector).length, 1);
  for (const mutate of [(r) => r.pop(), (r) => { r[0].similarity = NaN; },
    (r) => { r[0].similarity = 0.1; }, (r) => { r[0].chunk.content_hash = "b".repeat(64); },
    (r) => { r[0].publication.title = "Changed source"; }, (r) => { r[0].chunk.embedding = vector; }]) {
    const bad = structuredClone(rows); mutate(bad);
    assert.throws(() => checkHostedMatches(bad, records, vector));
  }
});
