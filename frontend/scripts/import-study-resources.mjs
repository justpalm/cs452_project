// AI-assisted: see AI-ATTRIBUTION.md
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { loadStudyInputs, studyBatches } from './run-study-resources.mjs';
import { validateCheckpoint } from './embed-scripture-expansion.mjs';
import { expansionImportSql } from './expansion-import-sql.mjs';
import { querySampleDatabase } from './sample-database.mjs';
import { studyMetadata, studyId, studyPublicationId, studyCreatedAt, studyInventoryHash } from '../src/server/ingestion/study-corpus.ts';

const root = new URL('../../', import.meta.url);
const folder = new URL('data/imports/study-resources-v1/', root);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
const publication = { id: studyPublicationId, title: studyMetadata.title, publication_type: studyMetadata.publication_type,
  author: studyMetadata.author, source_url: studyMetadata.source_url, fetch_url: null, language: 'eng',
  edition: studyMetadata.edition, speech_date: null, created_at: studyCreatedAt };

async function saveOnce(url, bytes) {
  try { if (!Buffer.from(await readFile(url)).equals(Buffer.from(bytes))) throw new Error('Retained import artifact conflict'); }
  catch (e) { if (e.code !== 'ENOENT') throw e; await writeFile(url, bytes, { flag: 'wx' }); }
}

export const studyBaselineSql = `select jsonb_build_object(
'publications',(select md5(coalesce(string_agg(md5(to_jsonb(p)::text),'' order by id),'')) from public.publications p where id<>'${studyPublicationId}'),
'chunks',(select md5(coalesce(string_agg(md5(to_jsonb(c)::text),'' order by id),'')) from public.content_chunks c where publication_id<>'${studyPublicationId}'),
'publicationCount',(select count(*) from public.publications where id<>'${studyPublicationId}'),
'chunkCount',(select count(*) from public.content_chunks where publication_id<>'${studyPublicationId}')) as baseline;`;

export async function studyImportPlan() {
  const { inputs, missing, issues } = await loadStudyInputs();
  if (missing.length || issues.length) throw new Error('Full validated preparation required for import');
  const planBytes = await readFile(new URL('data/embeddings/study-resources-semantic-v4/plan.json', root));
  const plan = JSON.parse(planBytes);
  if (plan.inputHash !== hash(JSON.stringify(inputs)) || plan.configurationId !== 6 || plan.inventoryHash !== studyInventoryHash) throw new Error('Embedding plan mismatch');
  const inventory = JSON.parse(await readFile(new URL('data/collections/study-resources-text-v2/inventory.json', root)));
  const counts = new Map(), locator = new Map(), pages = [];
  for (const entry of inventory) {
    const chapter = (counts.get(entry.section) ?? 0) + 1;
    counts.set(entry.section, chapter);
    const book = entry.section.replaceAll('/', '-');
    locator.set(entry.path, { book, chapter });
    const name = entry.path.replaceAll('/', '__') + '.json';
    const page = JSON.parse(await readFile(new URL('data/preparations/study-resources-semantic-v4/pages/' + name, root)));
    const collected = JSON.parse(await readFile(new URL('data/collections/study-resources-text-v2/pages/' + name, root)));
    pages.push({ path: entry.path, title: collected.headings?.[0]?.text || entry.path, book, chapter,
      htmlSha256: page.htmlSha256, chunks: page.chunks,
      units: page.units.map((u, i) => ({ number: i + 1, text: u.text, anchor: u.anchor ?? null,
        boundary: entry.path + '/' + page.chunks.findIndex(c => c.start_unit <= i + 1 && c.end_unit >= i + 1) })) });
  }
  const batches = [];
  // Verify every real vector before writing anything remotely.
  for (const batch of studyBatches(inputs)) {
    const saved = JSON.parse(await readFile(new URL(`data/embeddings/study-resources-semantic-v4/${batch.name}.json`, root)));
    validateCheckpoint(saved, batch.batch, 6);
    const chunks = batch.batch.map((input, i) => ({ id: studyId('study-chunk:' + input.chunkId), publication_id: studyPublicationId,
      ...locator.get(input.path), start_unit: input.startUnit, end_unit: input.endUnit,
      start_anchor: pages.find(p => p.path === input.path).chunks.find(c => c.start_unit === input.startUnit).start_anchor,
      end_anchor: pages.find(p => p.path === input.path).chunks.find(c => c.start_unit === input.startUnit).end_anchor,
      content_hash: input.contentHash, parser_version: 9, chunking_version: 6, embedding_model: 6,
      embedding: saved.entries[i].embedding, created_at: studyCreatedAt, retired_at: null }));
    batches.push({ name: batch.name, chunks });
  }
  return { catalogue: { inventoryHash: studyInventoryHash, inputHash: plan.inputHash, pages }, batches, chunks: inputs.length };
}

