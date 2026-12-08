// AI-assisted: see AI-ATTRIBUTION.md
import assert from "node:assert/strict";
import test from "node:test";
import { buildByuCitation, buildScriptureUrl } from "./urls.ts";
import { citationService, citationStrategies } from "./service.ts";
import { createCitationService } from "./citation-strategy.ts";

const reference = { collection: "bofm", book: "moro", chapter: 7, startVerse: 43, endVerse: 45 };
const speechUrl = "https://speeches.byu.edu/talks/dieter-f-uchtdorf/joyfully-receive-the-unexpected-messiah/";

test("registry dispatch preserves existing scripture and BYU results", () => {
  assert.equal(citationService.build("scripture", { reference, verseCount: 48 }),
    buildScriptureUrl(reference, 48));
  assert.deepEqual(citationService.build("byu_speech", { speechUrl }), buildByuCitation({ speechUrl }));
});

test("a new source strategy works without modifying the dispatcher or existing sources", () => {
  const service = createCitationService({ ...citationStrategies,
    synthetic: { build: ({ section }) => ({ url: `https://example.org/document#${section}` }) },
  });
  assert.deepEqual(service.build("synthetic", { section: "intro" }),
    { url: "https://example.org/document#intro" });
  assert.equal(service.build("scripture", { reference, verseCount: 48 }), buildScriptureUrl(reference, 48));
  for (const name of ["unknown", "toString", "__proto__"]) {
    assert.throws(() => service.build(name, {}), RangeError);
  }
});

test("Moroni 7 range matches the agreed public citation format", () => {
  assert.equal(buildScriptureUrl(reference, 48),
    "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p43-p45#p43");
});

test("a single verse needs no duplicate range endpoint", () => {
  assert.equal(buildScriptureUrl({ ...reference, startVerse: 48, endVerse: undefined }, 48),
    "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p48#p48");
  assert.equal(buildScriptureUrl({ ...reference, startVerse: 1, endVerse: 1 }, 48),
    "https://www.churchofjesuschrist.org/study/scriptures/bofm/moro/7?lang=eng&id=p1#p1");
});

test("book mappings use canonical codes, including numbered and single-chapter books", () => {
  assert.equal(buildScriptureUrl({ ...reference, book: "1-ne", chapter: 22, startVerse: 1, endVerse: 3 }, 31),
    "https://www.churchofjesuschrist.org/study/scriptures/bofm/1-ne/22?lang=eng&id=p1-p3#p1");
  assert.equal(buildScriptureUrl({ ...reference, book: "w-of-m", chapter: 1, startVerse: 1, endVerse: 3 }, 18),
    "https://www.churchofjesuschrist.org/study/scriptures/bofm/w-of-m/1?lang=eng&id=p1-p3#p1");
  assert.throws(() => buildScriptureUrl({ ...reference, book: "enos", chapter: 2 }, 27), RangeError);
});

test("reject unsafe numeric values, reversed ranges and out-of-bounds verses", () => {
  for (const field of ["chapter", "startVerse", "endVerse"]) {
    for (const value of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, "7", null]) {
      // An omitted endpoint is allowed, but explicit null is not.
      assert.throws(() => buildScriptureUrl({ ...reference, [field]: value }, 48), RangeError);
    }
  }
  for (const value of [undefined, 0, -1, NaN, 1.5]) {
    assert.throws(() => buildScriptureUrl(reference, value), RangeError);
  }
  assert.throws(() => buildScriptureUrl({ ...reference, startVerse: 46 }, 48), RangeError);
  assert.throws(() => buildScriptureUrl({ ...reference, endVerse: 49 }, 48), RangeError);
  assert.throws(() => buildScriptureUrl({ ...reference, chapter: 11 }, 48), RangeError);
});

test("reject unsupported collections, invented book names and prototype keys", () => {
  for (const change of [{ collection: "nt" }, { book: "moroni" }, { book: "../alma" }, { book: "toString" }, { book: "__proto__" }]) {
    assert.throws(() => buildScriptureUrl({ ...reference, ...change }, 48), RangeError);
  }
});

test("BYU links retain a full-speech alternative and clean old query/fragment data", () => {
  assert.deepEqual(buildByuCitation({ speechUrl: `${speechUrl}?utm_source=test#p12` }), {
    url: speechUrl, kind: "speech", speechUrl,
  });
  const result = buildByuCitation({ speechUrl: speechUrl.slice(0, -1), sectionId: "h-expectations" });
  assert.equal(result.url, `${speechUrl}#h-expectations`);
  assert.equal(result.kind, "section");
  assert.equal(result.sectionUrl, result.url);
});

test("BYU paragraph links handle whitespace, punctuation and directive delimiters", () => {
  const paragraphText = "A faith-filled life, with hope & charity: isn't it good?";
  const result = buildByuCitation({ speechUrl, sectionId: "h-expectations", passage: {
    paragraphText, pageText: `Introduction.\nA faith-filled life, with hope & charity: isn't it good?\nConclusion.`,
  } });
  assert.equal(result.url, `${speechUrl}#h-expectations:~:text=A%20faith%2Dfilled%20life%2C%20with%20hope%20%26%20charity%3A%20isn%27t%20it%20good%3F`);
  assert.equal(result.kind, "text-fragment");
  assert.equal(result.sectionUrl, `${speechUrl}#h-expectations`);
  assert.equal(result.speechUrl, speechUrl);
  assert.equal(buildByuCitation({ speechUrl, passage: {
    paragraphText: "  Hope\u00a0and\njoy. ", pageText: "Hope and joy.",
  } }).url, `${speechUrl}#:~:text=Hope%20and%20joy.`);
});

test("missing, blank and repeated text fall back instead of highlighting a wrong occurrence", () => {
  for (const passage of [
    { paragraphText: "Missing.", pageText: "Other text." },
    { paragraphText: "  ", pageText: "Other text." },
    { paragraphText: "Hope.", pageText: "HOPE. Other text. Hope." },
  ]) {
    assert.equal(buildByuCitation({ speechUrl, sectionId: "h-expectations", passage }).kind, "section");
    assert.equal(buildByuCitation({ speechUrl, passage }).kind, "speech");
  }
});

test("reject unsafe origins, credentials, non-talk paths and injected anchors", () => {
  for (const url of [
    "http://speeches.byu.edu/talks/speaker/title/", "javascript:alert(1)",
    "https://speeches.byu.edu.evil.test/talks/speaker/title/",
    "https://evil.test/talks/speaker/title/", "https://speeches.byu.edu/topics/faith/",
    "https://user:password@speeches.byu.edu/talks/speaker/title/",
    "https://speeches.byu.edu:8443/talks/speaker/title/",
    "https://speeches.byu.edu/talks/speaker/title/extra/",
  ]) assert.throws(() => buildByuCitation({ speechUrl: url }), RangeError);
  for (const sectionId of ["#p12", "h-title:~:text=wrong", "", "h title"]) {
    assert.throws(() => buildByuCitation({ speechUrl, sectionId }), RangeError);
  }
});
