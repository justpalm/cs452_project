// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import test from "node:test";
import { sourceOptions, allSourceFilters, resolveSourceFilters } from "./source-filters.ts";
import { removeInlineCitations } from "./answer-text.ts";

test("each Standard Work and the speech selects only its own publication", () => {
  assert.equal(sourceOptions.length, 7);
  assert.equal(sourceOptions.find(option => option.id === "study-resources")?.url,
    "https://www.churchofjesuschrist.org/study/scriptures/study-helps?lang=eng");
  for (const option of sourceOptions) {
    assert.deepEqual(resolveSourceFilters([option.id]), {
      sourceTypes: [option.id === "byu_speech" ? "byu_speech" : option.id === "study-resources" ? "church_publication" : "scripture"],
      publicationUrls: [option.url],
    });
  }
  assert.deepEqual(resolveSourceFilters(["ot", "nt"]).publicationUrls, sourceOptions.slice(3, 5).map(o => o.url));
  assert.equal(resolveSourceFilters(allSourceFilters).publicationUrls.length, 7);
  assert.deepEqual(resolveSourceFilters(["scripture", "byu_speech", "study-resources"]), resolveSourceFilters(allSourceFilters));
  assert.equal(resolveSourceFilters(["scripture"]).publicationUrls.length, 5);
});

test("empty, malformed, duplicate and unknown filters are rejected", () => {
  for (const value of [[], null, "ot", ["ot", "ot"], ["conference"], [null], Array(7).fill("ot")]) {
    assert.throws(() => resolveSourceFilters(value), RangeError);
  }
});

test("answer prose omits machine citations and legacy bracketed reference lists", () => {
  assert.equal(removeInlineCitations("He guided his people [1 Nephi 10:15-19; Helaman 9:39-41]."), "He guided his people.");
  assert.equal(removeInlineCitations("Faith [citation:id].\n\nHope. [citation:other]"), "Faith.\n\nHope.");
  assert.equal(removeInlineCitations("Study [carefully].\nKeep these words."), "Study [carefully].\nKeep these words.");
});
