// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { adaptHostedMatches } from "./hosted-match-adapter.ts";
import { resolvePassage } from "./resolve-passage.ts";
import { scriptureChunkingStrategy } from "../ingestion/scripture-chunks.ts";
import { createHash } from "node:crypto";

const source = {
  title: "1 Nephi 16", publication_type: "scripture", author: null,
  source_url: "https://www.churchofjesuschrist.org/study/scriptures/bofm/1-ne/16?lang=eng",
  fetch_url: "https://www.churchofjesuschrist.org/study/scriptures/bofm/1-ne/16?lang=eng",
  language: "eng", edition: "Official Church study scriptures", scripture_type: "bofm",
  scripture_book: "1-ne", scripture_chapter_or_section: 16, speech_date: null,
};
const publicationId = "0110508a-e9cb-3114-fbca-662546cbbf39";
const text = "Synthetic passage for hash validation.";
const row = {
  publication: { id: publicationId, title: "Book of Mormon", publication_type: "scripture",
    author: null, source_url: "https://www.churchofjesuschrist.org/study/scriptures/bofm?lang=eng",
    fetch_url: null, language: "eng", edition: "Retained English source snapshots",
    speech_date: null, created_at: "2026-12-08T00:00:00+00:00" },
  chunk: { id: "71ebd856-c95f-e760-bd36-3afd1bec6cbe", publication_id: publicationId,
    book: "1-ne", chapter: 16, start_unit: 1, end_unit: 1, start_anchor: null,
    end_anchor: null, content_hash: createHash("sha256").update(text).digest("hex"),
    parser_version: 3, chunking_version: 1, embedding_model: 1,
    created_at: "2026-12-08T00:00:00+00:00", retired_at: null },
  similarity: 0.48,
};
const options = { sources: ["scripture"], limit: 20, minSimilarity: -1 };

test("current collection/chunk records resolve chapter citations while preserving database IDs and hashes", () => {
  const before = structuredClone(row);
  const [match] = adaptHostedMatches([row], options, [source]);
  const parsed = { publication: source, expectedUnitCount: 1,
    units: [{ number: 1, text, boundary: "bofm/1-ne/16", anchor: null }] };
  const resolved = resolvePassage(match, { parsed, parserVersion: 3, chunker: scriptureChunkingStrategy });
  assert.equal(resolved.publicationId, publicationId);
  assert.equal(resolved.chunkId, row.chunk.id);
  assert.equal(resolved.title, "1 Nephi 16");
  assert.equal(resolved.text, text);
  assert.match(resolved.citation.url, /bofm\/1-ne\/16\?lang=eng&id=p1#p1$/);
  assert.deepEqual(row, before);
  const changed = { ...parsed, units: [{ ...parsed.units[0], text: "Changed source text" }] };
  assert.throws(() => resolvePassage(match, { parsed: changed, parserVersion: 3,
    chunker: scriptureChunkingStrategy }), /content hash changed/);
});

test("adapter rejects unknown sources, missing locators, leaked vectors and invalid metadata", () => {
  for (const mutate of [
    (r) => { r.publication.source_url = "https://example.org/bofm"; },
    (r) => { r.publication.language = "spa"; },
    (r) => { r.publication.author = "Unexpected author"; },
    (r) => { r.chunk.book = "other"; },
    (r) => { r.chunk.chapter = null; },
    (r) => { r.chunk.chapter = 999; },
    (r) => { r.chunk.embedding = [1]; },
    (r) => { r.chunk.publication_id = "00000000-0000-4000-8000-000000000000"; },
    (r) => { r.chunk.content_hash = "invalid"; },
    (r) => { r.chunk.retired_at = "2026-12-08T00:00:00Z"; },
    (r) => { r.chunk.parser_version = 999; },
    (r) => { r.similarity = NaN; },
  ]) {
    const bad = structuredClone(row); mutate(bad);
    assert.throws(() => adaptHostedMatches([bad], options, [source]));
  }
  assert.throws(() => adaptHostedMatches([row], options, []), /registered source/);
  assert.throws(() => adaptHostedMatches([row], { sources: ["byu_speech"] }, [source]), /out-of-scope/);
  assert.throws(() => adaptHostedMatches([row, row], options, [source]), /duplicate/);
  const second = structuredClone(row);
  second.chunk.id = "81ebd856-c95f-e760-bd36-3afd1bec6cbe";
  second.similarity = 0.6;
  assert.throws(() => adaptHostedMatches([row, second], options, [source]), /ordered/);
  assert.deepEqual(adaptHostedMatches([], options, [source]), []);
});

test("BYU current records require null scripture locators and the registered speech metadata", () => {
  const speech = { ...source, title: "Synthetic speech", publication_type: "byu_speech",
    author: "Synthetic speaker", source_url: "https://speeches.byu.edu/talks/example/speech/",
    fetch_url: null, edition: null, scripture_type: null, scripture_book: null,
    scripture_chapter_or_section: null, speech_date: "2025-04-15" };
  const current = structuredClone(row);
  const metadata = { ...speech };
  delete metadata.scripture_type;
  delete metadata.scripture_book;
  delete metadata.scripture_chapter_or_section;
  current.publication = { ...metadata, id: publicationId, created_at: row.publication.created_at };
  Object.assign(current.chunk, { book: null, chapter: null, parser_version: 2,
    chunking_version: 2, embedding_model: 2 });
  const speechOptions = { sources: ["byu_speech"] };
  const [match] = adaptHostedMatches([current], speechOptions, [speech]);
  assert.equal(match.publication.source_url, speech.source_url);
  assert.equal(match.publication.id, publicationId);
  current.chunk.book = "1-ne";
  assert.throws(() => adaptHostedMatches([current], speechOptions, [speech]), /registered source/);
});

test("legacy chapter records retain their strict original validation", () => {
  const chunk = { ...row.chunk };
  delete chunk.book;
  delete chunk.chapter;
  const legacy = { ...row, publication: { ...source, id: publicationId,
    created_at: row.publication.created_at }, chunk };
  assert.deepEqual(adaptHostedMatches([legacy], options, [source]), [legacy]);
  const invalid = structuredClone(legacy); invalid.chunk.embedding = [1];
  assert.throws(() => adaptHostedMatches([invalid], options, [source]), /record shape/);
});
