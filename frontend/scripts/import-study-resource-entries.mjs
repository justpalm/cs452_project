// AI-assisted: see AI-ATTRIBUTION.md
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { studyCreatedAt, studyId, studyMetadata, studyPublicationId } from '../src/server/ingestion/study-corpus.ts';
import { validateCheckpoint } from './embed-scripture-expansion.mjs';
import { expansionImportSql } from './expansion-import-sql.mjs';
import { querySampleDatabase } from './sample-database.mjs';
import { planEntryEmbeddings } from './run-study-resource-entries.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const data = join(root, 'data');
const folder = join(data, 'imports/study-resources-entry-v1');
const migrationVersion = '20261210050000';
const legacyChunkCount = 14499;
const sectionPageCounts = { bd: 1275, gs: 958, jst: 109 };
const hash = value => createHash('sha256').update(value).digest('hex');
const json = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
const publication = {
  id: studyPublicationId,
  title: studyMetadata.title,
  publication_type: studyMetadata.publication_type,
  author: studyMetadata.author,
  source_url: studyMetadata.source_url,
  fetch_url: null,
  language: 'eng',
  edition: studyMetadata.edition,
  speech_date: null,
  created_at: studyCreatedAt,
};

const baselineSql = `select jsonb_build_object(
  'publications',(select md5(coalesce(string_agg(md5(to_jsonb(p)::text),'' order by id),''))
    from public.publications p where id<>'${studyPublicationId}'),
  'chunks',(select md5(coalesce(string_agg(md5(to_jsonb(c)::text),'' order by id),''))
    from public.content_chunks c where publication_id<>'${studyPublicationId}'),
  'publicationCount',(select count(*) from public.publications where id<>'${studyPublicationId}'),
  'chunkCount',(select count(*) from public.content_chunks where publication_id<>'${studyPublicationId}')) as baseline;`;

const verifySql = `select jsonb_build_object(
  'publication',(select jsonb_build_object('id',id,'title',title,'publication_type',publication_type,
    'author',author,'source_url',source_url,'fetch_url',fetch_url,'language',language,'edition',edition,
    'speech_date',speech_date,'created_at',created_at) from public.publications where id='${studyPublicationId}'),
  'total',(select count(*) from public.content_chunks where publication_id='${studyPublicationId}'),
  'legacy',(select count(*) from public.content_chunks where publication_id='${studyPublicationId}' and chunking_version=6),
  'legacyBad',(select count(*) from public.content_chunks where publication_id='${studyPublicationId}'
    and chunking_version=6
    and (parser_version<>9 or embedding_model<>6 or retired_at is not null or embedding is null)),
  'new',(select count(*) from public.content_chunks where publication_id='${studyPublicationId}' and chunking_version=7),
  'entries',(select count(*) from (select distinct book,chapter from public.content_chunks
    where publication_id='${studyPublicationId}' and chunking_version=7) pages),
  'entriesBySection',(select jsonb_object_agg(book,n) from
    (select book,count(distinct chapter) as n from public.content_chunks
     where publication_id='${studyPublicationId}' and chunking_version=7 group by book) pages),
  'newBad',(select count(*) from public.content_chunks where publication_id='${studyPublicationId}'
    and chunking_version=7 and (parser_version<>9 or embedding_model<>7 or book is null or chapter is null
      or book not in ('bd','gs','jst')
      or retired_at is not null or embedding is null)),
  'newBySection',(select jsonb_object_agg(book,n) from
    (select book,count(*) as n from public.content_chunks
     where publication_id='${studyPublicationId}' and chunking_version=7 group by book) sections),
  'baseline',jsonb_build_object(
    'publications',(select md5(coalesce(string_agg(md5(to_jsonb(p)::text),'' order by id),''))
      from public.publications p where id<>'${studyPublicationId}'),
    'chunks',(select md5(coalesce(string_agg(md5(to_jsonb(c)::text),'' order by id),''))
      from public.content_chunks c where publication_id<>'${studyPublicationId}'),
    'publicationCount',(select count(*) from public.publications where id<>'${studyPublicationId}'),
    'chunkCount',(select count(*) from public.content_chunks where publication_id<>'${studyPublicationId}'))
  ) as report;`;

