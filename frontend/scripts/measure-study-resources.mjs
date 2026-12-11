// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { countEmbeddingTokens } from '../src/server/ingestion/embeddings.ts';

const root = new URL('../../data/', import.meta.url);
const folder = new URL('preparations/study-resources-semantic-v4/', root);
const audit = JSON.parse(await readFile(new URL('audit.json', folder), 'utf8'));
const auditComplete = audit.missingPages === 0 && audit.failures.length === 0 && audit.needsReview.length === 0;
const inventory = JSON.parse(await readFile(new URL('collections/study-resources-text-v2/inventory.json', root), 'utf8'));
const sections = {};
const missing = [], needsReview = [], oversized = [];
let totalTokens = 0, chunks = 0, maximumTokens = 0;
for (const entry of inventory) {
  let source;
  try { source = await readFile(new URL('pages/' + entry.path.replaceAll('/', '__') + '.json', folder), 'utf8'); }
  catch (error) { if (error.code === 'ENOENT') { missing.push(entry.path); continue; } throw error; }
  const page = JSON.parse(source);
  if (page.path !== entry.path) throw new Error('Preparation path mismatch');
  if (page.issues.length) needsReview.push(entry.path);
  const section = sections[entry.section] ??= { pages: 0, chunks: 0, tokens: 0 };
  section.pages++;
  let nextUnit = 1;
  for (const chunk of page.chunks) {
    if (chunk.start_unit !== nextUnit || chunk.end_unit < chunk.start_unit ||
        createHash('sha256').update(chunk.text).digest('hex') !== chunk.content_hash) throw new Error('Chunk coverage/hash mismatch');
    nextUnit = chunk.end_unit + 1;
    const tokens = countEmbeddingTokens(chunk.text);
    if (tokens > 8000) oversized.push({ path: page.path, startUnit: chunk.start_unit, tokens });
    totalTokens += tokens; maximumTokens = Math.max(maximumTokens, tokens); chunks++;
    section.chunks++; section.tokens += tokens;
  }
  if (nextUnit !== page.units.length + 1) throw new Error('Dropped preparation tail');
}
const report = { expectedPages: inventory.length, preparedPages: inventory.length - missing.length,
  auditComplete,
  chunks, totalTokens, maximumTokens, missingPages: missing.length, needsReview, oversized, sections,
  pricingAssumptionUSDPerMillion: 0.02, estimatedEmbeddingUSD: totalTokens / 1_000_000 * 0.02,
  model: 'text-embedding-3-small', dimensions: 1536,
  status: !auditComplete || missing.length || needsReview.length || oversized.length ? 'incomplete-do-not-embed' : 'offline-candidate-not-approved-for-paid-execution' };
await writeFile(new URL('token-report.json', folder), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