async function applyMigration() {
  const version = '20261210030000';
  const migration = await readFile(new URL(`database/migrations/${version}_study_resources.sql`, root), 'utf8');
  const existing = await querySampleDatabase(`begin read only; select statements from supabase_migrations.schema_migrations where version='${version}'; commit;`);
  if (existing.length) {
    if (JSON.stringify(existing[0].statements) !== JSON.stringify([migration])) throw new Error('Migration history differs');
    return;
  }
  await querySampleDatabase(`begin; set local lock_timeout='10s'; set local statement_timeout='60s';
    do $preflight$ begin
      if md5(replace(pg_get_functiondef('public.check_chunk_source()'::regprocedure),chr(13),''))<>'c622da1da697f2e35fdff5f31361e1be'
      or md5(replace(pg_get_functiondef('public.search_chunks(extensions.vector,integer,text[],integer,double precision,text[])'::regprocedure),chr(13),''))<>'d562a27ff1b0633d4e9080e07927e47c'
      then raise exception 'Live functions changed since review; stop before migration'; end if;
    end; $preflight$;
    ${migration}
    insert into supabase_migrations.schema_migrations(version,name,statements)
    values('${version}','study_resources',array[${json(migration)}#>>'{}']);
    notify pgrst,'reload schema'; select 'study_migration_applied' as result; commit;`);
}

async function main() {
  const mode = process.argv.slice(2).join(' ');
  if (!['--check', '--run'].includes(mode)) throw new Error('Use --check or --run');
  const prepared = await studyImportPlan();
  console.log(JSON.stringify({ publication: 'Study Resources', pages: prepared.catalogue.pages.length, chunks: prepared.chunks, mode }));
  if (mode === '--check') return;
  await mkdir(folder, { recursive: true });
  const baseline = (await querySampleDatabase(`begin read only; ${studyBaselineSql} commit;`))[0].baseline;
  await saveOnce(new URL('baseline.json', folder), JSON.stringify(baseline) + '\n');
  await applyMigration();
  for (const batch of prepared.batches) {
    const result = await querySampleDatabase(expansionImportSql(publication, batch.chunks));
    if (result[0]?.verified !== batch.chunks.length) throw new Error('Uncertain batch import; inspect before continuing');
    await saveOnce(new URL(`${batch.name}.json`, folder), JSON.stringify({ chunks: batch.chunks.length, hash: hash(JSON.stringify(batch.chunks)) }) + '\n');
    console.log(JSON.stringify({ storedBatch: batch.name, chunks: batch.chunks.length }));
  }
  const final = (await querySampleDatabase(`begin read only; ${studyBaselineSql} commit;`))[0].baseline;
  if (JSON.stringify(final) !== JSON.stringify(baseline)) throw new Error('Previous corpus fingerprint changed');
  const bytes = JSON.stringify(prepared.catalogue) + '\n';
  await saveOnce(new URL('catalogue.json', folder), bytes);
  await saveOnce(new URL('receipt.json', folder), JSON.stringify({ catalogueSha256: hash(bytes), chunks: prepared.chunks,
    publication, previousCorpusUnchanged: true }) + '\n');
  await saveOnce(new URL('manifest.json', folder), JSON.stringify({ publication, inventoryHash: studyInventoryHash,
    inputHash: prepared.catalogue.inputHash, catalogueSha256: hash(bytes), pages: prepared.catalogue.pages.length,
    chunks: prepared.chunks, processing: { parser: 9, chunker: 6, embedding: 6 },
    stages: { collect: 'complete', prepare: 'complete', embed: 'complete', import: 'complete', verify: 'see-verification-receipt' },
    artifacts: { catalogue: 'catalogue.json', storage: 'receipt.json', baseline: 'baseline.json',
      embeddings: '../../embeddings/study-resources-semantic-v4/', verification: 'verification.json' } }) + '\n');
  console.log(JSON.stringify({ imported: prepared.chunks, catalogueSha256: hash(bytes), previousCorpusUnchanged: true }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
