// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { searchVectors } from "./vector-search.ts";
import { resolvePassage } from "./resolve-passage.ts";
import { excludeRetrievedPassages } from "./application-retrieval.ts";
import { scriptureChunkingStrategy } from "../ingestion/scripture-chunks.ts";
import { byuChunkingStrategy } from "../ingestion/byu-chunks.ts";

const vector = (x = 1, y = 0) => [x, y, ...Array(1534).fill(0)];
const publication = (id = "scripture", type = "scripture") => ({
  id, title: "Synthetic fixture", publication_type: type, author: null,
  source_url: type === "scripture" ? "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng"
    : "https://speeches.byu.edu/talks/example-speaker/example-speech/",
  fetch_url: null, language: "eng", edition: null,
  scripture_type: type === "scripture" ? "bofm" : null,
  scripture_book: type === "scripture" ? "moro" : null,
  scripture_chapter_or_section: type === "scripture" ? 7 : null,
  speech_date: null, created_at: "2026-12-07T00:00:00.000Z",
});
const chunk = (id, embedding, publication_id = "scripture", embedding_model = 1) => ({
  id, publication_id, start_unit: 1, end_unit: 3, start_anchor: null, end_anchor: null,
  embedding, embedding_model, parser_version: 1, chunking_version: 1,
  content_hash: "a".repeat(64), created_at: "2026-12-07T00:00:00.000Z", retired_at: null,
});
const query = (extra = {}) => ({ embedding: vector(), configurationId: 1, ...extra });

test("cosine ranks analytically known directions, not magnitudes, with stable ID ties and no mutation", () => {
  const records = { publications: [publication()], content_chunks: [
    chunk("b", vector(9)), chunk("opposite", vector(-1)), chunk("diagonal", vector(1, 1)),
    chunk("a", vector()), chunk("orthogonal", vector(0, 1)),
  ] };
  const before = structuredClone(records);
  const matches = searchVectors(records, query());
  assert.deepEqual(matches.map((m) => m.chunk.id), ["a", "b", "diagonal", "orthogonal", "opposite"]);
  assert.ok(Math.abs(matches[2].similarity - Math.SQRT1_2) < 1e-12);
  assert.equal(matches[3].similarity, 0);
  assert.equal(matches[4].similarity, -1);
  assert.ok(matches.every((m) => !Object.hasOwn(m.chunk, "embedding")));
  matches[0].publication.title = "caller edit";
  matches[0].chunk.start_unit = 99;
  assert.deepEqual(records, before);
});

test("filters apply before top-k; active non-null vectors from both compatible configurations participate", () => {
  const records = { publications: [publication(), publication("speech", "byu_speech")], content_chunks: [
    chunk("scripture", vector()), chunk("speech", vector(1, 1), "speech", 2),
    { ...chunk("retired", vector()), retired_at: "2026-12-07T01:00:00Z" }, chunk("null", null),
  ] };
  assert.deepEqual(searchVectors(records, query()).map((m) => m.chunk.id), ["scripture", "speech"]);
  assert.deepEqual(searchVectors(records, query({ sources: ["byu_speech"], limit: 1 })).map((m) => m.chunk.id), ["speech"]);
  assert.deepEqual(searchVectors(records, query({ configurationId: 2 })).map((m) => m.chunk.id), ["scripture", "speech"]);
  assert.equal(searchVectors(records, query({ minSimilarity: 0.9 })).length, 1);
  assert.deepEqual(searchVectors(records, query({ sources: [] })), []);
  assert.deepEqual(searchVectors({ publications: [], content_chunks: [] }, query()), []);
});

