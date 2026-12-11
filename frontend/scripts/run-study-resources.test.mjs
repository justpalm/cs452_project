// AI-assisted: see AI-ATTRIBUTION.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkpointedStudyEmbeddings, studyBatches } from './run-study-resources.mjs';

const inputs = [{ chunkId: 'test-a', path: 'gs/test', text: 'Faith.', tokens: 2 }];
const result = { execution: 'remote', model: 'text-embedding-3-small',
  usage: { prompt_tokens: 2, total_tokens: 2 }, vectors: [Array(1536).fill(0.1)] };
async function folder(t) {
  const path = await mkdtemp(join(tmpdir(), 'study-runner-test-'));
  assert.ok(path.startsWith(join(tmpdir(), 'study-runner-test-')), 'Cleanup target must stay in the test temporary directory');
  t.after(() => rm(path, { recursive: true, force: true }));
  return path;
}

test('dry check never invokes the injected provider', async t => {
  const output = await folder(t);
  const report = await checkpointedStudyEmbeddings({ inputs, output, execute: false, embed: () => assert.fail('Paid call') });
  assert.equal(report.totalTokens, 2);
  await assert.rejects(readFile(join(output, 'plan.json')), { code: 'ENOENT' });
});

test('explicit cap is required and enforced before requests', async t => {
  const output = await folder(t);
  for (const maxTokens of [undefined, 1, NaN, 1.5]) {
    await assert.rejects(checkpointedStudyEmbeddings({ inputs, output, execute: true, maxTokens,
      embed: () => assert.fail('Paid call') }), /max-tokens/);
  }
});

test('successful checkpoint is validated and reused without a second request', async t => {
  const output = await folder(t);
  let calls = 0;
  const options = { inputs, output, execute: true, maxTokens: 2, embed: async () => { calls++; return result; } };
  await checkpointedStudyEmbeddings(options);
  const saved = await readFile(join(output, '00000.json'), 'utf8');
  await checkpointedStudyEmbeddings(options);
  assert.equal(calls, 1);
  assert.equal(await readFile(join(output, '00000.json'), 'utf8'), saved);
});

test('uncertain outcome retains reservation and prevents an automatic retry', async t => {
  const output = await folder(t);
  let calls = 0;
  const options = { inputs, output, execute: true, maxTokens: 2, embed: async () => { calls++; throw new Error('Uncertain'); } };
  await assert.rejects(checkpointedStudyEmbeddings(options), /Uncertain/);
  await assert.rejects(checkpointedStudyEmbeddings(options), /reservation/);
  assert.equal(calls, 1);
  assert.ok(await readFile(join(output, '00000.pending'), 'utf8'));
});

test('invalid vectors are not checkpointed as successful', async t => {
  const output = await folder(t);
  await assert.rejects(checkpointedStudyEmbeddings({ inputs, output, execute: true, maxTokens: 2,
    embed: async () => ({ ...result, vectors: [[0]] }) }), /vector/);
  await assert.rejects(readFile(join(output, '00000.json')), { code: 'ENOENT' });
});

test('local provider setup failure does not create an uncertain paid reservation', async t => {
  const output = await folder(t);
  await assert.rejects(checkpointedStudyEmbeddings({ inputs, output, execute: true, maxTokens: 2,
    beforeExecute: () => { throw new Error('Local configuration missing'); }, embed: () => assert.fail('Paid call') }), /configuration/);
  await assert.rejects(readFile(join(output, '00000.pending')), { code: 'ENOENT' });
});

test('changed input rejects existing checkpoints before another request', async t => {
  const output = await folder(t);
  await checkpointedStudyEmbeddings({ inputs, output, execute: true, maxTokens: 2, embed: async () => result });
  await assert.rejects(checkpointedStudyEmbeddings({ inputs: [{ ...inputs[0], text: 'Changed.' }], output,
    execute: true, maxTokens: 2, embed: () => assert.fail('Paid call') }), /mismatch/);
});

test('all reservations are checked before spending on an earlier batch', async t => {
  const output = await folder(t);
  const many = Array.from({ length: 101 }, (_, i) => ({ ...inputs[0], chunkId: String(i) }));
  await writeFile(join(output, '00001.pending'), '{}');
  await assert.rejects(checkpointedStudyEmbeddings({ inputs: many, output, execute: true, maxTokens: 202,
    embed: () => assert.fail('Paid call') }), /reservation/);
});

test('batches bound both request input count and token volume', () => {
  const many = Array.from({ length: 101 }, (_, i) => ({ ...inputs[0], chunkId: String(i) }));
  assert.deepEqual(studyBatches(many).map(b => b.batch.length), [100, 1]);
  assert.deepEqual(studyBatches(many.slice(0, 20).map(x => ({ ...x, tokens: 8000 }))).map(b => b.batch.length), [12, 8]);
});
