// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, writeFile, mkdir, unlink, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { checkEmbeddingInputs, embedRemote } from '../src/server/ingestion/embeddings.ts';
import { createOpenAIEmbeddingProvider } from '../src/server/ingestion/openai-embeddings.ts';
import { validateCheckpoint } from './embed-scripture-expansion.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const data = join(root, 'data');
const configurationId = 6;
const inventoryHash = 'ff13454673560403ebe9f36a5380270f6e306a06bcebd0c37f998f3aa435ec7e';
const hash = value => createHash('sha256').update(value).digest('hex');
const sections = ['gs', 'tg', 'bd', 'triple-index', 'bofm/reference', 'bible-reference/1', 'bible-chron', 'harmony', 'jst', 'quad/quad/abbreviations'];
const excluded = new Set(['bible-maps', 'bible-photos', 'history-maps', 'history-photos']);

async function exists(path) {
  try { await access(path); return true; } catch (e) { if (e.code === 'ENOENT') return false; throw e; }
}

async function saveOnce(path, value) {
  const bytes = JSON.stringify(value) + '\n';
  if (await exists(path)) {
    if (await readFile(path, 'utf8') !== bytes) throw new Error('Retained artifact conflict: ' + path);
    return;
  }
  await writeFile(path, bytes, { flag: 'wx' });
}

export async function loadStudyInputs() {
  const collection = join(data, 'collections/study-resources-text-v2');
  const rawInventory = await readFile(join(collection, 'inventory.json'));
  if (hash(rawInventory) !== inventoryHash) throw new Error('Pinned inventory changed; review before continuing');
  const inventory = JSON.parse(rawInventory);
  const inputs = [], missing = [], issues = [];
  const auditPath = join(data, 'preparations/study-resources-semantic-v4/audit.json');
  if (!await exists(auditPath)) issues.push('Full preparation audit missing');
  else {
    const audit = JSON.parse(await readFile(auditPath, 'utf8'));
    if (audit.expectedPages !== inventory.length || audit.missingPages || audit.failures?.length || audit.needsReview?.length) {
      issues.push('Full preparation audit is incomplete or has unresolved failures');
    }
  }
  for (const entry of inventory) {
    if (excluded.has(entry.path.split('/')[0]) || !sections.includes(entry.section)) throw new Error('Out-of-scope inventory');
    const name = entry.path.replaceAll('/', '__');
    const preparedPath = join(data, 'preparations/study-resources-semantic-v4/pages', name + '.json');
    const collectedPath = join(collection, 'pages', name + '.json');
    if (!await exists(preparedPath) || !await exists(collectedPath)) { missing.push(entry.path); continue; }
    const page = JSON.parse(await readFile(preparedPath, 'utf8'));
    const collected = JSON.parse(await readFile(collectedPath, 'utf8'));
    const raw = await readFile(join(data, 'sources/study-resources-v1/pages', name + '.html'));
    const receipt = JSON.parse(await readFile(join(data, 'sources/study-resources-v1/pages', name + '.receipt.json'), 'utf8'));
    const sourceHash = hash(raw);
    if (page.path !== entry.path || collected.path !== entry.path || page.section !== entry.section ||
        page.htmlSha256 !== sourceHash || collected.htmlSha256 !== sourceHash || receipt.sha256 !== sourceHash ||
        receipt.url !== `https://beta.churchofjesuschrist.org/study/scriptures/${entry.path}?lang=eng`) throw new Error('Source/preparation integrity mismatch');
    if (page.status !== 'prepared-candidate' || page.issues.length) issues.push(entry.path);
    let next = 1;
    for (const chunk of page.chunks) {
      if (chunk.start_unit !== next || !Number.isSafeInteger(chunk.end_unit) || chunk.end_unit < next ||
          hash(chunk.text) !== chunk.content_hash) throw new Error('Chunk integrity mismatch');
      const core = page.units.slice(chunk.start_unit - 1, chunk.end_unit);
      const body = core.map(unit => unit.text).join('\n\n');
      if (core.length !== chunk.end_unit - chunk.start_unit + 1 ||
          core.some((unit, i) => unit.number !== chunk.start_unit + i) ||
          (chunk.text !== body && !chunk.text.endsWith('\n\n' + body))) throw new Error('Citation units differ from hashed embedding text');
      next = chunk.end_unit + 1;
      const tokens = checkEmbeddingInputs([chunk.text], configurationId)[0];
      const chunkId = hash(JSON.stringify([entry.path, chunk.start_unit, chunk.end_unit, chunk.content_hash]));
      inputs.push({ chunkId, path: entry.path, startUnit: chunk.start_unit, endUnit: chunk.end_unit,
        contentHash: chunk.content_hash, text: chunk.text, tokens });
    }
    if (next !== page.units.length + 1) throw new Error('Incomplete unit coverage');
  }
  return { inputs, missing, issues, expectedPages: inventory.length };
}

export function studyBatches(inputs) {
  const batches = [];
  let batch = [], tokens = 0;
  for (const input of inputs) {
    if (batch.length && (batch.length >= 100 || tokens + input.tokens > 100000)) {
      batches.push(batch); batch = []; tokens = 0;
    }
    batch.push(input); tokens += input.tokens;
  }
  if (batch.length) batches.push(batch);
  return batches.map((batch, i) => ({ name: String(i).padStart(5, '0'), batch }));
}

