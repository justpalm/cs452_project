// AI-assisted: see AI-ATTRIBUTION.md
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { studyImportPlan, studyBaselineSql } from './import-study-resources.mjs';
import { querySampleDatabase } from './sample-database.mjs';
import { expansionImportSql } from './expansion-import-sql.mjs';
import { studySources, studyPublicationId, studyPublicationUrl } from '../src/server/ingestion/study-corpus.ts';
import { adaptWorkMatches } from '../src/server/retrieval/work-matches.ts';
import { validateHostedMatches } from '../src/server/retrieval/question-search.ts';
import { resolvePassage } from '../src/server/retrieval/resolve-passage.ts';
import { retrieveApplicationPassages } from '../src/server/retrieval/application-retrieval.ts';

const root = new URL('../../', import.meta.url);
const output = new URL('data/imports/study-resources-v1/', root);
const plan = await studyImportPlan();
const storageReceipt = JSON.parse(await readFile(new URL('receipt.json', output), 'utf8'));
const repeated = await querySampleDatabase(expansionImportSql(storageReceipt.publication, plan.batches[0].chunks));
assert.equal(repeated[0].inserted, 0);
assert.equal(repeated[0].verified, plan.batches[0].chunks.length);
const baseline = JSON.parse(await readFile(new URL('baseline.json', output), 'utf8'));
assert.deepEqual((await querySampleDatabase(`begin read only; ${studyBaselineSql} commit;`))[0].baseline, baseline);
const [counts] = await querySampleDatabase(`begin read only; select count(*)::integer as chunks,
  count(distinct (book,chapter))::integer as pages,
  count(*) filter(where retired_at is not null or embedding is null or parser_version<>9 or chunking_version<>6 or embedding_model<>6)::integer as invalid,
  pg_database_size(current_database()) as database_bytes
from public.content_chunks where publication_id='${studyPublicationId}'; commit;`);
assert.equal(counts.chunks, plan.chunks); assert.equal(counts.pages, 8930); assert.equal(counts.invalid, 0);
const sources = studySources(plan.catalogue);
const probes = [];
for (const path of ['gs/charity', 'tg/charity', 'bd/charity', 'triple-index/charity', 'bofm/reference', 'bible-reference/1', 'jst/jst-gen/9', 'bible-chron/old-testament', 'harmony/harmony-1', 'quad/quad/abbreviations']) {
  const page = plan.catalogue.pages.find(p => p.path === path);
  assert.ok(page, 'Missing probe page');
  const target = plan.batches.flatMap(b => b.chunks).find(c => c.book === page.book && c.chapter === page.chapter);
  assert.ok(target, 'Missing probe vector');
  const rows = await querySampleDatabase(`begin read only; set local role service_role;
    select * from public.search_chunks('${JSON.stringify(target.embedding)}'::extensions.vector,1,
      array['church_publication'],20,-1,array['${studyPublicationUrl}']); commit;`);
  assert.ok(rows.every(r => r.publication.id === studyPublicationId), 'Source filter leakage');
  const adapted = adaptWorkMatches(rows, sources);
  const matches = validateHostedMatches(adapted.rows, { sources: ['church_publication'], limit: 20 });
  const match = matches.find(m => m.chunk.id === target.id);
  assert.ok(match, 'Saved-vector target not in hosted top 20: ' + path);
  const passage = resolvePassage(match, adapted.sources.get(target.id));
  assert.equal(passage.text, page.chunks[0].text);
  probes.push({ path, rank: matches.findIndex(m => m.chunk.id === target.id) + 1, url: passage.citation.url });
}

// Reuse a previously paid natural-language query vector through the application path.
// No new question embeddings or answer generation are invoked by this question.
process.loadEnvFile(process.env.GOSPEL_ENV_FILE ?? new URL('frontend/.env.local', root));
const question = 'How does Moroni define charity as the pure love of Christ?';
const queryCache = JSON.parse(await readFile(new URL('data/retrieval/queries-f053c1f7d53a1f15aaae9d08755dca984bb38ba3d9c2d073a9ef9284416e4d32.json', root), 'utf8'));
assert.equal(queryCache.result.configurationId, 1);
assert.equal(queryCache.result.execution, 'remote');
assert.equal(queryCache.result.model, 'text-embedding-3-small');
assert.equal(queryCache.result.vectors[queryCache.questions.indexOf(question)]?.length, 1536);
const natural = await retrieveApplicationPassages(question, ['study-resources']);
assert.ok(natural.passages.length && natural.passages.every(p => p.source === 'church_publication'));
assert.ok(natural.passages.some(p => /charity/i.test(p.title)), 'Known charity topic absent from representative natural-language probe');
assert.equal(natural.insufficient, false);
const mixed = await retrieveApplicationPassages(question, ['bofm', 'study-resources']);
assert.ok(mixed.passages.every(p => p.source === 'scripture' || p.source === 'church_publication'));
const receipt = { publicationId: studyPublicationId, pages: counts.pages, chunks: counts.chunks,
  exactRepeatInserted: 0,
  databaseBytes: counts.database_bytes, previousCorpusUnchanged: true, savedVectorProbes: probes,
  cachedQuestionProbe: { question, titles: natural.passages.map(p => p.title), urls: natural.passages.map(p => p.citation.url) },
  mixedProbeTitles: mixed.passages.map(p => p.title),
  providerCalls: 0, generatedAnswers: 0, checkedAt: new Date().toISOString() };
await writeFile(new URL('verification.json', output), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt));
