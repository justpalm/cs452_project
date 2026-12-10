// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import { loadImportRecords, baselineSql } from "./import-scripture-expansion.mjs";
import { querySampleDatabase, loadSampleConfiguration } from "./sample-database.mjs";
import { loadApplicationSources } from "../src/server/retrieval/application-retrieval.ts";
import { adaptWorkMatches } from "../src/server/retrieval/work-matches.ts";
import { validateHostedMatches } from "../src/server/retrieval/question-search.ts";
import { resolvePassage } from "../src/server/retrieval/resolve-passage.ts";
import { readFile, writeFile } from "node:fs/promises";
const records = await loadImportRecords();
loadSampleConfiguration();
const ids = records.publications.map(p => p.id);
const baseline = JSON.parse(await readFile(new URL("../../data/imports/standard-works-v3/baseline.json", import.meta.url), "utf8"));
const retained = (await querySampleDatabase(`begin read only; ${baselineSql(ids)} commit;`))[0].baseline;
assert.deepEqual(retained, baseline, "Prior corpus changed");
const workIds = ids.map(id => `'${id}'::uuid`).join(",");
const totals = await querySampleDatabase(`begin read only; select p.id,p.title,count(c.id)::integer as chunks,
count(c.id) filter(where c.retired_at is not null or c.embedding is null)::integer as invalid,
count(c.id) filter(where c.chunking_version=1 and (c.start_anchor is not null or c.end_anchor is not null))::integer as unexpected_verse_anchors,
count(c.id) filter(where c.chunking_version=3 and (c.start_anchor is null or c.end_anchor is null))::integer as missing_paragraph_anchors
from public.publications p left join public.content_chunks c on c.publication_id=p.id where p.id in (${workIds}) group by p.id order by p.id; commit;`);
assert.equal(totals.length, 4);
for (const row of totals) {
  assert.equal(row.chunks, records.content_chunks.filter(c => c.publication_id === row.id).length);
  assert.equal(row.invalid, 0); assert.equal(row.unexpected_verse_anchors, 0); assert.equal(row.missing_paragraph_anchors, 0);
}
const sources = await loadApplicationSources();
const targets = [
  ["dc", 121, 7, 1], ["moses", 1, 37, 1], ["gen", 1, 1, 1], ["john", 3, 16, 1],
  ["od", 2, 10, 3], ["abr-fac", 2, 1, 3], ["js-h", 1, 1, 3],
];
const results = [];
for (const [book, chapter, start, version] of targets) {
  const target = records.content_chunks.find(c => c.book === book && c.chapter === chapter && c.start_unit === start && c.chunking_version === version);
  assert.ok(target, `Missing probe ${book}/${chapter}/${start}/${version}`);
  const rows = await querySampleDatabase(`begin read only; set local role service_role;
select * from public.search_chunks('${JSON.stringify(target.embedding)}'::extensions.vector,1,array['scripture'],20,-1); commit;`);
  const adapted = adaptWorkMatches(rows, sources);
  const matches = validateHostedMatches(adapted.rows, { sources: ["scripture"], limit: 20 });
  const match = matches.find(m => m.chunk.id === target.id);
  assert.ok(match, "Exact retained-vector target absent from hosted results");
  const passage = resolvePassage(match, adapted.sources.get(target.id));
  assert.equal(passage.text, records.inputs.find(input => input.chunkId === target.id)?.text);
  results.push({ book, chapter, rank: matches.findIndex(m => m.chunk.id === target.id) + 1, url: passage.citation.url });
}
const receipt = { publications: 4, chunks: 12275, previousCorpusUnchanged: true, hostedProbes: results,
  providerCalls: 0, checkedAt: new Date().toISOString() };
await writeFile(new URL(`../../data/imports/standard-works-v3/retrieval-${Date.now()}.json`, import.meta.url), JSON.stringify(receipt, null, 2), { flag: "wx" });
console.log(JSON.stringify(receipt));
