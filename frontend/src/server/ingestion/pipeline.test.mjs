// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { prepareIngestion } from "./pipeline.ts";
import { scriptureChunkingStrategy } from "./scripture-chunks.ts";
import { byuChunkingStrategy } from "./byu-chunks.ts";
import { draftFromUnits } from "./units.ts";

const identity = {
  publicationId: "11111111-1111-4111-8111-111111111111", createdAt: "2026-12-05T12:00:00.000Z",
  chunkId: (index) => `22222222-2222-4222-8222-${String(index + 1).padStart(12, "0")}`,
};
const fixture = () => ({
  publication: { title: "Synthetic chapter", publication_type: "scripture", author: null,
    source_url: "https://example.org/chapter", fetch_url: null, language: "eng", edition: "Synthetic",
    scripture_type: "bofm", scripture_book: "moro", scripture_chapter_or_section: 7, speech_date: null },
  expectedUnitCount: 4,
  units: ["one", "two", "three", "four"].map((text, index) => ({
    number: index + 1, text, boundary: "chapter", anchor: null,
  })),
});
const run = (parsed = fixture(), overrides = {}) => prepareIngestion({
  parser: { version: 1, parse: () => parsed }, input: undefined,
  chunker: scriptureChunkingStrategy, embeddingModel: 1, identity, ...overrides,
});

test("coordinator awaits parser, checks units, injects chunker and produces only ERD fields", async () => {
  const events = [], parsed = fixture(), original = structuredClone(parsed);
  const result = await run(parsed, {
    parser: { version: 1, async parse(input) { events.push(`parse:${input}`); return parsed; } }, input: "local",
    chunker: { ...scriptureChunkingStrategy, chunk(units) {
      events.push("chunk");
      assert.ok(Object.isFrozen(units) && units.every(Object.isFrozen));
      return scriptureChunkingStrategy.chunk(units);
    } },
  });
  assert.deepEqual(events, ["parse:local", "chunk"]);
  assert.deepEqual(parsed, original);
  assert.deepEqual(result.content_chunks.map((c) => [c.start_unit, c.end_unit]), [[1, 3], [4, 4]]);
  assert.deepEqual(Object.keys(result.publications[0]).sort(), ["id", "title", "publication_type", "author",
    "source_url", "fetch_url", "language", "edition", "scripture_type", "scripture_book",
    "scripture_chapter_or_section", "speech_date", "created_at"].sort());
  assert.deepEqual(Object.keys(result.content_chunks[0]).sort(), ["id", "publication_id", "start_unit", "end_unit",
    "start_anchor", "end_anchor", "embedding", "content_hash", "parser_version", "chunking_version",
    "embedding_model", "created_at", "retired_at"].sort());
  assert.equal(result.content_chunks[0].content_hash, createHash("sha256").update("one\n\ntwo\n\nthree").digest("hex"));
  for (const chunk of result.content_chunks) {
    assert.equal(chunk.publication_id, identity.publicationId);
    assert.equal(chunk.created_at, identity.createdAt);
    assert.equal(chunk.embedding, null);
    assert.equal(chunk.retired_at, null);
  }
  assert.deepEqual(await run(), result);
});

test("same coordinator accepts speech strategy with section/list input, without source dispatch branches", async () => {
  const parsed = fixture();
  Object.assign(parsed.publication, { publication_type: "byu_speech", edition: null,
    scripture_type: null, scripture_book: null, scripture_chapter_or_section: null, speech_date: "2025-04-15" });
  parsed.units = ["a".repeat(400), "b".repeat(398), "Introduction\n\nFirst item\nSecond item", "End"].map((text, i) => ({
    number: i + 1, text, boundary: i < 2 ? "section-one" : "section-two", anchor: i < 2 ? "h-one" : "h-two",
  }));
  const result = await run(parsed, { parser: { version: 2, parse: () => parsed }, chunker: byuChunkingStrategy, embeddingModel: 2 });
  assert.deepEqual(result.content_chunks.map((c) => [c.start_unit, c.end_unit, c.start_anchor]), [[1, 2, "h-one"], [3, 4, "h-two"]]);
  assert.ok(result.content_chunks.every((c) => c.parser_version === 2 && c.chunking_version === 2 && c.embedding_model === 2));
});

test("scripture strategy preserves chapter boundaries behind the common interface", () => {
  const units = fixture().units.map((u, i) => ({ ...u, boundary: i < 2 ? "chapter-one" : "chapter-two" }));
  assert.deepEqual(scriptureChunkingStrategy.chunk(units).map((c) => [c.start_unit, c.end_unit]), [[1, 2], [3, 4]]);
});

test("unknown IDs and inconsistent strategy descriptors fail before parsing", async () => {
  let parsed = false;
  const parser = { version: 1, parse() { parsed = true; return fixture(); } };
  for (const overrides of [
    { parser: { ...parser, version: 999 } }, { embeddingModel: 999 },
    { chunker: { ...scriptureChunkingStrategy, version: 999 } },
    { chunker: { ...scriptureChunkingStrategy, separator: " " } },
    { chunker: { ...scriptureChunkingStrategy, publicationType: "byu_speech" } },
  ]) {
    await assert.rejects(run(fixture(), { parser, ...overrides }), RangeError);
    assert.equal(parsed, false);
  }
});

test("parser failures, missing units and invalid publications stop before chunking", async () => {
  let called = false;
  const chunker = { ...scriptureChunkingStrategy, chunk() { called = true; return []; } };
  const broken = fixture(); broken.units[1].number = 3;
  const missing = fixture(); missing.units.pop();
  const unsafe = fixture(); unsafe.publication.source_url = "https://user:password@example.org/chapter";
  const mismatch = fixture(); mismatch.publication.publication_type = "byu_speech";
  for (const value of [broken, missing, unsafe, mismatch]) {
    await assert.rejects(run(value, { chunker }), RangeError);
    assert.equal(called, false);
  }
  await assert.rejects(run(fixture(), { chunker, parser: { version: 1, parse() { throw new Error("Extraction failed"); } } }), /Extraction failed/);
  assert.equal(called, false);
});

test("coordinator rejects chunk gaps, overlap, changed text/anchors, truncation and boundary crossing", async () => {
  const parsed = fixture();
  const good = scriptureChunkingStrategy.chunk(parsed.units);
  for (const drafts of [[], [good[0]], [good[0], { ...good[1], start_unit: 3 }],
    [{ ...good[0], start_unit: 2 }, good[1]],
    [{ ...good[0], text: "rewritten" }, good[1]],
    [{ ...good[0], start_anchor: "h-invented" }, good[1]]]) {
    await assert.rejects(run(parsed, { chunker: { ...scriptureChunkingStrategy, chunk: () => drafts } }), RangeError);
  }
  parsed.units[0].boundary = "previous-chapter";
  await assert.rejects(run(parsed, { chunker: { ...scriptureChunkingStrategy,
    chunk: (units) => [draftFromUnits(units, "\n\n")] } }), /crossed a boundary/);
});

test("record builder rejects duplicate/invalid IDs and invalid timestamps", async () => {
  for (const replacement of [
    { ...identity, publicationId: "not-a-uuid" }, { ...identity, createdAt: "not-a-date" },
    { ...identity, chunkId: () => "not-a-uuid" }, { ...identity, chunkId: () => identity.publicationId },
  ]) await assert.rejects(run(fixture(), { identity: replacement }), RangeError);
});
