// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import test from "node:test";
import { buildScriptureUrl } from "../citations/urls.ts";
import { chunkScriptureChapter } from "./scripture-chunks.ts";

const reference = { collection: "bofm", book: "moro", chapter: 7 };
const verses = (count) => Array.from({ length: count }, (_, i) => ({
  number: i + 1, text: `Synthetic verse ${i + 1}.`,
}));

test("48 verses become exactly 16 disjoint three-whole-verse chunks", () => {
  const input = verses(48);
  const chunks = chunkScriptureChapter(reference, input, 48);
  assert.equal(chunks.length, 16);
  assert.deepEqual(chunks.map((c) => [c.start_unit, c.end_unit]),
    Array.from({ length: 16 }, (_, i) => [i * 3 + 1, i * 3 + 3]));
  assert.equal(chunks.map((c) => c.text).join("\n\n"), input.map((v) => v.text).join("\n\n"));
  assert.equal(buildScriptureUrl({ ...reference, startVerse: chunks[14].start_unit, endVerse: chunks[14].end_unit }, 48),
    "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p43-p45#p43");
  assert.deepEqual(input, verses(48));
});

test("short final chunks retain whole verses and never overlap", () => {
  for (const count of [1, 2, 4, 5]) {
    const chunks = chunkScriptureChapter(reference, verses(count), count);
    const last = chunks.at(-1);
    assert.equal(last.end_unit, count);
    assert.equal(last.end_unit - last.start_unit + 1, count % 3);
    assert.equal(chunks.length, Math.ceil(count / 3));
  }
});

test("grouping returns only whole-verse boundaries and temporary text", () => {
  const chunks = chunkScriptureChapter(reference, verses(3), 3);
  assert.deepEqual(Object.keys(chunks[0]).sort(), ["end_unit", "start_unit", "text"]);
});

test("reject missing, duplicate, reordered, empty and invalid chapter inputs", () => {
  for (const input of [[], verses(2), [verses(3)[1], verses(3)[0], verses(3)[2]],
    verses(3).map((v, i) => i === 1 ? { ...v, number: 1 } : v),
    verses(3).map((v, i) => i === 1 ? { ...v, text: " " } : v),
    verses(3).map((v, i) => i === 1 ? { ...v, text: null } : v)]) {
    assert.throws(() => chunkScriptureChapter(reference, input, 3), RangeError);
  }
  assert.throws(() => chunkScriptureChapter({ ...reference, chapter: 11 }, verses(3), 3), RangeError);
});
