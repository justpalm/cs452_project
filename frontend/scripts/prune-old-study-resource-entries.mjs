// AI-assisted: see AI-ATTRIBUTION.md
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { studyPublicationId, studyPublicationUrl } from '../src/server/ingestion/study-corpus.ts';
import { querySampleDatabase } from './sample-database.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const folder = join(root, 'data/imports/study-resources-entry-v1');
const legacyChunkCount = 14499;
const entryChunkCount = 6165;
const legacyCitationCount = 3;
const remainingCitationCount = 15;
const sections = { bd: 1885, gs: 3800, jst: 480 };
const migrationVersion = '20261210050000';
const json = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
const baselineSql = `jsonb_build_object(
  'publications',(select md5(coalesce(string_agg(md5(to_jsonb(p)::text),'' order by id),''))
    from public.publications p where id<>'${studyPublicationId}'),
  'chunks',(select md5(coalesce(string_agg(md5(to_jsonb(c)::text),'' order by id),''))
    from public.content_chunks c where publication_id<>'${studyPublicationId}'),
  'publicationCount',(select count(*) from public.publications where id<>'${studyPublicationId}'),
  'chunkCount',(select count(*) from public.content_chunks where publication_id<>'${studyPublicationId}'))`;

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

export async function loadVerification() {
  const verification = JSON.parse(await readFile(join(folder, 'verification.json'), 'utf8'));
  const baseline = JSON.parse(await readFile(join(folder, 'baseline.json'), 'utf8'));
  if (verification.phase !== 'additive-import-verified' ||
      verification.publicationId !== studyPublicationId ||
      verification.newChunks !== entryChunkCount ||
      verification.legacyChunksPreserved !== legacyChunkCount ||
      verification.previousCorpusUnchanged !== true ||
      JSON.stringify(verification.sections) !== JSON.stringify(sections) ||
      JSON.stringify(verification.baseline) !== JSON.stringify(baseline)) {
    throw new Error('Verified replacement import is absent or does not match the reviewed plan');
  }
  return baseline;
}

