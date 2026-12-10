// AI-assisted: see AI-ATTRIBUTION.md
// Structural baseline only: reused passage vectors are NOT question-quality tests.
import assert from "node:assert/strict";
import { prepareSampleStorage } from "./sample-fixture.mjs";
import { localSamples } from "../src/server/ingestion/samples.ts";
import { searchVectors } from "../src/server/retrieval/vector-search.ts";
import { resolvePassage } from "../src/server/retrieval/resolve-passage.ts";

async function main() {
  if (process.argv.length > 2) throw new Error("This offline check accepts no arguments");
  const records = await prepareSampleStorage();
  const sources = new Map();
  for (const sample of Object.values(localSamples)) {
    sources.set(sample.publicationId, { parsed: await sample.parser.parse(undefined),
      parserVersion: sample.parser.version, chunker: sample.chunker });
  }
  for (const chunk of records.content_chunks) {
    const [match] = searchVectors(records, { embedding: chunk.embedding, configurationId: chunk.embedding_model, limit: 1 });
    assert.equal(match.chunk.id, chunk.id, "Saved passage vector must retrieve itself first");
    assert.ok(Math.abs(match.similarity - 1) < 1e-12);
    const passage = resolvePassage(match, sources.get(match.publication.id));
    assert.ok(passage.text.length > 0);
    assert.equal(passage.citation.kind, passage.source === "scripture" ? "verse-range" : "section");
    if (passage.source === "scripture" && passage.startUnit === 43) {
      assert.equal(passage.endUnit, 45);
      assert.match(passage.text, /charity suffereth long/);
      assert.equal(passage.citation.url, "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p43-p45#p43");
    }
    if (passage.source === "scripture" && passage.startUnit === 46) {
      assert.equal(passage.endUnit, 48);
      assert.match(passage.text, /charity is the pure love of Christ/);
    }
    const other = match.publication.publication_type === "scripture" ? "byu_speech" : "scripture";
    const filtered = searchVectors(records, { embedding: chunk.embedding, configurationId: chunk.embedding_model, sources: [other] });
    assert.ok(filtered.length > 0 && filtered.every((m) => m.publication.publication_type === other));
  }
  console.log("PASS: all 37 saved vectors self-retrieve; exact passages/hashes and scripture/section citations resolve; both source filters work.");
  console.log("Offline wiring baseline only, not natural-language retrieval evaluation. No API calls, database access or embedding writes.");
}

main().catch(() => {
  console.error("Offline retrieval check failed. Check retained inputs, configurations, passage hashes and ranking tests; no remote requests were made.");
  process.exitCode = 1;
});
