// AI-assisted: see AI-ATTRIBUTION.md
import test from "node:test";
import assert from "node:assert/strict";
import { chunkByuSpeech } from "./byu-chunks.ts";

const paragraph = (number, text, section_anchor = "h-section") => ({ number, text, section_anchor });

test("whole paragraphs reach 800 characters including the two separators", () => {
  const chunks = chunkByuSpeech([paragraph(1, "a".repeat(400)), paragraph(2, "b".repeat(398)), paragraph(3, "tail")]);
  assert.deepEqual(chunks.map((c) => [c.start_unit, c.end_unit]), [[1, 2], [3, 3]]);
  assert.equal(chunks[0].text.length, 800);
  assert.equal(chunks[1].text, "tail");
});

test("headings force short final groups and never cross sections", () => {
  const chunks = chunkByuSpeech([paragraph(1, "intro"), paragraph(2, "next", "h-next")]);
  assert.deepEqual(chunks.map((c) => [c.start_unit, c.end_unit, c.start_anchor, c.end_anchor]),
    [[1, 1, "h-section", "h-section"], [2, 2, "h-next", "h-next"]]);
});

test("Unicode characters count as code points, not UTF-16 code units", () => {
  const chunks = chunkByuSpeech([paragraph(1, "😀".repeat(400)), paragraph(2, "a".repeat(398))]);
  assert.deepEqual(chunks.map((c) => [c.start_unit, c.end_unit]), [[1, 2]]);
});

test("long paragraphs and attached lists stay intact without overlap or truncation", () => {
  const input = [paragraph(1, "x".repeat(1000)), paragraph(2, "Introduction\n\nFirst item\nSecond item")];
  const original = structuredClone(input);
  const chunks = chunkByuSpeech(input);
  assert.deepEqual(chunks.map((c) => c.text), input.map((p) => p.text));
  assert.deepEqual(input, original);
});

test("reject missing/repeated numbering, blank text, invalid anchors and repeated sections", () => {
  for (const input of [[], [paragraph(2, "gap")], [paragraph(1, "a"), paragraph(1, "b")],
    [paragraph(1, " ")], [paragraph(1, "text", "#invented")],
    [paragraph(1, "a"), paragraph(2, "b", "h-next"), paragraph(3, "c")]]) {
    assert.throws(() => chunkByuSpeech(input), RangeError);
  }
});
