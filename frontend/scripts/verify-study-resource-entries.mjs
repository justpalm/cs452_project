// AI-assisted: see AI-ATTRIBUTION.md
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadStudyCatalogue, studyPublicationId, studyPublicationUrl, studySources } from '../src/server/ingestion/study-corpus.ts';
import { adaptWorkMatches } from '../src/server/retrieval/work-matches.ts';
import { validateHostedMatches } from '../src/server/retrieval/question-search.ts';
import { resolvePassage } from '../src/server/retrieval/resolve-passage.ts';
import { querySampleDatabase } from './sample-database.mjs';
import { loadImportPlan } from './import-study-resource-entries.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const faithPages = ['bd/faith', 'gs/faith'];
const entryCounts = { bd: 1275, gs: 958, jst: 109 };

async function main() {
  const receipt = JSON.parse(await readFile(join(root, 'data/imports/study-resources-entry-v1/prune-verification.json'), 'utf8'));
  if (receipt.phase !== 'legacy-study-chunks-removed' ||
      receipt.publicationId !== studyPublicationId ||
      receipt.remainingEntryChunks !== 6165 ||
      receipt.remainingLegacyChunks !== 0 ||
      receipt.previousCorpusUnchanged !== true) throw new Error('Verified Study Resources prune receipt required');

  const plan = await loadImportPlan();
  const catalogue = await loadStudyCatalogue(root);
  const sources = studySources(catalogue);
  const results = [];
  for (const path of faithPages) {
    const page = plan.plan.catalogue.pages.find(entry => entry.path === path);
    if (!page) throw new Error('Faith entry missing from retained catalogue: ' + path);
    const expected = plan.chunks.find(chunk => chunk.book === page.book && chunk.chapter === page.chapter);
    if (!expected) throw new Error('Faith entry has no embedded chunks: ' + path);
    const vector = `[${expected.embedding.map(value => {
      if (!Number.isFinite(value)) throw new Error('Invalid stored query vector');
      return String(value);
    }).join(',')}]`;
    const sql = `begin read only; set local role service_role;
      select * from public.search_chunks('${vector}'::extensions.vector,3,
        array['church_publication']::text[],20,0.9999,
        array['${studyPublicationUrl}']::text[]);
      commit;`;
    const rows = await querySampleDatabase(sql);
    const adapted = adaptWorkMatches(rows, sources);
    const matches = validateHostedMatches(adapted.rows, {
      sources: ['church_publication'], limit: 20, minSimilarity: 0.9999,
    });
    const match = matches.find(item => item.chunk.id === expected.id);
    if (!match) throw new Error('Faith entry did not retrieve its own stored vector: ' + path);
    const resolved = resolvePassage(match, adapted.sources.get(match.chunk.id));
    if (!resolved.text || resolved.source !== 'church_publication' ||
        !resolved.citation.url.startsWith(`https://beta.churchofjesuschrist.org/study/scriptures/${path}?lang=eng#`)) {
      throw new Error('Faith entry citation/text resolution failed: ' + path);
    }
    results.push({ path, chunkId: match.chunk.id, similarity: match.similarity, citation: resolved.citation.url });
  }
  const counts = (await querySampleDatabase(`begin read only;
    select jsonb_build_object(
      'total',(select count(*) from public.content_chunks where publication_id='${studyPublicationId}'),
      'legacy',(select count(*) from public.content_chunks where publication_id='${studyPublicationId}' and chunking_version<>7),
      'entries',(select count(*) from (select distinct book,chapter from public.content_chunks
        where publication_id='${studyPublicationId}' and chunking_version=7) pages),
      'entriesBySection',(select jsonb_object_agg(book,n) from
        (select book,count(distinct chapter) n from public.content_chunks
          where publication_id='${studyPublicationId}' and chunking_version=7 group by book) pages),
      'outOfScope',(select count(*) from public.content_chunks where publication_id='${studyPublicationId}'
        and (book is null or book not in ('bd','gs','jst')))) as counts;
    commit;`))[0].counts;
  if (counts.total !== 6165 || counts.legacy !== 0 || counts.entries !== 2342 ||
      counts.outOfScope !== 0 ||
      JSON.stringify(Object.fromEntries(Object.entries(counts.entriesBySection).sort())) !==
        JSON.stringify(Object.fromEntries(Object.entries(entryCounts).sort()))) {
    throw new Error('Final Study Resources scope/count verification failed');
  }
  console.log(JSON.stringify({ faithEntrySelfSearches: results, activeStudyChunks: counts.total,
    entries: counts.entries, entriesBySection: counts.entriesBySection,
    legacyChunks: counts.legacy, outOfScopeChunks: counts.outOfScope }));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
