// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import { loadExpansionPreparation, embeddingBatches, readCheckpoint } from "./embed-scripture-expansion.mjs";
import { loadApplicationSources } from "../src/server/retrieval/application-retrieval.ts";
import { adaptWorkMatches } from "../src/server/retrieval/work-matches.ts";
import { validateHostedMatches } from "../src/server/retrieval/question-search.ts";
import { resolvePassage } from "../src/server/retrieval/resolve-passage.ts";
import { buildScreenedCitations } from "../src/server/generation/citation-screening.ts";
const { records } = await loadExpansionPreparation();
const sources = await loadApplicationSources();
let vectors = 0, tokens = 0;
for (const item of embeddingBatches(records.inputs)) {
  const saved = await readCheckpoint(item);
  assert.ok(saved, 'Missing real embedding checkpoint');
  vectors += saved.entries.length; tokens += saved.usage.prompt_tokens;
}
for (const [i, chunk] of records.content_chunks.entries()) {
  const { embedding: _embedding, ...stored } = chunk;
  void _embedding;
  const publication = records.publications.find(p => p.id === chunk.publication_id);
  const adapted = adaptWorkMatches([{ publication, chunk: stored, similarity: 1 }], sources);
  const [match] = validateHostedMatches(adapted.rows, { sources: ['scripture'] });
  const source = adapted.sources.get(chunk.id);
  const passage = resolvePassage(match, source);
  assert.equal(passage.text, records.inputs[i].text);
  const first = passage.startUnit, last = passage.endUnit;
  const result = buildScreenedCitations([{ chunkId: chunk.id, startUnit: first, endUnit: last }], [{
    ...passage, units: source.parsed.units.filter(u => u.number >= first && u.number <= last),
    scriptureVerseCount: chunk.chunking_version === 1 ? source.parsed.expectedUnitCount : null,
    contextStartUnit: first, contextEndUnit: last,
  }]);
  assert.match(result[0].url, /^https:\/\/www\.churchofjesuschrist\.org\/study\/scriptures\//);
  assert.ok(result[0].url.endsWith(`#${chunk.chunking_version === 1 ? `p${chunk.start_unit}` : chunk.start_anchor}`));
  if (chunk.chunking_version === 1) assert.equal(chunk.start_anchor, null);
  else assert.ok(chunk.start_anchor);
}
console.log(JSON.stringify({ resolvedAndCited: records.inputs.length, validatedRealVectors: vectors, providerTokens: tokens,
  databaseWrites: 0, providerRequests: 0 }));
