// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { parsers, chunkers, embeddingConfigurations } from "../src/server/ingestion/registry.ts";
import { citationService } from "../src/server/citations/service.ts";

const folder = new URL("../../data/samples/uchtdorf-2025-04-15/", import.meta.url);
const paragraphs = JSON.parse(readFileSync(new URL("paragraphs.json", folder), "utf8"));
const sample = JSON.parse(readFileSync(new URL("chunks.json", folder), "utf8"));
const source = readFileSync(new URL("../../data/sources/byu-speeches/uchtdorf-2025-04-15.html", import.meta.url));
const hash = (text) => createHash("sha256").update(text).digest("hex");
const keys = (value, expected) => assert.deepEqual(Object.keys(value).sort(), [...expected].sort());
keys(sample, ["publications", "content_chunks"]);
assert.equal(sample.publications.length, 1);
const publication = sample.publications[0];
// Field lists come from the saved ERD, independently of the sample generator.
keys(publication, ["id", "title", "publication_type", "author", "source_url", "fetch_url", "language", "edition",
  "scripture_type", "scripture_book", "scripture_chapter_or_section", "speech_date", "created_at"]);
assert.equal(publication.title, "Joyfully Receive the Unexpected Messiah");
assert.equal(publication.author, "Dieter F. Uchtdorf");
assert.equal(publication.publication_type, "byu_speech");
assert.equal(publication.speech_date, "2025-04-15");
assert.equal(publication.language, "eng");
assert.equal(publication.source_url, "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/");
for (const key of ["fetch_url", "edition", "scripture_type", "scripture_book", "scripture_chapter_or_section"]) assert.equal(publication[key], null);
assert.equal(hash(source), parsers[2].sourceSha256);
assert.equal(paragraphs.length, 78);
const sectionRanges = [[1, 10], [11, 22], [23, 34], [35, 47], [48, 53], [54, 71], [72, 78]];
assert.equal(new Set(paragraphs.map((p) => p.section_anchor)).size, 7);
for (let index = 0; index < paragraphs.length; index++) {
  const paragraph = paragraphs[index];
  keys(paragraph, ["number", "text", "section_anchor"]);
  assert.equal(paragraph.number, index + 1);
  assert.ok(paragraph.text.trim());
  assert.doesNotMatch(paragraph.text, /©|All rights reserved|\ufffd/);
}
for (const [start, end] of sectionRanges) {
  const anchor = paragraphs[start - 1].section_anchor;
  assert.ok(source.toString("utf8").includes(`id="${anchor}"`));
  assert.ok(paragraphs.slice(start - 1, end).every((p) => p.section_anchor === anchor));
}
assert.deepEqual(paragraphs.filter((p) => p.text.includes("\n\n")).map((p) => p.number), [31, 76]);
assert.equal(paragraphs[30].text.split("\n\n")[1].split("\n").length, 2);
assert.equal(paragraphs[75].text.split("\n\n")[1].split("\n").length, 3);
assert.ok(paragraphs[77].text.endsWith("in the sacred name of our Master, Jesus Christ, amen."));
const expectedRanges = [[1, 4], [5, 8], [9, 10], [11, 14], [15, 18], [19, 21], [22, 22],
  [23, 26], [27, 31], [32, 34], [35, 42], [43, 47], [48, 52], [53, 53], [54, 55],
  [56, 59], [60, 62], [63, 68], [69, 71], [72, 76], [77, 78]];
assert.deepEqual(sample.content_chunks.map((c) => [c.start_unit, c.end_unit]), expectedRanges);
let previousEnd = 0;
for (const chunk of sample.content_chunks) {
  keys(chunk, ["id", "publication_id", "start_unit", "end_unit", "start_anchor", "end_anchor", "embedding",
    "content_hash", "parser_version", "chunking_version", "embedding_model", "created_at", "retired_at"]);
  assert.match(chunk.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal(chunk.publication_id, publication.id);
  assert.equal(chunk.start_unit, previousEnd + 1);
  previousEnd = chunk.end_unit;
  const group = paragraphs.slice(chunk.start_unit - 1, chunk.end_unit);
  assert.ok(group.every((p) => p.section_anchor === chunk.start_anchor && p.section_anchor === chunk.end_anchor));
  const text = group.map((p) => p.text).join("\n\n");
  assert.equal(hash(text), chunk.content_hash);
  const count = Array.from(text).length;
  const lastInSection = chunk.end_unit === 78 || paragraphs[chunk.end_unit].section_anchor !== chunk.end_anchor;
  assert.ok(count >= 800 || lastInSection);
  if (count >= 800 && group.length > 1) {
    assert.ok(Array.from(group.slice(0, -1).map((p) => p.text).join("\n\n")).length < 800);
  }
  assert.equal(chunk.parser_version, 2);
  assert.equal(chunk.chunking_version, 2);
  assert.equal(chunk.embedding_model, 2);
  assert.ok(parsers[2] && chunkers[2] && embeddingConfigurations[2]);
  assert.equal(chunk.embedding, null);
  assert.equal(chunk.retired_at, null);
  assert.ok(Number.isFinite(Date.parse(chunk.created_at)));
  const citation = citationService.build("byu_speech", { speechUrl: publication.source_url, sectionId: chunk.start_anchor });
  assert.equal(citation.url, `${publication.source_url}#${chunk.start_anchor}`);
}
assert.equal(previousEnd, 78);
assert.equal(new Set(sample.content_chunks.map((c) => c.id)).size, 21);
console.log("PASS: exact ERD fields; 78 paragraphs; seven sections; both attached lists; 21 complete disjoint ranges; 800-character policy; hashes and verified section citations; no vectors");
