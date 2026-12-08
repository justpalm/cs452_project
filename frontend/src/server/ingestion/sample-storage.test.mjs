// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { checkFingerprint, validateSampleArtifact, sampleImportSql } from "./sample-storage.ts";

// Synthetic fixtures exercise validation only; never persisted or presented as real.
function fixture() {
  const plans = [16, 21].map((count, i) => ({ name: `sample-${i}`, plan: {
    embeddingModel: i + 1, tokenCounts: Array(count).fill(10),
    records: { publications: [{ id: `publication-${i}`, title: "O'Brien \\ source" }],
      content_chunks: Array.from({ length: count }, (_, j) => ({ id: `chunk-${i}-${j}`,
        publication_id: `publication-${i}`, start_unit: j + 1, end_unit: j + 1,
        start_anchor: null, end_anchor: null, embedding: null, content_hash: "a".repeat(64),
        parser_version: i + 1, chunking_version: i + 1, embedding_model: i + 1,
        created_at: "2026-12-07T00:00:00.000Z", retired_at: null })) },
  } }));
  return { plans, artifact: { records: { publications: structuredClone(plans.flatMap(({ plan }) => plan.records.publications)),
    content_chunks: plans.flatMap(({ plan }) => plan.records.content_chunks.map((c) => ({ ...c, embedding: Array(1536).fill(0.1) }))) },
  run: { provider: "OpenAI", execution: "remote", dimensions: 1536, completedAt: "2026-12-08T02:46:48.664Z",
    receipts: plans.map(({ name, plan }) => ({ sample: name, configurationId: plan.embeddingModel,
      model: "text-embedding-3-small", chunks: plan.tokenCounts.length,
      locallyCountedTokens: plan.tokenCounts.length * 10,
      usage: { prompt_tokens: plan.tokenCounts.length * 10, total_tokens: plan.tokenCounts.length * 10 } })) } } };
}

test("validates exact record mapping and receipts without mutating input", () => {
  const { artifact, plans } = fixture();
  const original = structuredClone(artifact);
  assert.deepEqual(validateSampleArtifact(artifact, plans), artifact.records);
  assert.deepEqual(artifact, original);
});

test("rejects fake, partial, relabeled, extra-field and incompatible artifacts", () => {
  const mutations = [
    (a) => { a.run.execution = "offline-fake"; },
    (a) => { a.run.provider = "other"; },
    (a) => { a.records.content_chunks.pop(); },
    (a) => { a.records.publications[0].title = "changed"; },
    (a) => { a.records.content_chunks[0].content_hash = "b".repeat(64); },
    (a) => { a.records.content_chunks[0].id = a.records.content_chunks[1].id; },
    (a) => { a.records.content_chunks[0].start_unit++; },
    (a) => { a.records.content_chunks[0].publication_id = "foreign"; },
    (a) => { a.records.content_chunks[0].passage_text = "forbidden"; },
    (a) => { a.records.content_chunks[0].embedding_model = 99; },
    (a) => { a.records.content_chunks.reverse(); },
    (a) => { a.run.receipts[0].usage.prompt_tokens++; },
    (a) => { a.run.receipts[0].model = "different-model"; },
    (a) => { a.run.receipts.reverse(); },
  ];
  for (const mutate of mutations) {
    const { artifact, plans } = fixture(); mutate(artifact);
    assert.throws(() => validateSampleArtifact(artifact, plans));
  }
});

test("rejects malformed, sparse, zero, nonfinite and float32-overflow vectors", () => {
  for (const value of [null, [], Array(1535).fill(1), Array(1536).fill(0), Array(1536),
    Array(1536).fill(NaN), Array(1536).fill(Infinity), Array(1536).fill(1e40), Array(1536).fill("1")]) {
    const { artifact, plans } = fixture(); artifact.records.content_chunks[0].embedding = value;
    assert.throws(() => validateSampleArtifact(artifact, plans), /1536/);
  }
});

test("byte fingerprint refuses even well-shaped relabeled fake vectors", () => {
  const bytes = Buffer.from("completed retained artifact");
  const hash = createHash("sha256").update(bytes).digest("hex");
  checkFingerprint(bytes, hash);
  assert.throws(() => checkFingerprint(Buffer.from("relabeled fake"), hash), /fingerprint/);
});

test("administrative SQL escapes literals, serializes writers and never overwrites", () => {
  const { artifact, plans } = fixture();
  const sql = sampleImportSql(validateSampleArtifact(artifact, plans));
  assert.match(sql, /O''Brien/);
  assert.match(sql, /standard_conforming_strings = on/);
  assert.match(sql, /share row exclusive mode/);
  assert.match(sql, /Partial sample import/);
  assert.match(sql, /t is distinct from e/);
  assert.doesNotMatch(sql, /\b(update|delete|truncate)\b/i);
  assert.ok(sql.startsWith("begin;"));
  assert.ok(sql.endsWith("commit;\n"));
});