test("reject invalid query/options, malformed active vectors, unknown configuration and broken identities", () => {
  const records = { publications: [publication()], content_chunks: [chunk("one", vector())] };
  for (const embedding of [[], Array(1536), vector(0), vector(NaN), vector(Infinity), ["1", ...Array(1535).fill(0)]]) {
    assert.throws(() => searchVectors(records, query({ embedding })), RangeError);
    assert.throws(() => searchVectors({ ...records, content_chunks: [chunk("bad", embedding)] }, query()), RangeError);
  }
  for (const options of [{ configurationId: 99 }, { limit: 0 }, { limit: 21 }, { limit: 1.5 },
    { minSimilarity: NaN }, { minSimilarity: 1.1 }, { sources: ["general_conference"] }]) {
    assert.throws(() => searchVectors(records, query(options)), RangeError);
  }
  assert.throws(() => searchVectors({ ...records, publications: [] }, query()), /missing/);
  assert.throws(() => searchVectors({ ...records, publications: [publication(), publication()] }, query()), /Duplicate publication/);
  assert.throws(() => searchVectors({ ...records, content_chunks: [records.content_chunks[0], records.content_chunks[0]] }, query()), /Duplicate chunk/);
  assert.throws(() => searchVectors({ ...records, content_chunks: [chunk("bad", vector(), "scripture", 99)] }, query()), /Unknown embedding/);
});

test("finite extreme magnitudes still yield correct cosine similarity", () => {
  for (const magnitude of [1e308, 1e-308]) {
    const result = searchVectors({ publications: [publication()], content_chunks: [chunk("one", vector(magnitude, magnitude))] },
      query({ embedding: vector(magnitude, magnitude) }));
    assert.ok(Math.abs(result[0].similarity - 1) < 1e-12);
  }
});

function passageFixture(speech = false) {
  const pub = publication(speech ? "speech" : "scripture", speech ? "byu_speech" : "scripture");
  const units = ["First synthetic sentence.", "Second synthetic sentence.", "Third synthetic sentence."].map((text, i) => ({
    number: i + 1, text, boundary: speech ? "h-example" : "chapter", anchor: speech ? "h-example" : null,
  }));
  const metadata = { ...pub };
  delete metadata.id;
  delete metadata.created_at;
  const c = { ...chunk("one", vector(), pub.id, speech ? 2 : 1),
    parser_version: speech ? 2 : 1, chunking_version: speech ? 2 : 1,
    start_anchor: units[0].anchor, end_anchor: units[2].anchor,
    content_hash: createHash("sha256").update(units.map((u) => u.text).join("\n\n")).digest("hex") };
  return { match: searchVectors({ publications: [pub], content_chunks: [c] }, query())[0],
    source: { parsed: { publication: metadata, units, expectedUnitCount: 3 }, parserVersion: speech ? 2 : 1,
      chunker: speech ? byuChunkingStrategy : scriptureChunkingStrategy } };
}

test("resolve exact hashed passage with correct scripture range or verified BYU section fallback", () => {
  for (const speech of [false, true]) {
    const { match, source } = passageFixture(speech);
    const result = resolvePassage(match, source);
    assert.equal(result.text, "First synthetic sentence.\n\nSecond synthetic sentence.\n\nThird synthetic sentence.");
    assert.equal(result.startUnit, 1);
    assert.equal(result.endUnit, 3);
    assert.equal(result.citation.url, speech ? "https://speeches.byu.edu/talks/example-speaker/example-speech/#h-example"
      : "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p1-p3#p1");
    assert.equal(result.citation.kind, speech ? "section" : "verse-range");
  }
});

test("passage resolution refuses changed content, metadata, ranges, anchors, numbering and versions", () => {
  for (const mutate of [
    (m, s) => { s.parsed.units[0].text = "Changed source"; },
    (m, s) => { s.parsed.publication.title = "Changed title"; },
    (m) => { m.chunk.end_unit = 2; },
    (m) => { m.chunk.start_anchor = "h-invented"; },
    (m, s) => { s.parsed.units[1].number = 3; },
    (m, s) => { s.parserVersion = 2; },
    (m) => { m.chunk.chunking_version = 2; },
    (m) => { m.chunk.publication_id = "other"; },
    (m) => { m.chunk.retired_at = "2026-12-07T01:00:00Z"; },
  ]) {
    const { match, source } = passageFixture();
    mutate(match, source);
    assert.throws(() => resolvePassage(match, source));
  }
});

test("excludeRetrievedPassages filters previously used chunk IDs without mutating input", () => {
  const passages = [{ chunkId: "a" }, { chunkId: "b" }, { chunkId: "c" }];
  assert.deepEqual(excludeRetrievedPassages(passages, ["b"]), [{ chunkId: "a" }, { chunkId: "c" }]);
  assert.deepEqual(excludeRetrievedPassages(passages, []), passages);
  assert.equal(passages.length, 3);
});
