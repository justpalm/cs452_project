// AI-assisted: see AI-ATTRIBUTION.md
import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkEmbeddingInputs } from '../src/server/ingestion/embeddings.ts';
import { checkpointedEntryEmbeddings } from './run-study-resource-entries.mjs';

const text = 'Bible Dictionary — Faith\n\nFaith is trust.';
const inputs = [{ chunkId: 'entry-faith', path: 'bd/faith', startUnit: 1, endUnit: 1,
  contentHash: 'a'.repeat(64), text, tokens: checkEmbeddingInputs([text], 7)[0] }];
const provider = async () => ({
  execution: 'remote',
  async embed({ input, configuration }) {
    return { model: configuration.model, usage: { prompt_tokens: inputs[0].tokens,
      total_tokens: inputs[0].tokens },
    data: input.map((_, index) => ({ index, embedding: Array(1536).fill(0.25) })) };
  },
});

test('check mode is offline and a short cap stops before provider setup', async () => {
  const output = await mkdtemp(join(tmpdir(), 'study-entry-runner-'));
  let providers = 0;
  try {
    await checkpointedEntryEmbeddings({ inputs, reused: [], output, execute: false,
      providerFactory: async () => { providers += 1; return provider(); } });
    assert.deepEqual(await readdir(output), []);
    await assert.rejects(checkpointedEntryEmbeddings({ inputs, reused: [], output, execute: true,
      maxTokens: inputs[0].tokens - 1,
      providerFactory: async () => { providers += 1; return provider(); } }), /max-tokens/);
    assert.equal(providers, 0);
    assert.deepEqual(await readdir(output), []);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

test('successful checkpoint is validated and reused without a second provider call', async () => {
  const output = await mkdtemp(join(tmpdir(), 'study-entry-runner-'));
  let calls = 0;
  try {
    const makeProvider = async () => {
      calls += 1;
      return provider();
    };
    const first = await checkpointedEntryEmbeddings({ inputs, reused: [], output, execute: true,
      maxTokens: inputs[0].tokens, providerFactory: makeProvider });
    assert.equal(first.completedBatches, 1);
    assert.equal(calls, 1);
    const saved = JSON.parse(await readFile(join(output, '00000.json'), 'utf8'));
    assert.equal(saved.entries[0].chunkId, inputs[0].chunkId);
    const second = await checkpointedEntryEmbeddings({ inputs, reused: [], output, execute: true,
      maxTokens: inputs[0].tokens, providerFactory: makeProvider });
    assert.equal(second.completedBatches, 1);
    assert.equal(calls, 1);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});

test('an uncertain reservation blocks provider setup and automatic retry', async () => {
  const output = await mkdtemp(join(tmpdir(), 'study-entry-runner-'));
  let providers = 0;
  try {
    await writeFile(join(output, '00000.pending'), '{"startedAt":"unknown"}\n');
    await assert.rejects(checkpointedEntryEmbeddings({ inputs, reused: [], output, execute: true,
      maxTokens: inputs[0].tokens,
      providerFactory: async () => { providers += 1; return provider(); } }), /Uncertain paid outcome/);
    assert.equal(providers, 0);
  } finally {
    await rm(output, { recursive: true, force: true });
  }
});
