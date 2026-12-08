// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { countEmbeddingTokens, checkEmbeddingInputs, embedOffline } from "./embeddings.ts";
import { prepareOfflineEmbeddings } from "./pipeline.ts";
import { localSamples } from "./samples.ts";
import { scriptureChunkingStrategy } from "./scripture-chunks.ts";

// Deliberately synthetic test double, never exported as a real adapter or persisted.
const vector = (value) => Array(1536).fill(value);
const fake = (embed = async ({ input }) => ({
  data: input.map((_, index) => ({ index, embedding: vector(index + 1) })).reverse(),
})) => ({ execution: "offline-fake", embed });

test("cl100k_base matches published OpenAI cookbook examples, including multilingual text", () => {
  for (const [text, expected] of [["antidisestablishmentarianism", 6], ["2 + 2 = 4", 7], ["お誕生日おめでとう", 9]]) {
    assert.equal(countEmbeddingTokens(text), expected);
  }
  assert.ok(countEmbeddingTokens("<|endoftext|>") > 1, "source spelling is ordinary text, not a control token");
});

test("exact 8000-token ceiling is inclusive; empty, invalid and oversized inputs never invoke provider", async () => {
  const atLimit = " a".repeat(8000);
  assert.deepEqual(checkEmbeddingInputs([atLimit], 1), [8000]);
  assert.deepEqual(checkEmbeddingInputs([atLimit], 2), [8000]);
  let calls = 0;
  const provider = fake(async () => { calls++; throw new Error("must not call"); });
  for (const input of [[], [""], [" \n\t"], [null], [undefined], Array(1), ["valid", atLimit + " a"]]) {
    await assert.rejects(embedOffline(input, 1, provider), RangeError);
  }
  await assert.rejects(embedOffline(["valid"], 999, provider), /Unknown embedding/);
  assert.equal(calls, 0);
  const result = await embedOffline([atLimit], 1, fake());
  assert.deepEqual(result.tokenCounts, [8000]);
});

test("request preserves exact input/settings; explicit indices restore input order and vectors are copied", async () => {
  const input = ["  untrimmed\n\npassage 😀  ", "Second passage"];
  let response;
  const result = await embedOffline(input, 2, fake(async (request) => {
    assert.deepEqual(request.input, input);
    assert.ok(Object.isFrozen(request) && Object.isFrozen(request.input));
    assert.equal(request.configuration.model, "text-embedding-3-small");
    assert.equal(request.configuration.dimensions, 1536);
    assert.equal(request.configuration.encoding_format, "float");
    response = { data: [{ index: 1, embedding: vector(-0.5) }, { index: 0, embedding: vector(0.25) }] };
    return response;
  }));
  assert.equal(result.execution, "offline-fake");
  assert.deepEqual(result.vectors, [vector(0.25), vector(-0.5)]);
  response.data[0].embedding[0] = 99;
  assert.equal(result.vectors[1][0], -0.5);
});

test("malformed response envelopes/counts and absent/duplicate/invalid indices reject the entire result", async () => {
  const good = { index: 0, embedding: vector(1) };
  for (const response of [null, {}, { data: null }, { data: [] }, { data: [good] },
    { data: [good, good] }, { data: [good, null] }, { data: [good, { embedding: vector(2) }] },
    ...[-1, 2, 0.5, NaN, Infinity, "1"].map((index) => ({ data: [good, { index, embedding: vector(2) }] }))]) {
    await assert.rejects(embedOffline(["first", "second"], 1, fake(async () => response)), RangeError);
  }
});

test("wrong dimensions, nonfinite/nonnumeric values, sparse arrays and encoded vectors reject after a valid entry", async () => {
  const badVectors = [null, "base64", [], vector(1).slice(1), [...vector(1), 1], new Float32Array(1536), Array(1536)];
  for (const value of [NaN, Infinity, -Infinity, "0", null, undefined]) {
    const bad = vector(1); bad[1535] = value; badVectors.push(bad);
  }
  for (const bad of badVectors) {
    await assert.rejects(embedOffline(["first", "second"], 1, fake(async () => ({ data: [
      { index: 0, embedding: vector(1) }, { index: 1, embedding: bad },
    ] }))), /1536 finite numeric/);
  }
});

test("provider exceptions propagate, remote providers are refused without invocation", async () => {
  const failure = new Error("Synthetic provider failure");
  await assert.rejects(embedOffline(["first"], 1, fake(async () => { throw failure; })), (error) => error === failure);
  let called = false;
  await assert.rejects(embedOffline(["first"], 1, { execution: "remote", async embed() { called = true; } }), /explicitly fake/);
  assert.equal(called, false);
});

test("oversized whole unit fails coordinator before fake provider, without splitting or truncating", async () => {
  let called = false;
  await assert.rejects(prepareOfflineEmbeddings({
    parser: { version: 1, parse: () => ({
      publication: { title: "Synthetic", publication_type: "scripture", author: null,
        source_url: "https://example.org/chapter", fetch_url: null, language: "eng", edition: null,
        scripture_type: "bofm", scripture_book: "moro", scripture_chapter_or_section: 7, speech_date: null },
      units: [{ number: 1, text: "a ".repeat(8001).trim(), boundary: "chapter", anchor: null }], expectedUnitCount: 1,
    }) }, input: undefined, chunker: scriptureChunkingStrategy, embeddingModel: 1,
    identity: {}, provider: fake(async () => { called = true; }),
  }), /exceeds 8000/);
  assert.equal(called, false);
});

test("both actual offline sample adapters rehearse 37 chunks; null-vector JSON remains byte-identical", async (t) => {
  let total = 0;
  for (const [name, sample] of Object.entries(localSamples)) {
    const path = new URL(`../../../../data/samples/${name}/chunks.json`, import.meta.url);
    const before = await readFile(path);
    const expected = JSON.parse(before);
    let passages;
    const result = await prepareOfflineEmbeddings({ ...sample, input: undefined,
      identity: { ...sample, createdAt: expected.publications[0].created_at },
      provider: fake(async ({ input }) => {
        passages = input;
        return { data: input.map((_, index) => ({ index, embedding: vector(index + 1) })).reverse() };
      }),
    });
    assert.deepEqual(result.records, expected);
    assert.ok(result.records.content_chunks.every((chunk) => chunk.embedding === null));
    assert.deepEqual(result.rehearsal.chunkIds, expected.content_chunks.map((chunk) => chunk.id));
    result.records.content_chunks.forEach((chunk, index) => {
      assert.equal(chunk.content_hash, createHash("sha256").update(passages[index]).digest("hex"));
      assert.equal(result.rehearsal.vectors[index][0], index + 1);
    });
    assert.deepEqual(await readFile(path), before);
    total += result.rehearsal.vectors.length;
    t.diagnostic(`${name}: ${result.rehearsal.vectors.length} fake vectors in memory only; ${result.rehearsal.tokenCounts.reduce((a, b) => a + b, 0)} tokens; max ${Math.max(...result.rehearsal.tokenCounts)}`);
  }
  assert.equal(total, 37);
});
