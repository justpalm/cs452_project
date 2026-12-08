// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { buildScriptureUrl } from "../src/server/citations/urls.ts";
import { parsers, chunkers, embeddingConfigurations } from "../src/server/ingestion/registry.ts";

const folder = new URL("../../data/samples/moroni-7/", import.meta.url);
const verses = JSON.parse(readFileSync(new URL("verses.json", folder), "utf8"));
const sample = JSON.parse(readFileSync(new URL("chunks.json", folder), "utf8"));
const hash = (text) => createHash("sha256").update(text).digest("hex");
const keys = (object, expected) => assert.deepEqual(Object.keys(object).sort(), [...expected].sort());
// Expected column lists transcribed from docs/erd/gospel-library-ai.pdf, not implementation exports.
keys(sample, ["publications", "content_chunks"]);
assert.equal(sample.publications.length, 1);
const publication = sample.publications[0];
keys(publication, ["id", "title", "publication_type", "author", "source_url", "fetch_url", "language", "edition",
  "scripture_type", "scripture_book", "scripture_chapter_or_section", "speech_date", "created_at"]);
assert.equal(publication.publication_type, "scripture");
assert.equal(publication.scripture_type, "bofm");
assert.equal(publication.scripture_book, "moro");
assert.equal(publication.scripture_chapter_or_section, 7);
assert.equal(publication.source_url, "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng");
const expectedFetchUrl = new URL("../../data/sources/scriptures/Triple_Combination.pdf", import.meta.url);
assert.equal(publication.fetch_url, expectedFetchUrl.href);
assert.equal(hash(readFileSync(expectedFetchUrl)), parsers[1].sourceSha256);
assert.equal(verses.length, 48);
assert.deepEqual(verses.map((v) => v.number), Array.from({ length: 48 }, (_, i) => i + 1));
assert.equal(sample.content_chunks.length, 16);
assert.match(verses[11].text, /fighteth against him continually, and inviteth/);
assert.match(verses[47].text, /when he shall appear we shall be like him/);
assert.ok(verses[47].text.endsWith("as he is pure. Amen."));
for (let i = 0; i < 48; i++) {
  const verse = verses[i];
  keys(verse, ["number", "text"]);
  assert.doesNotMatch(verse.text, /Chapter|\u00ad|\ufffd|\d/);
}
for (let i = 0; i < 16; i++) {
  const chunk = sample.content_chunks[i];
  keys(chunk, ["id", "publication_id", "start_unit", "end_unit", "start_anchor", "end_anchor", "embedding",
    "content_hash", "parser_version", "chunking_version", "embedding_model", "created_at", "retired_at"]);
  assert.match(chunk.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(chunk.publication_id, publication.id);
  const start = i * 3 + 1, end = start + 2;
  assert.equal(chunk.start_unit, start);
  assert.equal(chunk.end_unit, end);
  assert.equal(chunk.content_hash, hash(verses.slice(start - 1, end).map((v) => v.text).join("\n\n")));
  assert.ok(parsers[chunk.parser_version] && chunkers[chunk.chunking_version] && embeddingConfigurations[chunk.embedding_model]);
  for (const key of ["start_anchor", "end_anchor", "embedding", "retired_at"]) assert.equal(chunk[key], null);
  assert.ok(Number.isFinite(Date.parse(chunk.created_at)));
  // Derived for display only; never stored as another chunk column.
  const url = buildScriptureUrl({ collection: publication.scripture_type, book: publication.scripture_book,
    chapter: publication.scripture_chapter_or_section, startVerse: start, endVerse: end }, 48);
  assert.equal(url, `https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p${start}-p${end}#p${start}`);
}
assert.equal(new Set(sample.content_chunks.map((chunk) => chunk.id)).size, 16);
assert.equal(embeddingConfigurations[1].dimensions, 1536);
console.log("PASS: exact ERD columns; one publication; 16 linked chunks; source/hash/range integrity; derived citation URLs; complete 48 verses; no fabricated vectors");
