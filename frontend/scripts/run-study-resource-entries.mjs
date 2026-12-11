// AI-assisted: see AI-ATTRIBUTION.md
import { access, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { checkEmbeddingInputs, embedRemote } from '../src/server/ingestion/embeddings.ts';
import { createOpenAIEmbeddingProvider } from '../src/server/ingestion/openai-embeddings.ts';
import { validateCheckpoint } from './embed-scripture-expansion.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const data = join(root, 'data');
const configurationId = 7;
const inventoryHash = 'ff13454673560403ebe9f36a5380270f6e306a06bcebd0c37f998f3aa435ec7e';
const sourceCatalogueSha256 = '3f4e267e3224ed447676bf23a28703aa69cb2cab026ebb6c035bb7d758a27412';
const entryCatalogueSha256 = '9946b7b2a18e9593151ea138cca42c4aeeb8639e4f8a4a089499608e9ef2f80b';
const sections = { bd: 1275, gs: 958, jst: 109 };
const hash = value => createHash('sha256').update(value).digest('hex');
const json = value => JSON.stringify(value) + '\n';

async function exists(path) {
  try { await access(path); return true; } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function saveOnce(path, value) {
  const bytes = json(value);
  if (await exists(path)) {
    if (await readFile(path, 'utf8') !== bytes) throw new Error('Retained artifact conflict: ' + path);
    return;
  }
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, bytes, { flag: 'wx' });
}

function batches(inputs) {
  const result = [];
  let batch = [], tokens = 0;
  for (const input of inputs) {
    if (batch.length && (batch.length >= 100 || tokens + input.tokens > 100000)) {
      result.push({ name: String(result.length).padStart(5, '0'), batch });
      batch = [];
      tokens = 0;
    }
    batch.push(input);
    tokens += input.tokens;
  }
  if (batch.length) result.push({ name: String(result.length).padStart(5, '0'), batch });
  return result;
}

async function loadCatalogue(path, expectedHash) {
  const bytes = await readFile(path);
  if (hash(bytes) !== expectedHash) throw new Error('Pinned catalogue hash mismatch: ' + path);
  return JSON.parse(bytes.toString('utf8'));
}

function validateEntryCatalogue(catalogue) {
  if (catalogue.inventoryHash !== inventoryHash || catalogue.pages.length !== 2342) {
    throw new Error('Incomplete entry-oriented catalogue');
  }
  const counts = { bd: 0, gs: 0, jst: 0 };
  const ordinals = { bd: new Set(), gs: new Set(), jst: new Set() };
  const paths = new Set();
  const inputs = [];
  for (const page of catalogue.pages) {
    const section = page.path.split('/')[0];
    if (!Object.hasOwn(sections, section) || page.book !== section ||
        !Number.isSafeInteger(page.chapter) || page.chapter < 1 ||
        ordinals[section].has(page.chapter) || !page.title || !Array.isArray(page.units) ||
        !Array.isArray(page.chunks) || paths.has(page.path)) throw new Error('Invalid entry page');
    paths.add(page.path);
    counts[section] += 1;
    ordinals[section].add(page.chapter);
    let next = 1;
    for (const chunk of page.chunks) {
      if (chunk.start_unit !== next || !Number.isSafeInteger(chunk.end_unit) || chunk.end_unit < next ||
          chunk.end_unit > page.units.length || !Number.isSafeInteger(chunk.paragraph_count) ||
          chunk.paragraph_count < 0 || chunk.paragraph_count > 2 ||
          hash(chunk.text) !== chunk.content_hash) throw new Error('Invalid entry chunk: ' + page.path);
      const units = page.units.slice(chunk.start_unit - 1, chunk.end_unit);
      const body = units.map(unit => unit.text).join('\n\n');
      if (units.length !== chunk.end_unit - chunk.start_unit + 1 ||
          units.some((unit, index) => unit.number !== chunk.start_unit + index) ||
          chunk.start_anchor !== units[0].anchor || chunk.end_anchor !== units.at(-1).anchor ||
          !chunk.text.endsWith('\n\n' + body) ||
          (chunk.paragraph_count === 0 && units.length !== 1)) {
        throw new Error('Entry chunk source/locator mismatch: ' + page.path);
      }
      const content = chunk.text;
      const tokens = checkEmbeddingInputs([content], configurationId)[0];
      const chunkId = hash(JSON.stringify(['study-resources-entry-v1', page.path,
        chunk.start_unit, chunk.end_unit, chunk.content_hash]));
      inputs.push({ chunkId, path: page.path, book: page.book, chapter: page.chapter,
        startUnit: chunk.start_unit, endUnit: chunk.end_unit, startAnchor: chunk.start_anchor,
        endAnchor: chunk.end_anchor, contentHash: chunk.content_hash, text: content, tokens });
      next = chunk.end_unit + 1;
    }
    if (next !== page.units.length + 1) throw new Error('Incomplete entry unit coverage: ' + page.path);
  }
  for (const [section, count] of Object.entries(sections)) {
    if (counts[section] !== count || ordinals[section].size !== count ||
        Array.from({ length: count }, (_, index) => index + 1).some(number => !ordinals[section].has(number))) {
      throw new Error('Unexpected section count or entry ordinal: ' + section);
    }
  }
  return inputs;
}

async function loadLegacyVectors() {
  const legacy = await loadCatalogue(join(data, 'imports/study-resources-v1/catalogue.json'), sourceCatalogueSha256);
  if (legacy.pages.length !== 8930) throw new Error('Unexpected legacy Study Resources catalogue size');
  const oldInputs = [];
  for (const page of legacy.pages) {
    for (const chunk of page.chunks) {
      if (hash(chunk.text) !== chunk.content_hash) throw new Error('Legacy chunk hash mismatch');
      const chunkId = hash(JSON.stringify([page.path, chunk.start_unit, chunk.end_unit, chunk.content_hash]));
      const tokens = checkEmbeddingInputs([chunk.text], 6)[0];
      oldInputs.push({ chunkId, path: page.path, startUnit: chunk.start_unit, endUnit: chunk.end_unit,
        contentHash: chunk.content_hash, text: chunk.text, tokens });
    }
  }
  const planPath = join(data, 'embeddings/study-resources-semantic-v4/plan.json');
  const plan = JSON.parse(await readFile(planPath, 'utf8'));
  if (plan.configurationId !== 6 || plan.inventoryHash !== inventoryHash ||
      plan.inputHash !== hash(JSON.stringify(oldInputs)) || plan.chunks !== 14499 ||
      plan.totalTokens !== oldInputs.reduce((total, input) => total + input.tokens, 0)) {
    throw new Error('Legacy embedding plan does not match retained inputs');
  }
  const vectors = new Map();
  let duplicateVectorDifferences = 0;
  for (const batch of batches(oldInputs)) {
    const path = join(data, 'embeddings/study-resources-semantic-v4', batch.name + '.json');
    const saved = JSON.parse(await readFile(path, 'utf8'));
    validateCheckpoint(saved, batch.batch, 6);
    if (saved.usage.prompt_tokens !== batch.batch.reduce((total, input) => total + input.tokens, 0)) {
      throw new Error('Legacy checkpoint token usage mismatch');
    }
    saved.entries.forEach((entry, index) => {
      const text = batch.batch[index].text;
      const prior = vectors.get(text);
      if (prior && JSON.stringify(prior.embedding) !== JSON.stringify(entry.embedding)) {
        duplicateVectorDifferences += 1;
      } else if (!prior) {
        vectors.set(text, { chunkId: entry.chunkId, embedding: entry.embedding });
      }
    });
  }
  if (vectors.size < 1 || oldInputs.length !== 14499) throw new Error('Legacy vector inventory is incomplete');
  return { vectors, chunks: oldInputs.length, tokens: plan.totalTokens, duplicateVectorDifferences };
}

function newBatches(inputs) {
  return batches(inputs);
}

export async function planEntryEmbeddings() {
  const catalogue = await loadCatalogue(join(data, 'imports/study-resources-entry-v1/catalogue.json'), entryCatalogueSha256);
  const inputs = validateEntryCatalogue(catalogue);
  const legacy = await loadLegacyVectors();
  const reused = [], missing = [];
  for (const input of inputs) {
    const source = legacy.vectors.get(input.text);
    if (source) reused.push({ chunkId: input.chunkId, sourceChunkId: source.chunkId, embedding: source.embedding });
    else missing.push(input);
  }
  const totalTokens = missing.reduce((total, input) => total + input.tokens, 0);
  return {
    catalogue,
    inputs,
    reused,
    missing,
    report: {
      configurationId,
      inventoryHash,
      catalogueSha256: entryCatalogueSha256,
      chunks: inputs.length,
      reusedChunks: reused.length,
      newChunks: missing.length,
      newTokens: totalTokens,
      estimatedUSD: Number((totalTokens / 1_000_000 * 0.02).toFixed(4)),
      legacyChunksValidated: legacy.chunks,
      legacyTokensValidated: legacy.tokens,
      legacyDuplicateVectorDifferences: legacy.duplicateVectorDifferences,
      inputHash: hash(JSON.stringify(inputs)),
    },
  };
}

export async function checkpointedEntryEmbeddings({ inputs, reused, output, maxTokens, execute, providerFactory }) {
  const totalTokens = inputs.reduce((total, input) => total + input.tokens, 0);
  if (execute && (!Number.isSafeInteger(maxTokens) || maxTokens < totalTokens)) {
    throw new Error('Explicit --max-tokens must cover the exact new-vector token total');
  }
  const work = newBatches(inputs);
  const ready = new Set();
  for (const item of work) {
    const path = join(output, item.name + '.json');
    if (await exists(path)) {
      const saved = JSON.parse(await readFile(path, 'utf8'));
      validateCheckpoint(saved, item.batch, configurationId);
      if (saved.usage.prompt_tokens !== item.batch.reduce((total, input) => total + input.tokens, 0)) {
        throw new Error('Entry checkpoint token usage mismatch');
      }
      ready.add(item.name);
    } else if (await exists(join(output, item.name + '.pending'))) {
      throw new Error('Uncertain paid outcome; investigate reservation ' + item.name);
    }
  }
  const plan = { configurationId, inputHash: hash(JSON.stringify(inputs)), chunks: inputs.length,
    totalTokens, batches: work.length, reusedChunks: reused.length };
  if (execute) {
    await saveOnce(join(output, 'plan.json'), plan);
    await saveOnce(join(output, 'reused-vectors.json'), { configurationId, entries: reused });
  }
  const report = { ...plan, completedBatches: ready.size,
    estimatedUSD: Number((totalTokens / 1_000_000 * 0.02).toFixed(4)) };
  if (!execute || ready.size === work.length) return report;
  await mkdir(output, { recursive: true });
  const provider = await providerFactory();
  for (const item of work) {
    if (ready.has(item.name)) continue;
    const pending = join(output, item.name + '.pending');
    await writeFile(pending, json({ inputHash: hash(JSON.stringify(item.batch)), startedAt: new Date().toISOString() }),
      { flag: 'wx' });
    const result = await embedRemote(item.batch.map(input => input.text), configurationId, provider);
    const saved = { inputHash: hash(JSON.stringify(item.batch)), configurationId,
      execution: result.execution, model: result.model, usage: result.usage,
      entries: item.batch.map((input, index) => ({ chunkId: input.chunkId, embedding: result.vectors[index] })) };
    validateCheckpoint(saved, item.batch, configurationId);
    if (saved.usage.prompt_tokens !== item.batch.reduce((total, input) => total + input.tokens, 0)) {
      throw new Error('Provider token usage differs from exact entry inputs');
    }
    await writeFile(join(output, item.name + '.json'), json(saved), { flag: 'wx' });
    await unlink(pending);
    ready.add(item.name);
    console.log(JSON.stringify({ completedBatches: ready.size, totalBatches: work.length }));
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  return { ...report, completedBatches: ready.size };
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args[0] ?? '--check';
  if (!['--check', '--embed'].includes(mode) ||
      (args.length > 1 && !(args.length === 3 && args[1] === '--max-tokens' && mode === '--embed'))) {
    throw new Error('Use --check or --embed --max-tokens N');
  }
  const execute = mode === '--embed';
  const maxTokens = args.length === 3 ? Number(args[2]) : undefined;
  if (execute && (!Number.isSafeInteger(maxTokens) || maxTokens <= 0)) {
    throw new Error('Paid execution requires a positive integer --max-tokens N');
  }
  const plan = await planEntryEmbeddings();
  console.log(JSON.stringify(plan.report));
  const output = join(data, 'embeddings/study-resources-entry-v1');
  const result = await checkpointedEntryEmbeddings({
    inputs: plan.missing,
    reused: plan.reused,
    output,
    maxTokens,
    execute,
    providerFactory: async () => {
      delete process.env.OPENAI_API_KEY;
      process.loadEnvFile(process.env.GOSPEL_ENV_FILE ?? join(root, 'frontend/.env.local'));
      return createOpenAIEmbeddingProvider(process.env.OPENAI_API_KEY);
    },
  });
  console.log(JSON.stringify(result));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
