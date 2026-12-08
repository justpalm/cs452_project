// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createOpenAIEmbeddingProvider } from "./openai-embeddings.ts";
import { embedRemote, embeddingConfiguration } from "./embeddings.ts";
import { embedPreparedIngestion } from "./pipeline.ts";

// Every transport in this file is injected; tests never use a key or the network.
const key = "synthetic-test-key-not-a-credential";
const vector = (value) => Array(1536).fill(value);
const payload = () => ({ model: "text-embedding-3-small", usage: { prompt_tokens: 2, total_tokens: 2 },
  data: [{ index: 1, embedding: vector(2) }, { index: 0, embedding: vector(1) }] });

test("OpenAI adapter sends exact inputs/settings only to fixed endpoint, without redirects/retries", async () => {
  let calls = 0;
  const input = ["first\n\nverse", "second 😀"];
  const provider = createOpenAIEmbeddingProvider(key, async (url, options) => {
    calls++;
    assert.equal(url, "https://api.openai.com/v1/embeddings");
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(options.headers.Authorization, `Bearer ${key}`);
    assert.deepEqual(JSON.parse(options.body), { model: "text-embedding-3-small", input,
      dimensions: 1536, encoding_format: "float" });
    return Response.json(payload());
  });
  const result = await embedRemote(input, 1, provider);
  assert.equal(calls, 1);
  assert.deepEqual(result.vectors, [vector(1), vector(2)]);
  assert.deepEqual(result.usage, { prompt_tokens: 2, total_tokens: 2 });
});

test("OpenAI adapter rejects missing credentials, invalid inputs/configs and oversized batches before transport", async () => {
  for (const invalid of [undefined, null, "", "  ", "synthetic key"]) {
    assert.throws(() => createOpenAIEmbeddingProvider(invalid, async () => assert.fail("must not call")), /Configure OPENAI_API_KEY/);
  }
  let calls = 0;
  const provider = createOpenAIEmbeddingProvider(key, async () => { calls++; });
  for (const configuration of [{ ...embeddingConfiguration(1), provider: "Other" },
    { ...embeddingConfiguration(1), dimensions: 1 }]) {
    await assert.rejects(provider.embed({ configuration, input: ["valid"] }), /Unsupported/);
  }
  for (const input of [[], [""], [" a".repeat(8001)], Array(2049).fill("word"), Array(38).fill(" a".repeat(8000))]) {
    await assert.rejects(provider.embed({ configuration: embeddingConfiguration(1), input }), RangeError);
  }
  assert.equal(calls, 0);
});

test("HTTP errors reveal status only; transport/JSON failures are sanitized and never retried", async () => {
  for (const status of [400, 401, 429, 500]) {
    let calls = 0;
    const provider = createOpenAIEmbeddingProvider(key, async () => {
      calls++; return new Response(`sensitive echo ${key}`, { status });
    });
    await assert.rejects(embedRemote(["one"], 1, provider), new RegExp(`HTTP ${status}.*no automatic retry`));
    assert.equal(calls, 1);
  }
  for (const transport of [async () => { throw new Error(key); }, async () => new Response(key)]) {
    const provider = createOpenAIEmbeddingProvider(key, transport);
    await assert.rejects(embedRemote(["one"], 1, provider), (error) =>
      !error.message.includes(key) && error.cause === undefined && /outcome may be uncertain/.test(error.message));
  }
});

test("remote path rejects fake providers and mismatched model/usage or malformed vectors", async () => {
  await assert.rejects(embedRemote(["one"], 1, { execution: "offline-fake", embed() { assert.fail("must not call"); } }), /never fake/);
  const bad = [null, {}, { ...payload(), model: "different-model" },
    { ...payload(), usage: null }, { ...payload(), usage: { prompt_tokens: -1, total_tokens: -1 } },
    { ...payload(), usage: { prompt_tokens: 2.5, total_tokens: 2.5 } },
    { ...payload(), usage: { prompt_tokens: 2, total_tokens: 3 } },
    { ...payload(), data: [{ index: 0, embedding: vector(1) }, { index: 0, embedding: vector(2) }] },
    { ...payload(), data: [{ index: 0, embedding: vector(1) }, { index: 1, embedding: [NaN] }] }];
  for (const body of bad) {
    const provider = createOpenAIEmbeddingProvider(key, async () => Response.json(body));
    await assert.rejects(embedRemote(["one", "two"], 1, provider), RangeError);
  }
});

test("real-path mapping changes only embedding fields; provider failure returns no partial records", async () => {
  const input = ["one", "two"];
  const plan = { input, embeddingModel: 1, records: { publications: [{ id: "publication" }],
    content_chunks: input.map((text, index) => ({ id: `chunk-${index}`, embedding: null,
      content_hash: createHash("sha256").update(text).digest("hex"), embedding_model: 1 })) } };
  const original = structuredClone(plan);
  const result = await embedPreparedIngestion(plan, createOpenAIEmbeddingProvider(key, async () => Response.json(payload())));
  assert.deepEqual(plan, original);
  assert.deepEqual(result.records.content_chunks.map((chunk) => chunk.embedding[0]), [1, 2]);
  assert.deepEqual(result.records.content_chunks.map((chunk) => ({ ...chunk, embedding: null })), plan.records.content_chunks);
  assert.deepEqual(result.records.publications, plan.records.publications);
  await assert.rejects(embedPreparedIngestion(plan, createOpenAIEmbeddingProvider(key, async () => { throw new Error("test failure"); })));
  assert.deepEqual(plan, original);
});