/** Injected execution is used only by offline tests. No retries or credential reads here. */
export async function checkpointedStudyEmbeddings({ inputs, output, maxTokens, execute, embed, beforeExecute }) {
  const totalTokens = inputs.reduce((n, input) => n + input.tokens, 0);
  if (execute && (!Number.isSafeInteger(maxTokens) || maxTokens < totalTokens)) throw new Error('Explicit --max-tokens must cover the full validated plan');
  const batches = studyBatches(inputs);
  const ready = new Set();
  // Validate every existing checkpoint/reservation before any provider request.
  for (const item of batches) {
    const file = join(output, item.name + '.json');
    if (await exists(file)) {
      const saved = JSON.parse(await readFile(file, 'utf8'));
      validateCheckpoint(saved, item.batch, configurationId);
      if (saved.usage.prompt_tokens !== item.batch.reduce((n, b) => n + b.tokens, 0)) throw new Error('Checkpoint token usage mismatch');
      ready.add(item.name);
    } else if (await exists(join(output, item.name + '.pending'))) {
      throw new Error('Uncertain paid outcome; investigate reservation ' + item.name + ' before retrying');
    }
  }
  const plan = { configurationId, inventoryHash, inputHash: hash(JSON.stringify(inputs)), chunks: inputs.length, totalTokens };
  if (await exists(join(output, 'plan.json'))) await saveOnce(join(output, 'plan.json'), plan);
  const report = { ...plan, completedBatches: ready.size, batches: batches.length,
    estimatedUSD: totalTokens / 1000000 * 0.02, assumedUSDPerMillion: 0.02 };
  if (!execute || ready.size === batches.length) return report;
  await mkdir(output, { recursive: true });
  await saveOnce(join(output, 'plan.json'), plan);
  // Local credential/configuration failures occur before reserving a paid request.
  await beforeExecute?.();
  for (const item of batches) {
    if (ready.has(item.name)) continue;
    const pending = join(output, item.name + '.pending');
    await writeFile(pending, JSON.stringify({ inputHash: hash(JSON.stringify(item.batch)), startedAt: new Date().toISOString() }), { flag: 'wx' });
    const result = await embed(item.batch.map(input => input.text));
    const saved = { inputHash: hash(JSON.stringify(item.batch)), configurationId,
      execution: result.execution, model: result.model, usage: result.usage,
      entries: item.batch.map((entry, i) => ({ chunkId: entry.chunkId, embedding: result.vectors[i] })) };
    validateCheckpoint(saved, item.batch, configurationId);
    if (saved.usage.prompt_tokens !== item.batch.reduce((n, b) => n + b.tokens, 0)) throw new Error('Provider usage differs from exact input tokens');
    await saveOnce(join(output, item.name + '.json'), saved);
    await unlink(pending);
    ready.add(item.name);
    console.log(JSON.stringify({ savedBatches: ready.size, totalBatches: batches.length }));
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  return { ...report, completedBatches: ready.size };
}

function python(script, args = []) {
  return new Promise((resolve, reject) => {
    const child = spawn('python', ['-B', join(root, 'frontend/scripts', script), ...args], { stdio: 'inherit', windowsHide: true });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(script + ' stopped; retained checkpoints are reusable')));
    // Keep parent/child cancellation together when the user presses Ctrl+C.
    const stop = () => {
      if (process.platform === 'win32') spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
      else child.kill();
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    child.once('exit', () => { process.removeListener('SIGINT', stop); process.removeListener('SIGTERM', stop); });
  });
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args[0] ?? '--check';
  if (!['--check', '--collect', '--prepare', '--embed', '--run'].includes(mode) ||
      (args.length > 1 && !(args.length === 3 && args[1] === '--max-tokens' && ['--run', '--embed'].includes(mode)))) {
    throw new Error('Use --check (offline default), --collect, --prepare, --embed --max-tokens N, or --run --max-tokens N');
  }
  const paid = mode === '--embed' || mode === '--run';
  const maxTokens = args.length === 3 ? Number(args[2]) : undefined;
  if (paid && (!Number.isSafeInteger(maxTokens) || maxTokens <= 0)) throw new Error('Paid execution requires a positive integer --max-tokens N');
  if (mode === '--collect' || mode === '--run') for (const section of sections) await python('collect-study-resources.py', ['--fetch', '--section', section]);
  if (mode === '--prepare' || mode === '--run') await python('study_preparation.py');
  const { inputs, missing, issues, expectedPages } = await loadStudyInputs();
  console.log(JSON.stringify({ expectedPages, missingPages: missing.length, needsReview: issues.length,
    chunks: inputs.length, exactTokens: inputs.reduce((n, input) => n + input.tokens, 0), paidCalls: 'not-started' }));
  if (missing.length || issues.length) {
    if (paid) throw new Error('Full collection/preparation must pass before any paid request');
    return;
  }
  const output = join(data, 'embeddings/study-resources-semantic-v4');
  let provider;
  const report = await checkpointedStudyEmbeddings({ inputs, output, maxTokens, execute: paid,
    beforeExecute: async () => {
      delete process.env.OPENAI_API_KEY;
      process.loadEnvFile(process.env.GOSPEL_ENV_FILE ?? join(root, 'frontend/.env.local'));
      provider = createOpenAIEmbeddingProvider(process.env.OPENAI_API_KEY);
    },
    embed: text => embedRemote(text, configurationId, provider) });
  console.log(JSON.stringify(report));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