async function exists(path) {
  try { await access(path); return true; } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function saveOnce(path, value) {
  const bytes = JSON.stringify(value) + '\n';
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

function expectedPublication(actual) {
  if (!actual || actual.id !== publication.id || actual.title !== publication.title ||
      actual.publication_type !== publication.publication_type || actual.author !== publication.author ||
      actual.source_url !== publication.source_url || actual.fetch_url !== null ||
      actual.language !== publication.language || actual.edition !== publication.edition ||
      actual.speech_date !== null || Date.parse(actual.created_at) !== Date.parse(publication.created_at)) {
    throw new Error('Study Resources publication metadata differs');
  }
}

export async function loadImportPlan() {
  const plan = await planEntryEmbeddings();
  const embeddingRoot = join(data, 'embeddings/study-resources-entry-v1');
  const savedPlan = JSON.parse(await readFile(join(embeddingRoot, 'plan.json'), 'utf8'));
  const reuse = JSON.parse(await readFile(join(embeddingRoot, 'reused-vectors.json'), 'utf8'));
  const missingBatches = batches(plan.missing);
  if (savedPlan.configurationId !== 7 || savedPlan.inputHash !== hash(JSON.stringify(plan.missing)) ||
      savedPlan.chunks !== plan.missing.length || savedPlan.totalTokens !== plan.report.newTokens ||
      reuse.configurationId !== 7 || !Array.isArray(reuse.entries) ||
      reuse.entries.length !== plan.reused.length ||
      JSON.stringify(reuse.entries.map(entry => entry.chunkId)) !== JSON.stringify(plan.reused.map(entry => entry.chunkId))) {
    throw new Error('Saved entry embedding plan/reuse artifact differs');
  }
  const vectors = new Map(reuse.entries.map(entry => [entry.chunkId, entry.embedding]));
  for (const item of missingBatches) {
    const path = join(embeddingRoot, item.name + '.json');
    const saved = JSON.parse(await readFile(path, 'utf8'));
    validateCheckpoint(saved, item.batch, 7);
    if (saved.usage.prompt_tokens !== item.batch.reduce((total, input) => total + input.tokens, 0)) {
      throw new Error('Entry checkpoint token usage mismatch');
    }
    saved.entries.forEach(entry => vectors.set(entry.chunkId, entry.embedding));
    if (await exists(join(embeddingRoot, item.name + '.pending'))) {
      throw new Error('Unresolved entry embedding request reservation: ' + item.name);
    }
  }
  if (vectors.size !== plan.inputs.length || plan.inputs.some(input => !vectors.has(input.chunkId))) {
    throw new Error('Entry embedding vector coverage mismatch');
  }

  const sectionCounts = {};
  const chunks = plan.inputs.map(input => {
    sectionCounts[input.book] = (sectionCounts[input.book] ?? 0) + 1;
    return {
      id: studyId('study-chunk:v7:' + input.chunkId),
      publication_id: studyPublicationId,
      book: input.book,
      chapter: input.chapter,
      start_unit: input.startUnit,
      end_unit: input.endUnit,
      start_anchor: input.startAnchor,
      end_anchor: input.endAnchor,
      content_hash: input.contentHash,
      parser_version: 9,
      chunking_version: 7,
      embedding_model: 7,
      embedding: vectors.get(input.chunkId),
      created_at: studyCreatedAt,
      retired_at: null,
    };
  });
  const sortedSectionCounts = Object.fromEntries(Object.entries(sectionCounts).sort());
  return { plan, chunks, sectionCounts: sortedSectionCounts, batches: chunks.length ? batches(chunks.map((chunk, index) => ({
    chunk, tokens: plan.inputs[index].tokens,
  }))) : [] };
}

async function verifyAppliedPrerequisites() {
  const required = [
    ['20261210030000', 'study_resources'],
    ['20261210040000', 'search_timeout'],
  ];
  const records = await querySampleDatabase(`begin read only;
    select version,name,statements from supabase_migrations.schema_migrations
    where version in ('20261210030000','20261210040000') order by version; commit;`);
  if (records.length !== required.length) throw new Error('Required Study Resources migrations are absent');
  for (let index = 0; index < required.length; index += 1) {
    const [version, name] = required[index];
    const recorded = records[index];
    const sql = await readFile(join(root, `database/migrations/${version}_${name}.sql`), 'utf8');
    if (recorded.version !== version || recorded.name !== name ||
        JSON.stringify(recorded.statements) !== JSON.stringify([sql])) {
      throw new Error('Applied migration history differs: ' + version);
    }
  }
}

async function applyMigration() {
  const migration = await readFile(join(root, `database/migrations/${migrationVersion}_study_resource_entry_chunks.sql`), 'utf8');
  const existing = await querySampleDatabase(`begin read only;
    select version,name,statements from supabase_migrations.schema_migrations
    where version='${migrationVersion}'; commit;`);
  if (existing.length) {
    if (existing.length !== 1 || existing[0].name !== 'study_resource_entry_chunks' ||
        JSON.stringify(existing[0].statements) !== JSON.stringify([migration])) {
      throw new Error('Entry migration history differs');
    }
    return;
  }
  await verifyAppliedPrerequisites();
  const state = (await querySampleDatabase(`begin read only;
    select md5(replace(pg_get_functiondef('public.check_chunk_source()'::regprocedure),chr(13),'')) as trigger_hash,
      md5(replace(pg_get_functiondef('public.search_chunks(extensions.vector,integer,text[],integer,double precision,text[])'::regprocedure),chr(13),'')) as search_hash,
      (select option_value from pg_options_to_table(proconfig) where option_name='statement_timeout')
        as statement_timeout
    from pg_proc where oid='public.search_chunks(extensions.vector,integer,text[],integer,double precision,text[])'::regprocedure;
    commit;`))[0];
  if (state.trigger_hash !== '120e5984e0bc91d08e8b68d3eac94f2b' ||
      state.search_hash !== 'f23e9b59e3c0a6ff791ba5a98dbe106f' ||
      state.statement_timeout !== '20s') {
    throw new Error('Live database functions changed since review; migration blocked');
  }
  await querySampleDatabase(`begin;
    set local lock_timeout='10s'; set local statement_timeout='60s';
    do $preflight$ begin
      if md5(replace(pg_get_functiondef('public.check_chunk_source()'::regprocedure),chr(13),''))<>'120e5984e0bc91d08e8b68d3eac94f2b'
      or md5(replace(pg_get_functiondef('public.search_chunks(extensions.vector,integer,text[],integer,double precision,text[])'::regprocedure),chr(13),''))<>'f23e9b59e3c0a6ff791ba5a98dbe106f'
      then raise exception 'Live functions changed since review; stop before migration'; end if;
    end; $preflight$;
    ${migration}
    insert into supabase_migrations.schema_migrations(version,name,statements)
      values('${migrationVersion}','study_resource_entry_chunks',array[${json(migration)}#>>'{}']);
    notify pgrst,'reload schema';
    select 'entry_migration_applied' as result; commit;`);
}

async function databaseReport() {
  return (await querySampleDatabase(`begin read only; ${verifySql} commit;`))[0].report;
}

function verifyReport(report, expected, baseline) {
  expectedPublication(report.publication);
  if (report.total !== legacyChunkCount + expected.chunks.length ||
      report.legacy !== legacyChunkCount || report.legacyBad !== 0 ||
      report.new !== expected.chunks.length || report.entries !== expected.plan.catalogue.pages.length ||
      report.newBad !== 0 ||
      JSON.stringify(Object.fromEntries(Object.entries(report.entriesBySection).sort())) !==
        JSON.stringify(Object.fromEntries(Object.entries(sectionPageCounts).sort())) ||
      JSON.stringify(Object.fromEntries(Object.entries(report.newBySection).sort())) !==
        JSON.stringify(Object.fromEntries(Object.entries(expected.sectionCounts).sort())) ||
      JSON.stringify(report.baseline) !== JSON.stringify(baseline)) {
    throw new Error('Database Study Resources import verification failed');
  }
}

export async function inspectEntryImport() {
  const expected = await loadImportPlan();
  return {
    pages: expected.plan.catalogue.pages.length,
    chunks: expected.chunks.length,
    sections: expected.sectionCounts,
    vectorsValidated: expected.chunks.length,
    migrationVersion,
  };
}

async function main() {
  const mode = process.argv[2] ?? '--check';
  if (!['--check', '--verify', '--import'].includes(mode)) throw new Error('Use --check, --verify or --import');
  const expected = await loadImportPlan();
  const summary = { pages: expected.plan.catalogue.pages.length, chunks: expected.chunks.length,
    sections: expected.sectionCounts, vectorsValidated: expected.chunks.length, mode };
  console.log(JSON.stringify(summary));
  if (mode === '--check') return;

  if (mode === '--verify') {
    const baseline = JSON.parse(await readFile(join(folder, 'baseline.json'), 'utf8'));
    const report = await databaseReport();
    verifyReport(report, expected, baseline);
    await saveOnce(join(folder, 'verification.json'), {
      phase: 'additive-import-verified',
      publicationId: studyPublicationId,
      newChunks: expected.chunks.length,
      legacyChunksPreserved: legacyChunkCount,
      sections: expected.sectionCounts,
      baseline,
      previousCorpusUnchanged: true,
      migrationVersion,
    });
    console.log(JSON.stringify({ imported: expected.chunks.length, legacyPreserved: legacyChunkCount,
      previousCorpusUnchanged: true }));
    return;
  }

  await mkdir(folder, { recursive: true });
  const baseline = (await querySampleDatabase(`begin read only; ${baselineSql} commit;`))[0].baseline;
  await saveOnce(join(folder, 'baseline.json'), baseline);
  await applyMigration();

  for (const [index, batch] of expected.batches.entries()) {
    const chunks = batch.batch.map(item => item.chunk);
    const result = await querySampleDatabase(expansionImportSql(publication, chunks));
    if (result[0]?.verified !== chunks.length) throw new Error('Uncertain entry batch import; inspect before continuing');
    await saveOnce(join(folder, 'batches', `${String(index).padStart(5, '0')}.json`), {
      chunks: chunks.length,
      hash: hash(JSON.stringify(chunks)),
    });
    console.log(JSON.stringify({ storedBatch: index + 1, totalBatches: expected.batches.length,
      chunks: chunks.length }));
  }

  const report = await databaseReport();
  verifyReport(report, expected, baseline);
  await saveOnce(join(folder, 'verification.json'), {
    phase: 'additive-import-verified',
    publicationId: studyPublicationId,
    newChunks: expected.chunks.length,
    legacyChunksPreserved: legacyChunkCount,
    sections: expected.sectionCounts,
    baseline,
    previousCorpusUnchanged: true,
    migrationVersion,
  });
  console.log(JSON.stringify({ imported: expected.chunks.length, legacyPreserved: legacyChunkCount,
    previousCorpusUnchanged: true }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
