// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { validateCheckpoint, embeddingBatches } from "./embed-scripture-expansion.mjs";

test("checkpoint rejects wrong identity/configuration and malformed vectors", () => {
  const batch = [{ chunkId: "one", text: "Source text.", configurationId: 1, tokens: 3 }];
  const saved = { inputHash: createHash("sha256").update(JSON.stringify(batch)).digest("hex"),
    configurationId: 1, model: "text-embedding-3-small", execution: "remote",
    usage: { prompt_tokens: 3, total_tokens: 3 }, entries: [{ chunkId: "one", embedding: Array(1536).fill(0.1) }] };
  validateCheckpoint(saved, batch, 1);
  for (const change of [s => { s.entries[0].chunkId = "other"; }, s => { s.execution = "offline-fake"; },
    s => { s.entries[0].embedding.fill(0); }, s => { s.entries[0].embedding[0] = Infinity; },
    s => { s.entries[0].embedding.pop(); }, s => { s.inputHash = "changed"; }]) {
    const altered = structuredClone(saved); change(altered);
    assert.throws(() => validateCheckpoint(altered, batch, 1));
  }
});
test("batching covers each input once without mixing processing configurations", () => {
  const inputs = Array.from({ length: 207 }, (_, i) => ({ chunkId: String(i), configurationId: i % 2 ? 1 : 3 }));
  const batches = embeddingBatches(inputs);
  assert.equal(new Set(batches.flatMap(b => b.batch.map(i => i.chunkId))).size, 207);
  assert.ok(batches.every(b => b.batch.length <= 100 && b.batch.every(i => i.configurationId === b.configurationId)));
});