export async function pruneSql(baseline) {
  const version = await querySampleDatabase(`begin read only;
    select count(*) as count from supabase_migrations.schema_migrations where version='${migrationVersion}';
    commit;`);
  if (version.length !== 1 || version[0].count !== 1) throw new Error('Entry migration is not recorded');
  const expectedSections = json(sections);
  const expectedBaseline = json(baseline);
  return `begin;
    set local lock_timeout='10s'; set local statement_timeout='60s';
    lock table public.publications,public.content_chunks,public.citations in share row exclusive mode;
    do $guard$ declare old_count bigint; new_count bigint; existing_sections jsonb; current_baseline jsonb;
      begin
        if not exists(select 1 from public.publications where id='${studyPublicationId}'
            and source_url='${studyPublicationUrl}' and publication_type='church_publication')
          then raise exception 'Unexpected Study Resources publication'; end if;
        if (select count(*) from public.content_chunks where publication_id='${studyPublicationId}'
            and chunking_version not in (6,7)) <> 0 then raise exception 'Unexpected Study Resources chunk version'; end if;
        select count(*) into old_count from public.content_chunks where publication_id='${studyPublicationId}' and chunking_version=6;
        select count(*) into new_count from public.content_chunks where publication_id='${studyPublicationId}' and chunking_version=7;
        if old_count not in (0,${legacyChunkCount}) or new_count<>${entryChunkCount}
          then raise exception 'Study Resources replacement counts changed'; end if;
        if old_count=${legacyChunkCount} then
          if (select count(*) from public.citations)<>18
            or (select count(*) from public.citations c join public.content_chunks k on k.id=c.chunk_id
              where k.publication_id='${studyPublicationId}' and k.chunking_version=6)<>${legacyCitationCount}
            or (select count(*) from public.citations c where
              (c.id,c.message_id,c.chunk_id,c.citation_order) in (
                ('c32832b4-45ce-4b9c-b0ed-dff04c76fdad'::uuid,'8c6f6883-b993-4446-b929-078ca30779e3'::uuid,'909a39a4-d8d8-ee10-689b-4809c7445e61'::uuid,1),
                ('b2c4bd8d-6300-475e-b51c-150d7f1bf345'::uuid,'8c6f6883-b993-4446-b929-078ca30779e3'::uuid,'9ec5713b-22a4-1911-9dc0-a1569f556e0c'::uuid,2),
                ('3554d1ce-a6f3-4b6a-87cf-956ee156a6f5'::uuid,'8c6f6883-b993-4446-b929-078ca30779e3'::uuid,'723337fb-532e-a1c9-9cbd-7ccde7fb4690'::uuid,3)
              ))<>${legacyCitationCount}
          then raise exception 'Old citation links differ from the reviewed set'; end if;
        elsif (select count(*) from public.citations)<>${remainingCitationCount}
          or (select count(*) from public.citations c join public.content_chunks k on k.id=c.chunk_id
            where k.publication_id='${studyPublicationId}' and k.chunking_version=6)<>0 then
          raise exception 'Previously removed citation links changed';
        end if;
        if (select count(*) from public.content_chunks where publication_id='${studyPublicationId}'
            and chunking_version=6 and (parser_version<>9 or embedding_model<>6 or retired_at is not null or embedding is null)) <> 0
          then raise exception 'Legacy Study Resources rows do not match reviewed scope'; end if;
        if (select count(*) from public.content_chunks where publication_id='${studyPublicationId}'
            and chunking_version=7 and (parser_version<>9 or embedding_model<>7 or book is null
              or chapter is null or book not in ('bd','gs','jst') or retired_at is not null or embedding is null)) <> 0
          then raise exception 'Replacement Study Resources rows failed validation'; end if;
        select coalesce(jsonb_object_agg(book,n),'{}'::jsonb) into existing_sections from
          (select book,count(*) as n from public.content_chunks
           where publication_id='${studyPublicationId}' and chunking_version=7 group by book) s;
        if existing_sections <> ${expectedSections} then raise exception 'Replacement section counts changed'; end if;
        current_baseline := ${baselineSql};
        if current_baseline <> ${expectedBaseline} then raise exception 'Unrelated corpus changed before prune'; end if;
      end;
    $guard$;
    do $delete$ declare old_count bigint; removed bigint; citations_removed bigint;
      begin
        select count(*) into old_count from public.content_chunks
          where publication_id='${studyPublicationId}' and chunking_version=6;
        if old_count>0 then
          delete from public.citations c using public.content_chunks k
            where k.id=c.chunk_id and k.publication_id='${studyPublicationId}' and k.chunking_version=6;
          get diagnostics citations_removed = row_count;
          if citations_removed<>${legacyCitationCount} then raise exception 'Unexpected legacy citation removal count'; end if;
          delete from public.content_chunks where publication_id='${studyPublicationId}' and chunking_version=6;
          get diagnostics removed = row_count;
          if removed<>${legacyChunkCount} then raise exception 'Unexpected legacy row removal count'; end if;
        end if;
      end;
    $delete$;
    do $verify$ declare sections_after jsonb; baseline_after jsonb;
      begin
        if (select count(*) from public.content_chunks where publication_id='${studyPublicationId}')<>${entryChunkCount}
          or (select count(*) from public.content_chunks where publication_id='${studyPublicationId}' and chunking_version=6)<>0
          or (select count(*) from public.content_chunks where publication_id='${studyPublicationId}'
            and (chunking_version<>7 or parser_version<>9 or embedding_model<>7 or book is null
              or chapter is null or book not in ('bd','gs','jst') or retired_at is not null or embedding is null))<>0
          then raise exception 'Post-prune Study Resources validation failed'; end if;
        select coalesce(jsonb_object_agg(book,n),'{}'::jsonb) into sections_after from
          (select book,count(*) as n from public.content_chunks
           where publication_id='${studyPublicationId}' group by book) s;
        if sections_after <> ${expectedSections} then raise exception 'Post-prune section counts differ'; end if;
        if (select count(*) from public.citations)<>${remainingCitationCount}
          or (select count(*) from public.citations c join public.content_chunks k on k.id=c.chunk_id
            where k.publication_id='${studyPublicationId}' and k.chunking_version=6)<>0
          then raise exception 'Post-prune citation verification failed'; end if;
        baseline_after := ${baselineSql};
        if baseline_after <> ${expectedBaseline} then raise exception 'Unrelated corpus changed during prune'; end if;
      end;
    $verify$;
    select jsonb_build_object('remainingStudyChunks',
      (select count(*) from public.content_chunks where publication_id='${studyPublicationId}'),
      'remainingLegacyChunks',
      (select count(*) from public.content_chunks where publication_id='${studyPublicationId}' and chunking_version=6),
      'remainingCitationRows',(select count(*) from public.citations),
      'sections',${expectedSections},'baseline',${expectedBaseline}) as result;
    commit;`;
}

async function main() {
  if (process.argv[2] !== '--run') throw new Error('Use --run after the additive import verification');
  const baseline = await loadVerification();
  const rows = await querySampleDatabase(await pruneSql(baseline));
  const result = rows[0]?.result;
  if (!result || result.remainingStudyChunks !== entryChunkCount || result.remainingLegacyChunks !== 0 ||
      result.remainingCitationRows !== remainingCitationCount ||
      JSON.stringify(result.sections) !== JSON.stringify(sections) ||
      JSON.stringify(result.baseline) !== JSON.stringify(baseline)) {
    throw new Error('Prune outcome is uncertain; inspect the database before continuing');
  }
  const receipt = {
    phase: 'legacy-study-chunks-removed',
    publicationId: studyPublicationId,
    previousLegacyChunks: legacyChunkCount,
    remainingLegacyChunks: 0,
    previousCitationLinks: legacyCitationCount,
    remainingCitationLinks: 0,
    citationRowsPreserved: remainingCitationCount,
    remainingEntryChunks: entryChunkCount,
    sections,
    baseline,
    previousCorpusUnchanged: true,
  };
  await saveOnce(join(folder, 'prune-verification.json'), receipt);
  console.log(JSON.stringify(receipt));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
